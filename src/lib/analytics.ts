// Product analytics (PostHog Cloud EU): autocapture, hash-route pageviews and session replay.
// Starts only when VITE_POSTHOG_KEY is set at build time, so local runs and tests send nothing.
import posthog from "posthog-js";

/**
 * Put this class on any element that shows text a user typed (answers, own-work text, file names).
 * Autocapture ignores clicks inside it and session replay masks its text.
 * Form fields need no class: every input, textarea and select is masked globally.
 */
export const PRIVATE = "ph-no-capture";

export const analyticsKey: string = (import.meta.env.VITE_POSTHOG_KEY ?? "").trim();

export function initAnalytics(): void {
  if (!analyticsKey) return;
  posthog.init(analyticsKey, {
    // Same-origin proxy (vercel.json rewrites /r/*) so ad blockers do not drop events and replays.
    api_host: "/r",
    ui_host: "https://eu.posthog.com",
    // Hash routes (/#/app/...): count a pageview whenever the hash changes.
    capture_pageview: { path: true, hash: true },
    capture_pageleave: true,
    autocapture: true,
    // Uncaught errors and promise rejections; render crashes go through captureCrash.
    capture_exceptions: true,
    // Anonymous visitors only; the ID lives in localStorage, never in a cookie.
    persistence: "localStorage",
    person_profiles: "identified_only",
    session_recording: {
      maskAllInputs: true,
      maskTextSelector: `.${PRIVATE}`,
      // Keep the default block class unused so PRIVATE masks text instead of hiding whole blocks.
      blockClass: "ph-block",
    },
  });
  posthog.register({ app_version: __APP_VERSION__ });
}

/** Named product event. Properties must never contain text a user typed. */
export function capturePosthog(
  event: string,
  properties?: Record<string, boolean | number | string>,
): void {
  if (analyticsKey) posthog.capture(event, properties);
}

/** Render crash caught by the app's error boundary (message and stack only). */
export function captureCrash(error: Error): void {
  if (analyticsKey) posthog.captureException(error);
}
