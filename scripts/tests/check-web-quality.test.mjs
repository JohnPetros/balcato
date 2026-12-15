import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:net'
import process from 'node:process'
import test from 'node:test'

import {
  buildEnvironment,
  evaluate,
  extractMetrics,
  isPortInUse,
  looksLikeDevelopmentServer,
  median,
  medianMetrics,
  parseArguments,
  resolveCredentials,
  runProcess,
  startProcess,
  stopProcess,
  validateConfig,
  waitForServer,
} from '../check-web-quality.mjs'

test('median handles odd and even sample sizes', () => {
  assert.equal(median([9, 1, 5]), 5)
  assert.equal(median([4, 1, 3, 2]), 2.5)
  assert.throws(() => median([]))
})

test('extractMetrics converts category scores to points and keeps raw metric values', () => {
  const metrics = extractMetrics({
    categories: { performance: { score: 0.514 }, seo: { score: null } },
    audits: {
      'largest-contentful-paint': { numericValue: 5400 },
      'total-blocking-time': { numericValue: 60 },
      'cumulative-layout-shift': { numericValue: 0.001 },
    },
  })

  assert.deepEqual(metrics, {
    performance: 51,
    lcp: 5400,
    tbt: 60,
    cls: 0.001,
  })
})

test('medianMetrics takes the median of each metric across runs', () => {
  assert.deepEqual(
    medianMetrics([
      { performance: 40, lcp: 9000 },
      { performance: 70, lcp: 5000 },
      { performance: 52, lcp: 7000 },
    ]),
    { performance: 52, lcp: 7000 },
  )
})

test('evaluate treats categories as minimums and timings as maximums', () => {
  const failures = evaluate(
    { performance: 49, accessibility: 95, lcp: 2600, cls: 0.05 },
    {
      performance: { min: 50 },
      accessibility: { min: 90 },
      lcp: { max: 2500 },
      cls: { max: 0.1 },
    },
  )

  assert.deepEqual(
    failures.map((failure) => [failure.metric, failure.reason]),
    [
      ['performance', 'below-minimum'],
      ['lcp', 'above-maximum'],
    ],
  )
})

test('evaluate fails a threshold whose metric was not measured', () => {
  const failures = evaluate({}, { tbt: { max: 200 } })

  assert.equal(failures[0].reason, 'missing')
})

test('validateConfig rejects unknown metrics, presets and rules without bounds', () => {
  const errors = validateConfig({
    routes: [
      {
        name: 'home',
        path: '/',
        presets: { tablet: {}, mobile: { speed: { min: 1 }, lcp: {} } },
      },
    ],
  })

  assert.equal(errors.length, 3)
  assert.match(errors.join('\n'), /unknown preset "tablet"/)
  assert.match(errors.join('\n'), /unknown metric "speed"/)
  assert.match(errors.join('\n'), /"min" or "max" is required/)
})

test('validateConfig accepts the shipped config', () => {
  const config = JSON.parse(
    readFileSync(new URL('../web-quality.config.json', import.meta.url), 'utf8'),
  )

  assert.deepEqual(validateConfig(config), [])
})

test('parseArguments reads options and rejects invalid input', () => {
  const options = parseArguments([
    '--base',
    'http://localhost:3100/',
    '--route',
    'landing',
    '--runs',
    '1',
  ])

  assert.equal(options.base, 'http://localhost:3100')
  assert.deepEqual(options.routes, ['landing'])
  assert.equal(options.runs, 1)
  assert.throws(() => parseArguments(['--runs', '0']), /positive integer/)
  assert.throws(() => parseArguments(['--nope']), /Unknown option/)
  assert.throws(() => parseArguments(['--base']), /requires a value/)
})

// Script tags as served by TanStack Start on Vite 8, in development and in production.
test('looksLikeDevelopmentServer tells a Vite dev server from a production build', () => {
  const development =
    '<script type="module" async="">import("/@id/virtual:tanstack-start-client-entry")</script>'
  const production =
    '<link rel="modulepreload" href="/assets/index-Dp5AmFme.js"/>' +
    '<script type="module" async="">import("/assets/index-Dp5AmFme.js")</script>'

  assert.equal(looksLikeDevelopmentServer(development), true)
  assert.equal(
    looksLikeDevelopmentServer('<script type="module" src="/@vite/client"></script>'),
    true,
  )
  assert.equal(looksLikeDevelopmentServer(production), false)
})

test('parseArguments leaves the base empty so that the script serves its own build', () => {
  assert.equal(parseArguments([]).base, null)
})

test('buildEnvironment keeps the configured server and defaults a missing one', () => {
  const name = 'VITE_BALCATO_SERVER_APP_URL'

  assert.equal(
    buildEnvironment({ [name]: 'http://127.0.0.1:4555' })[name],
    'http://127.0.0.1:4555',
  )
  assert.equal(buildEnvironment({ [name]: '' })[name], 'http://localhost:4444')
})

test('buildEnvironment turns Sentry and PostHog off whatever the shell says', () => {
  const env = buildEnvironment({
    NODE_ENV: 'development',
    VITE_BALCATO_WEB_APP_MODE: 'stg',
    BALCATO_WEB_APP_MODE: 'stg',
    VITE_POSTHOG_ENABLED: 'true',
  })

  assert.equal(env.NODE_ENV, 'production')
  assert.equal(env.VITE_BALCATO_WEB_APP_MODE, 'dev')
  assert.equal(env.BALCATO_WEB_APP_MODE, 'dev')
  assert.equal(env.VITE_POSTHOG_ENABLED, 'false')
})

test('resolveCredentials uses the seeded account only on a local address', () => {
  const configured = { WEB_QUALITY_EMAIL: 'a@b.c', WEB_QUALITY_PASSWORD: 'secret' }

  assert.match(resolveCredentials({}, 'http://localhost:4000').email, /manager/)
  assert.deepEqual(resolveCredentials(configured, 'https://example.com'), {
    email: 'a@b.c',
    password: 'secret',
  })
  assert.throws(() => resolveCredentials({}, 'https://example.com'), /WEB_QUALITY_EMAIL/)
  assert.throws(
    () => resolveCredentials({ WEB_QUALITY_EMAIL: 'a@b.c' }, 'http://localhost:4000'),
    /WEB_QUALITY_PASSWORD/,
  )
})

test('isPortInUse tells a taken port from a free one', async () => {
  const server = createServer()
  await new Promise((resolve) => server.listen(0, 'localhost', resolve))
  const { port } = server.address()

  assert.equal(await isPortInUse(port), true)
  await new Promise((resolve) => server.close(resolve))
  assert.equal(await isPortInUse(port), false)
})

test('runProcess rejects a failing command and one that exceeds its timeout', async () => {
  await runProcess(process.execPath, ['-e', ''])
  await assert.rejects(
    runProcess(process.execPath, ['-e', 'process.exit(3)']),
    /exit code 3/,
  )
  await assert.rejects(
    runProcess(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { timeout: 200 }),
    /SIGKILL/,
  )
})

test('stopProcess also stops what the started process spawned', async () => {
  const parent = startProcess(
    process.execPath,
    [
      '-e',
      `const child = require('node:child_process').spawn(process.execPath,
        ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' })
      console.log(child.pid)
      setInterval(() => {}, 1000)`,
    ],
    { stdio: ['ignore', 'pipe', 'inherit'] },
  )
  const childPid = Number(
    await new Promise((resolve) => parent.stdout.once('data', resolve)),
  )

  await stopProcess(parent)

  assert.equal(parent.signalCode, 'SIGTERM')
  // The orphan is reaped by the system shortly after it dies.
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      process.kill(childPid, 0)
    } catch (error) {
      assert.equal(error.code, 'ESRCH')
      return
    }
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  assert.fail(`process ${childPid} is still running`)
})

test('waitForServer gives up as soon as the server process stops', async () => {
  const server = startProcess(process.execPath, ['-e', ''], { stdio: 'ignore' })
  await new Promise((resolve) => server.once('exit', resolve))

  await assert.rejects(
    waitForServer('http://localhost:1', server),
    /stopped before answering/,
  )
})
