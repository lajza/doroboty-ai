# PostHog analytics and session replay

Slug: `posthog-analytics`
Created: 2026-12-01

## Goal

AIPH3 stage 4 (docs/source/aiph3-program.md) requires working product analytics and session replays. The prototype previously sent nothing (FEATURES SYS-03 "Removed"); Filip decided on 2026-12-01 to drop that rule.

## Decisions (Filip, 2026-12-01)

- PostHog Cloud EU. Autocapture on. Session replay on.
- Private places are excluded: autocapture ignores them, replay masks their text.

## Behavior

- `src/lib/analytics.ts` initializes PostHog only when `VITE_POSTHOG_KEY` is set at build time. Local runs and e2e tests have no key, so the "no external requests" e2e checks stay valid for that configuration.
- Pageviews on hash changes (`capture_pageview: { path, hash }`), pageleave, `app_version` super property.
- Replay: `maskAllInputs`; `maskTextSelector` = `.ph-no-capture` (exported as `PRIVATE`); default block class moved to unused `ph-block` so private text is masked, not hidden.
- `PRIVATE` marks: application answer and own-work text (application-record.tsx), attachment list and the brief's own-work quote (own-work.tsx). Other displayed content is synthetic fixture data.
- Anonymous only: `person_profiles: identified_only`, persistence in localStorage (no cookies). Cookieless mode was not used: it needs a project setting and its replay support was not verified.
- When enabled: footer notice with a link and an updated privacy page.

## Test button

"Zobacz oferty" on the homepage (src/features/prototype/home.tsx).

## Acceptance criteria

- [x] `./scripts/verify` passes on Node 24 without the key.
- [x] Build with a key: PostHog requests go through the same-origin proxy `/r/*` (ad blockers dropped direct requests to eu.i.posthog.com); click on "Zobacz oferty" visible in PostHog Activity.
- [ ] Replay shows masked inputs and masked answer/own-work text.
- [x] FEATURES.md SYS-03 and docs/release.md updated.

## Merge with PostHog wizard PR #1 (2026-12-01)

The PostHog wizard merged a parallel setup to `main`. Kept: its named events, now sent through `capturePosthog` in `src/lib/analytics.ts`; properties are categories, IDs and counts only. Dropped: second `posthog.init` (`VITE_PUBLIC_POSTHOG_*`), `posthog.identify` with fixture person IDs (every tester playing the same persona would share one profile), the dev-mode throw without a key, the "Zmień osobę" reset, PostHog logs and `PostHogErrorBoundary` (the app's own boundary catches first; it now calls `captureCrash`).

## Verified in production (2026-12-01)

Click on "Zobacz oferty" arrived as `$autocapture` followed by `$pageview` `/#/oferty`; one session recording (39 s, 1 click). Not yet checked by eye: masking of inputs and answer/own-work text inside a replay.

Error tracking: project setting `autocapture_exceptions_opt_in` turned on (2026-12-01). A deliberate uncaught test error in production arrived as `$exception` at 22:13 Warsaw time. The PostHog error-tracking wizard was not used; code already had `capture_exceptions` and `captureCrash`.
