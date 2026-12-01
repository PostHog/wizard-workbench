# Replay Vision for Court Booking

**Deploy this change first:** session replay only records from code your users run, so your scanners start when the first new recording arrives. Deploy `src/main.tsx`, `package.json`, and `pnpm-lock.yaml`, and set `VITE_POSTHOG_KEY` and `VITE_POSTHOG_HOST` in the production build environment. The browser PostHog SDK was installed and initialized during this run, so this app now has PostHog instrumentation once that release is live.

Session replay is enabled and already recording in this project: there are **3 recordings in the last 30 days**. No sessions were scannable in the most recent 7-day estimation window, so all current scanner estimates are **0 monthly credits**. New, eligible recordings will be needed for observations after deployment.

## What Replay Vision watches

All three existing scanners were refreshed in place for the Court Booking product. They use the low/unknown-volume scope: an unfiltered `RecordingsQuery`, **1% sampling**, and **Free credits only**. Each observation is estimated at **5 credits**; their current projected spend is **0 credits/month** because the estimate found 0 scannable sessions.

- **Court Booking booking problems** — a monitor for visible booking failures: courts not appearing, an invalid court route showing “Court not found,” an unresponsive time-slot selector, confirmation not reaching “Booking confirmed,” or a broken confirmation screen. Scope: all recordings (unfiltered `RecordingsQuery`). Estimated spend: **0 credits/month** at current volume.
- **Court Booking booking outcome** — a classifier for the booking-flow outcome: selecting a padel court, choosing a time slot, submitting confirmation, and reaching the resulting outcome. It supports a session-outcome trend when scans resume. Scope: all recordings (unfiltered `RecordingsQuery`). Estimated spend: **0 credits/month** at current volume.
- **Court Booking session summaries** — a summarizer using the app’s booking vocabulary to describe browsing courts, selecting a time slot, confirming a booking, and the resulting session behavior. Scope: all recordings (unfiltered `RecordingsQuery`). Estimated spend: **0 credits/month** at current volume.

## Current limitation

All three scanners remain **paused** (`disabled_reason: free_credits_used`), preserving their pre-existing state rather than re-enabling them automatically. They will not produce observations until they are enabled and eligible to use free credits. You can enable a scanner or change its **Free credits only** setting in its scanner UI if you want it to run. Once released instrumentation produces booking-flow traffic, rerun setup to size the scanners from real volume; a higher-volume setup can narrow the scope to `/book/:courtId` and `/confirmation`.

## Where to look

Open the **Replay vision** page in PostHog to view each scanner and its results. First observations appear there as new eligible recordings complete and the paused scanners are able to scan them.
