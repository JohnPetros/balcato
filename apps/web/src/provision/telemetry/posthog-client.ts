import type { PostHog, PostHogConfig, Properties } from 'posthog-js'

export type PostHogClient = {
  init(token: string, options: Partial<PostHogConfig>): void
  identify(distinctId: string): void
  capture(eventName: string, properties: Properties): void
  reset(options: Parameters<PostHog['reset']>[0]): void
  get_distinct_id(): string | undefined
}

/**
 * Downloads PostHog on initialization, so browsers without analytics never fetch it.
 * Operations run in order once the download finishes. A failure drops the later ones,
 * which keeps events from being sent under an identity that was never applied.
 */
export const LazyPostHogClient = (): PostHogClient => {
  let posthog: PostHog | undefined
  let operations = Promise.resolve()

  function enqueue(operation: () => Promise<void> | void): void {
    operations = operations.then(operation)
    operations.catch(() => undefined)
  }

  return {
    init(token, options) {
      enqueue(async () => {
        const { PostHog } = await import('posthog-js')
        posthog = new PostHog()
        posthog.init(token, options)
      })
    },
    identify(distinctId) {
      enqueue(() => posthog?.identify(distinctId))
    },
    capture(eventName, properties) {
      const timestamp = new Date()
      enqueue(() => void posthog?.capture(eventName, properties, { timestamp }))
    },
    reset(options) {
      enqueue(() => posthog?.reset(options))
    },
    get_distinct_id() {
      return posthog?.get_distinct_id()
    },
  }
}
