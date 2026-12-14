const { sentryWebpackPlugin } = require('@sentry/webpack-plugin')

const bundledWorkspacePackages = [
  '@balcato/core',
  '@balcato/email',
  '@balcato/validation',
  'better-auth',
  'better-call',
  'rou3',
]

module.exports = (options) => {
  const [nodeExternals] = options.externals
  const sentryAppMode = process.env.BALCATO_SERVER_APP_MODE
  // Only staging reports to Sentry; production builds skip the source-map upload.
  const isSentryBuild = sentryAppMode === 'stg'
  const plugins = [...(options.plugins ?? [])]

  if (isSentryBuild) {
    const missingSettings = [
      ['SENTRY_ORG', process.env.SENTRY_ORG],
      ['SENTRY_PROJECT', process.env.SENTRY_PROJECT],
      ['SENTRY_AUTH_TOKEN', process.env.SENTRY_AUTH_TOKEN],
      ['BALCATO_RELEASE_SHA', process.env.BALCATO_RELEASE_SHA],
    ].filter(([, value]) => !value)

    if (missingSettings.length > 0) {
      throw new Error(
        `Staging server builds require ${missingSettings.map(([name]) => name).join(', ')}.`,
      )
    }

    if (!/^[a-f0-9]{40}$/i.test(process.env.BALCATO_RELEASE_SHA ?? '')) {
      throw new Error(
        'BALCATO_RELEASE_SHA must be a full Git commit SHA in staging builds.',
      )
    }

    plugins.push(
      sentryWebpackPlugin({
        org: process.env.SENTRY_ORG,
        project: process.env.SENTRY_PROJECT,
        authToken: process.env.SENTRY_AUTH_TOKEN,
        release: { name: process.env.BALCATO_RELEASE_SHA },
        sourcemaps: { filesToDeleteAfterUpload: ['**/*.map'] },
        errorHandler: (error) => {
          throw error
        },
        telemetry: false,
      }),
    )
  }

  return {
    ...options,
    ...(isSentryBuild ? { devtool: 'hidden-source-map' } : {}),
    plugins,
    output: {
      ...options.output,
      library: {
        type: 'commonjs2',
      },
    },
    resolve: {
      ...options.resolve,
      extensionAlias: {
        '.js': ['.ts', '.tsx', '.js'],
      },
    },
    externals: [
      (context, callback) => {
        const request = context.request

        if (
          bundledWorkspacePackages.some(
            (packageName) =>
              request === packageName || request?.startsWith(`${packageName}/`),
          )
        ) {
          return callback()
        }

        return nodeExternals(context, callback)
      },
    ],
  }
}
