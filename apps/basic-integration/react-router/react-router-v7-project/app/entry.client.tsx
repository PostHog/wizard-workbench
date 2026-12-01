import { startTransition, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { isRouteErrorResponse, type ClientOnErrorFunction } from "react-router";
import { HydratedRouter } from "react-router/dom";
import posthog from "posthog-js";
import { PostHogProvider } from "@posthog/react";

const posthogToken = import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
const posthogHost = import.meta.env.VITE_PUBLIC_POSTHOG_HOST?.trim();
const posthogConfigured = Boolean(posthogToken && posthogHost);

if (posthogConfigured) {
  posthog.init(posthogToken!, {
    api_host: posthogHost,
    defaults: "2026-08-30",
    capture_exceptions: true,
    tracing_headers: [window.location.hostname],
  });
} else if (import.meta.env.DEV) {
  if (!posthogToken) {
    console.error(
      "VITE_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once VITE_PUBLIC_POSTHOG_PROJECT_TOKEN is configured",
    );
  }
  if (!posthogHost) {
    console.error(
      "VITE_PUBLIC_POSTHOG_HOST variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once VITE_PUBLIC_POSTHOG_HOST is configured",
    );
  }
}

// React Router catches route render, loader, action, and fetcher errors before browser globals.
// Skip intentional response errors and the browser's sanitized copy of a server error.
const onError: ClientOnErrorFunction = (error) => {
  if (!posthogConfigured) return;
  if (isRouteErrorResponse(error)) return;
  if (error instanceof Error && error.message === "Unexpected Server Error") return;
  posthog.captureException(error);
};

const app = (
  <StrictMode>
    <HydratedRouter onError={onError} />
  </StrictMode>
);

startTransition(() => {
  hydrateRoot(
    document,
    posthogConfigured ? <PostHogProvider client={posthog}>{app}</PostHogProvider> : app,
  );
});
