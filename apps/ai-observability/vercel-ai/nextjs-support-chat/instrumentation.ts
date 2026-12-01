import { PostHogSpanProcessor } from '@posthog/ai/otel'
import { resourceFromAttributes } from '@opentelemetry/resources'
import { NodeSDK } from '@opentelemetry/sdk-node'

const projectToken = process.env.POSTHOG_API_KEY
const host = process.env.POSTHOG_HOST
const missingVariable = !projectToken ? 'POSTHOG_API_KEY' : !host ? 'POSTHOG_HOST' : undefined

export const posthogSpanProcessor =
    projectToken && host
        ? new PostHogSpanProcessor({
              projectToken,
              host,
              privacyMode: false,
          })
        : undefined

if (posthogSpanProcessor) {
    const sdk = new NodeSDK({
        resource: resourceFromAttributes({
            'service.name': 'support-chat',
        }),
        spanProcessors: [posthogSpanProcessor],
    })

    sdk.start()
} else if (process.env.NODE_ENV !== 'production') {
    console.warn(
        `${missingVariable} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missingVariable} is configured`
    )
}
