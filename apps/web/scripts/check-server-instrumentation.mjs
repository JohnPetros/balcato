// Starts the built web server as its image does, from a copy of `.output` alone,
// with the Dockerfile's command. Sentry adds its trace header to the server's API
// calls, so the header shows whether Sentry started: in staging mode only.
//
// Build first. The build and this check read the same VITE_BALCATO_SERVER_APP_URL,
// which must be a loopback address: the check serves a fake API there.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const APP_DIRECTORY = fileURLToPath(new URL('..', import.meta.url))
const API_URL = new URL(
  process.env.VITE_BALCATO_SERVER_APP_URL ?? 'http://127.0.0.1:4444',
)
const WEB_URL = 'http://127.0.0.1:18090'
const START_ATTEMPTS = 100

const traceHeaders = []
const api = createServer((request, response) => {
  traceHeaders.push(request.headers['sentry-trace'])
  response.writeHead(401, { 'content-type': 'application/json' }).end('null')
})

const imageDirectory = mkdtempSync(join(tmpdir(), 'balcato-web-image-'))

try {
  cpSync(join(APP_DIRECTORY, '.output'), join(imageDirectory, '.output'), {
    recursive: true,
  })
  api.listen(Number(API_URL.port), API_URL.hostname)
  await once(api, 'listening')

  const stagingHeaders = await collectTraceHeaders('stg')
  assert.ok(
    stagingHeaders.every(Boolean),
    'Sentry did not start in stg mode: API calls carry no sentry-trace header.',
  )

  const productionHeaders = await collectTraceHeaders('prod')
  assert.ok(!productionHeaders.some(Boolean), 'Sentry must stay silent in prod mode.')

  console.log('Server instrumentation: on in stg mode, off in prod mode.')
} finally {
  api.close()
  rmSync(imageDirectory, { recursive: true, force: true })
}

async function collectTraceHeaders(mode) {
  const server = startServer(mode)

  try {
    await waitForServer(server)
    traceHeaders.length = 0
    await fetch(`${WEB_URL}/dashboard`, {
      // Without a cookie the server treats the visitor as signed out and calls nothing.
      headers: { cookie: 'better-auth.session_token=check' },
      redirect: 'manual',
      signal: AbortSignal.timeout(20_000),
    })
    assert.ok(traceHeaders.length > 0, `The ${mode} server never called the API.`)
    return [...traceHeaders]
  } finally {
    if (server.exitCode === null) {
      server.kill()
      await once(server, 'exit')
    }
  }
}

function startServer(mode) {
  const dockerfile = readFileSync(join(APP_DIRECTORY, 'Dockerfile'), 'utf8')
  const [, ...args] = JSON.parse(dockerfile.match(/^CMD (\[.*\])$/m)[1])
  const { hostname, port } = new URL(WEB_URL)

  return spawn(process.execPath, args, {
    cwd: imageDirectory,
    stdio: ['ignore', 'ignore', 'inherit'],
    env: {
      ...process.env,
      HOST: hostname,
      PORT: port,
      NODE_ENV: 'production',
      BALCATO_WEB_APP_MODE: mode,
      VITE_BALCATO_SERVER_APP_URL: API_URL.origin,
      // A fake project on a closed port: nothing leaves the machine.
      SENTRY_DSN: 'https://public@127.0.0.1:9/1',
      BALCATO_RELEASE_SHA: '0'.repeat(40),
    },
  })
}

async function waitForServer(server) {
  for (let attempt = 0; attempt < START_ATTEMPTS; attempt += 1) {
    assert.equal(server.exitCode, null, 'The web server exited before it was ready.')

    const response = await fetch(`${WEB_URL}/health`).catch(() => null)
    if (response?.ok) return

    await new Promise((resolve) => setTimeout(resolve, 100))
  }

  assert.fail('The web server did not become ready.')
}
