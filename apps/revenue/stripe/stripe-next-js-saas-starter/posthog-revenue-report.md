# PostHog Revenue Analytics Setup

## Changes made

- Confirmed the project’s canonical PostHog distinct ID is `String(user.id)` from existing `identify` and server capture calls.
- Added `posthog_person_distinct_id` metadata to Stripe Checkout Session creation.
- Added the same metadata to `subscription_data`, ensuring the Stripe Subscription created by Checkout can be linked to the matching PostHog person.
- Preserved the existing `client_reference_id` value because the checkout success route uses it to find the local user.
- Configured the supplied PostHog project token and ingestion host through local environment variables.
- Added no Stripe API calls and made no changes to payment amounts, subscription behavior, or checkout reconciliation.

## Files modified or created

- `lib/payments/stripe.ts` — added PostHog person metadata to the existing Stripe Checkout Session and Subscription creation parameters.
- `.env` — configured `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` and `NEXT_PUBLIC_POSTHOG_HOST`.
- `posthog-revenue-report.md` — created this report.

## Verification

- The production build compiled successfully and passed its TypeScript phase.
- Final page-data collection could not complete because `POSTGRES_URL` is not configured in the local environment; this is unrelated to the revenue analytics change.
- Verified that no direct Stripe Customer, Charge, PaymentIntent, Invoice, Refund, or Transfer creation calls exist elsewhere in the application. Checkout is the relevant creation path, and its generated Subscription now carries the attribution metadata.

## Manual next steps

1. Configure `POSTGRES_URL` with the application database connection, then run `pnpm build` again for a complete production build.
2. Ensure the same PostHog environment variables are configured in the deployment environment.
3. Complete a test subscription checkout and confirm the resulting Stripe Checkout Session and Subscription contain `posthog_person_distinct_id` metadata.
4. Confirm the Stripe data source is connected and syncing in PostHog so person-level revenue appears in revenue analytics after ingestion.
