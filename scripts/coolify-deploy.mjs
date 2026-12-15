// Deploys a prebuilt image to a Coolify application.
// Usage:
//   node scripts/coolify-deploy.mjs sync-env <env-file> <app-uuid> [github-env-file]
//   node scripts/coolify-deploy.mjs deploy <app-uuid> <image-name> <image-tag>
//   node scripts/coolify-deploy.mjs export-env <app-uuid> <env-file> [omitted-key...]
// Every command reads COOLIFY_URL and COOLIFY_API_TOKEN from the environment.
import { randomUUID } from 'node:crypto'
import { appendFile, readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { setTimeout as sleep } from 'node:timers/promises'

const POLL_INTERVAL_MS = 5000
const DEPLOY_TIMEOUT_MS = 20 * 60 * 1000
// Some GitHub runners intermittently cannot reach Coolify. No request was sent when the
// connection itself timed out, so retrying is safe for every method.
const CONNECT_ATTEMPTS_COUNT = 5
const CONNECT_RETRY_DELAY_MS = 15_000
const CONNECT_TIMEOUT_CODE = 'UND_ERR_CONNECT_TIMEOUT'
const FAILED_STATUSES = new Set(['failed', 'cancelled-by-user', 'cancelled'])
// Shorter values, such as modes, ports and flags, are not secrets, and masking them
// would hide every matching character sequence in the job log.
const MIN_MASKED_LENGTH = 8

export function parseDotenv(source) {
  const entries = {}

  for (const [index, rawLine] of source.split(/\r?\n/u).entries()) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue

    const assignment = line.startsWith('export ') ? line.slice(7).trim() : line
    const separator = assignment.indexOf('=')
    if (separator < 1) throw new Error(`Invalid dotenv assignment on line ${index + 1}`)

    const key = assignment.slice(0, separator).trim()
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/u.test(key)) {
      throw new Error(`Invalid dotenv key on line ${index + 1}`)
    }

    entries[key] = parseValue(assignment.slice(separator + 1).trim(), index + 1)
  }

  return entries
}

function parseValue(value, lineNumber) {
  if (!value.startsWith("'") && !value.startsWith('"')) return value

  const quote = value[0]
  if (value.length < 2 || !value.endsWith(quote)) {
    throw new Error(`Unclosed quote on line ${lineNumber}`)
  }

  const unquoted = value.slice(1, -1)
  return quote === '"' ? unquoted.replace(/\\n/gu, '\n') : unquoted
}

// Literal values keep `$` from being interpolated by Coolify. Images are built in
// GitHub Actions, so the values are only needed inside the running container.
export function toEnvPayload(config) {
  return {
    data: Object.entries(config).map(([key, value]) => ({
      key,
      value,
      is_literal: true,
      is_multiline: value.includes('\n'),
      is_preview: false,
      is_buildtime: false,
      is_runtime: true,
    })),
  }
}

// Builds a `docker run --env-file` from an application's Coolify variables, leaving
// out preview variables and the omitted keys. Docker reads each value literally to
// the end of its line, so a multiline value cannot pass through this file.
export function toDockerEnvFile(envs, omittedKeys = []) {
  const lines = []
  const maskedValues = []

  for (const env of envs) {
    if (env.is_preview || omittedKeys.includes(env.key)) continue
    // Coolify stores an empty value as null. A withheld value has no property at all.
    const value = env.value === null ? '' : env.value
    if (typeof value !== 'string') {
      throw new Error(
        `Coolify returned no value for ${env.key}. The API token needs the read:sensitive ability.`,
      )
    }
    if (/[\r\n]/u.test(value)) {
      throw new Error(`${env.key} is multiline and cannot be passed to docker run.`)
    }
    lines.push(`${env.key}=${value}`)
    if (value.length >= MIN_MASKED_LENGTH) maskedValues.push(value)
  }

  return { content: lines.length ? `${lines.join('\n')}\n` : '', maskedValues }
}

// The runner decodes `%25`, `%0D` and `%0A` in command data, so `%` must be escaped
// for the mask to match the real value.
export function toMaskCommand(value) {
  return `::add-mask::${value.replaceAll('%', '%25')}`
}

export function deploymentOutcome(status) {
  if (status === 'finished') return 'succeeded'
  if (FAILED_STATUSES.has(status)) return 'failed'
  return 'pending'
}

export function createCoolifyClient({ baseUrl, token, request = fetch, wait = sleep }) {
  if (!baseUrl || !token)
    throw new Error('COOLIFY_URL and COOLIFY_API_TOKEN are required.')
  const apiUrl = `${baseUrl.replace(/\/$/u, '')}/api/v1`

  async function requestWithRetry(url, init) {
    for (let attempt = 1; ; attempt += 1) {
      try {
        return await request(url, init)
      } catch (error) {
        const isConnectTimeout = error?.cause?.code === CONNECT_TIMEOUT_CODE
        if (!isConnectTimeout || attempt >= CONNECT_ATTEMPTS_COUNT) throw error
        console.warn(
          `Could not connect to Coolify (attempt ${attempt} of ${CONNECT_ATTEMPTS_COUNT}). Retrying in ${CONNECT_RETRY_DELAY_MS / 1000}s.`,
        )
        await wait(CONNECT_RETRY_DELAY_MS)
      }
    }
  }

  async function call(method, path, body) {
    const response = await requestWithRetry(`${apiUrl}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (!response.ok)
      throw new Error(`Coolify ${method} ${path} failed (${response.status})`)
    return response.json()
  }

  return {
    updateEnvs: (appUuid, config) =>
      call(
        'PATCH',
        `/applications/${encodeURIComponent(appUuid)}/envs/bulk`,
        toEnvPayload(config),
      ),
    // The name is set on every deploy so the app never pulls from a stale image
    // repository, such as one left over from a rename.
    setImage: (appUuid, { name, tag }) =>
      call('PATCH', `/applications/${encodeURIComponent(appUuid)}`, {
        docker_registry_image_name: name,
        docker_registry_image_tag: tag,
      }),
    startDeploy: (appUuid) =>
      call('POST', `/deploy?uuid=${encodeURIComponent(appUuid)}&cancel_previous=queued`),
    getEnvs: (appUuid) =>
      call('GET', `/applications/${encodeURIComponent(appUuid)}/envs`),
    getDeployment: (deploymentUuid) =>
      call('GET', `/deployments/${encodeURIComponent(deploymentUuid)}`),
  }
}

export async function deployImage(client, appUuid, image, options = {}) {
  const {
    pollIntervalMs = POLL_INTERVAL_MS,
    timeoutMs = DEPLOY_TIMEOUT_MS,
    wait = sleep,
  } = options
  await client.setImage(appUuid, image)
  const deploymentUuid = await startDeployment(client, appUuid)

  for (let waited = 0; waited <= timeoutMs; waited += pollIntervalMs) {
    const { status } = await client.getDeployment(deploymentUuid)
    const outcome = deploymentOutcome(status)
    if (outcome === 'succeeded') return deploymentUuid
    if (outcome === 'failed')
      throw new Error(`Coolify deployment ${deploymentUuid} ${status}.`)
    await wait(pollIntervalMs)
  }

  throw new Error(`Coolify deployment ${deploymentUuid} did not finish in time.`)
}

async function startDeployment(client, appUuid) {
  const { deployments } = await client.startDeploy(appUuid)
  const deploymentUuid = deployments?.[0]?.deployment_uuid
  if (!deploymentUuid)
    throw new Error(`Coolify did not start a deployment for ${appUuid}.`)
  return deploymentUuid
}

async function exportGitHubEnvironment(path, config) {
  let output = ''
  for (const [key, value] of Object.entries(config)) {
    const delimiter = `BALCATO_${randomUUID()}`
    output += `${key}<<${delimiter}\n${value}\n${delimiter}\n`
  }
  await appendFile(path, output, { encoding: 'utf8', mode: 0o600 })
}

async function syncEnv(client, [envFilePath, appUuid, githubEnvPath]) {
  if (!envFilePath || !appUuid) {
    throw new Error(
      'Usage: coolify-deploy.mjs sync-env <env-file> <app-uuid> [github-env-file]',
    )
  }
  const config = parseDotenv(await readFile(envFilePath, 'utf8'))
  if (githubEnvPath) await exportGitHubEnvironment(githubEnvPath, config)
  await client.updateEnvs(appUuid, config)
  console.log(`Synced ${Object.keys(config).length} Coolify env vars for ${appUuid}.`)
}

async function deploy(client, [appUuid, name, tag]) {
  if (!appUuid || !name || !tag) {
    throw new Error(
      'Usage: coolify-deploy.mjs deploy <app-uuid> <image-name> <image-tag>',
    )
  }
  const deploymentUuid = await deployImage(client, appUuid, { name, tag })
  console.log(`Coolify deployment ${deploymentUuid} finished with image ${name}:${tag}.`)
}

async function exportEnv(client, [appUuid, envFilePath, ...omittedKeys]) {
  if (!appUuid || !envFilePath) {
    throw new Error(
      'Usage: coolify-deploy.mjs export-env <app-uuid> <env-file> [omitted-key...]',
    )
  }
  const { content, maskedValues } = toDockerEnvFile(
    await client.getEnvs(appUuid),
    omittedKeys,
  )
  // GitHub Actions hides these values in every later line of the job log.
  for (const value of maskedValues) console.log(toMaskCommand(value))
  await writeFile(envFilePath, content, { encoding: 'utf8', mode: 0o600 })
  console.log(`Exported the Coolify env vars of ${appUuid}.`)
}

async function main([command, ...args]) {
  const client = createCoolifyClient({
    baseUrl: process.env.COOLIFY_URL,
    token: process.env.COOLIFY_API_TOKEN,
  })
  if (command === 'sync-env') return syncEnv(client, args)
  if (command === 'deploy') return deploy(client, args)
  if (command === 'export-env') return exportEnv(client, args)
  throw new Error(`Unknown command: ${command ?? '(none)'}`)
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  await main(process.argv.slice(2))
}
