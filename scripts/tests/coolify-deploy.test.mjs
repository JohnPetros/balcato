import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createCoolifyClient,
  deployImage,
  deploymentOutcome,
  parseDotenv,
  toDockerEnvFile,
  toEnvPayload,
  toMaskCommand,
} from '../coolify-deploy.mjs'

test('parseDotenv reads plain, quoted and exported assignments', () => {
  const source = [
    '# comment',
    '',
    'PLAIN=value=with=equals',
    'export EXPORTED=yes',
    'DOUBLE="line one\\nline two"',
    "SINGLE='keeps \\n literally'",
  ].join('\n')

  assert.deepEqual(parseDotenv(source), {
    PLAIN: 'value=with=equals',
    EXPORTED: 'yes',
    DOUBLE: 'line one\nline two',
    SINGLE: 'keeps \\n literally',
  })
})

test('parseDotenv rejects malformed lines', () => {
  assert.throws(() => parseDotenv('NO_SEPARATOR'), /line 1/u)
  assert.throws(() => parseDotenv('OK=1\n1BAD=2'), /Invalid dotenv key on line 2/u)
  assert.throws(() => parseDotenv('OPEN="unclosed'), /Unclosed quote on line 1/u)
  assert.throws(() => parseDotenv('LONE="'), /Unclosed quote on line 1/u)
})

test('toEnvPayload marks values literal and flags multiline ones', () => {
  assert.deepEqual(toEnvPayload({ URL: 'postgres://$user', KEY: 'a\nb' }), {
    data: [
      {
        key: 'URL',
        value: 'postgres://$user',
        is_literal: true,
        is_multiline: false,
        is_preview: false,
        is_buildtime: false,
        is_runtime: true,
      },
      {
        key: 'KEY',
        value: 'a\nb',
        is_literal: true,
        is_multiline: true,
        is_preview: false,
        is_buildtime: false,
        is_runtime: true,
      },
    ],
  })
})

test('deploymentOutcome maps Coolify statuses', () => {
  assert.equal(deploymentOutcome('finished'), 'succeeded')
  assert.equal(deploymentOutcome('failed'), 'failed')
  assert.equal(deploymentOutcome('cancelled-by-user'), 'failed')
  assert.equal(deploymentOutcome('queued'), 'pending')
  assert.equal(deploymentOutcome('in_progress'), 'pending')
})

test('createCoolifyClient requires a URL and token', () => {
  assert.throws(() => createCoolifyClient({ baseUrl: '', token: 't' }), /required/u)
  assert.throws(
    () => createCoolifyClient({ baseUrl: 'https://c', token: '' }),
    /required/u,
  )
})

test('createCoolifyClient sends authenticated requests to the v1 API', async () => {
  const calls = []
  const request = async (url, init) => {
    calls.push({ url, init })
    return { ok: true, json: async () => ({ deployments: [] }) }
  }
  const client = createCoolifyClient({
    baseUrl: 'https://coolify.test/',
    token: 'secret',
    request,
  })

  await client.updateEnvs('app', { A: '1' })
  await client.setImage('app', { name: 'ghcr.io/owner/app', tag: 'abc' })
  await client.startDeploy('app')
  await client.getEnvs('app')

  assert.deepEqual(
    calls.map(({ url, init }) => `${init.method} ${url}`),
    [
      'PATCH https://coolify.test/api/v1/applications/app/envs/bulk',
      'PATCH https://coolify.test/api/v1/applications/app',
      'POST https://coolify.test/api/v1/deploy?uuid=app&cancel_previous=queued',
      'GET https://coolify.test/api/v1/applications/app/envs',
    ],
  )
  assert.equal(calls[0].init.headers.Authorization, 'Bearer secret')
  assert.deepEqual(JSON.parse(calls[1].init.body), {
    docker_registry_image_name: 'ghcr.io/owner/app',
    docker_registry_image_tag: 'abc',
  })
  assert.equal(calls[2].init.body, undefined)
})

test('createCoolifyClient reports failed responses with their status', async () => {
  const request = async () => ({ ok: false, status: 401 })
  const client = createCoolifyClient({ baseUrl: 'https://c', token: 't', request })
  await assert.rejects(
    client.setImage('app', { name: 'ghcr.io/owner/app', tag: 'abc' }),
    /PATCH \/applications\/app failed \(401\)/u,
  )
})

function fakeFailingRequest(code, failuresCount) {
  const calls = []
  const waits = []
  const client = createCoolifyClient({
    baseUrl: 'https://c',
    token: 't',
    request: async (url, init) => {
      calls.push(`${init.method} ${url}`)
      if (calls.length <= failuresCount) {
        throw new TypeError('fetch failed', { cause: { code } })
      }
      return { ok: true, json: async () => ({ deployments: [] }) }
    },
    wait: async (delayMs) => waits.push(delayMs),
  })
  return { client, calls, waits }
}

test('createCoolifyClient retries when the connection times out', async () => {
  const { client, calls, waits } = fakeFailingRequest('UND_ERR_CONNECT_TIMEOUT', 2)
  assert.deepEqual(await client.startDeploy('app'), { deployments: [] })
  assert.equal(calls.length, 3)
  assert.equal(new Set(calls).size, 1)
  assert.deepEqual(waits, [15_000, 15_000])
})

test('createCoolifyClient gives up after five connection timeouts', async () => {
  const { client, calls, waits } = fakeFailingRequest('UND_ERR_CONNECT_TIMEOUT', 10)
  await assert.rejects(client.startDeploy('app'), /fetch failed/u)
  assert.equal(calls.length, 5)
  assert.equal(waits.length, 4)
})

test('createCoolifyClient does not retry once a request may have been sent', async () => {
  const { client, calls } = fakeFailingRequest('ECONNRESET', 1)
  await assert.rejects(client.startDeploy('app'), /fetch failed/u)
  assert.equal(calls.length, 1)
})

function fakeClient(statuses, deployments = [{ deployment_uuid: 'dep-1' }]) {
  const log = []
  return {
    log,
    setImage: async (app, { name, tag }) => log.push(`image ${app} ${name}:${tag}`),
    startDeploy: async (app) => {
      log.push(`deploy ${app}`)
      return { deployments }
    },
    getDeployment: async (uuid) => {
      log.push(`status ${uuid}`)
      return { status: statuses.shift() }
    },
  }
}

const noWait = { pollIntervalMs: 1, timeoutMs: 5, wait: async () => {} }
const image = { name: 'ghcr.io/owner/app', tag: 'sha' }

test('deployImage sets the image, deploys and waits until finished', async () => {
  const client = fakeClient(['queued', 'in_progress', 'finished'])
  assert.equal(await deployImage(client, 'app', image, noWait), 'dep-1')
  assert.deepEqual(client.log, [
    'image app ghcr.io/owner/app:sha',
    'deploy app',
    'status dep-1',
    'status dep-1',
    'status dep-1',
  ])
})

test('deployImage fails when the deployment fails', async () => {
  await assert.rejects(
    deployImage(fakeClient(['failed']), 'app', image, noWait),
    /dep-1 failed/u,
  )
})

test('deployImage fails when Coolify starts no deployment', async () => {
  await assert.rejects(
    deployImage(fakeClient([], []), 'app', image, noWait),
    /did not start/u,
  )
})

test('deployImage times out when the deployment never settles', async () => {
  const client = fakeClient(Array(20).fill('in_progress'))
  await assert.rejects(
    deployImage(client, 'app', image, noWait),
    /did not finish in time/u,
  )
})

test('toDockerEnvFile writes app variables and masks only the long values', () => {
  const envs = [
    { key: 'BALCATO_SERVER_APP_MODE', value: 'stg', is_preview: false },
    { key: 'BETTER_AUTH_SECRET', value: 'a-long-secret=$value', is_preview: false },
    { key: 'BETTER_AUTH_SECRET', value: 'preview-secret-value', is_preview: true },
    { key: 'DATABASE_URL', value: 'postgres://internal/db', is_preview: false },
    { key: 'SENTRY_DSN', value: '', is_preview: false },
  ]

  assert.deepEqual(toDockerEnvFile(envs, ['DATABASE_URL']), {
    content:
      'BALCATO_SERVER_APP_MODE=stg\nBETTER_AUTH_SECRET=a-long-secret=$value\nSENTRY_DSN=\n',
    maskedValues: ['a-long-secret=$value'],
  })
})

test('toDockerEnvFile writes a null value as empty', () => {
  assert.deepEqual(
    toDockerEnvFile([{ key: 'SENTRY_DSN', value: null, is_preview: false }]),
    { content: 'SENTRY_DSN=\n', maskedValues: [] },
  )
})

test('toMaskCommand escapes percent signs for the runner', () => {
  assert.equal(toMaskCommand('secret%25value'), '::add-mask::secret%2525value')
})

test('toDockerEnvFile writes an empty file when nothing remains', () => {
  assert.deepEqual(toDockerEnvFile([]), { content: '', maskedValues: [] })
})

test('toDockerEnvFile fails when Coolify withholds a value', () => {
  assert.throws(
    () => toDockerEnvFile([{ key: 'ASAAS_API_KEY', is_preview: false }]),
    /no value for ASAAS_API_KEY\. The API token needs the read:sensitive ability/u,
  )
})

test('toDockerEnvFile rejects multiline values without printing them', () => {
  assert.throws(
    () =>
      toDockerEnvFile([{ key: 'KEY', value: 'line one\nline two', is_preview: false }]),
    (error) =>
      /^KEY is multiline/u.test(error.message) && !error.message.includes('line one'),
  )
})
