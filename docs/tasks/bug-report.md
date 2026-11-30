# Bug report button and error screen

Slug: `bug-report`
Created: 2026-11-30

## Goal

Before publishing the prototype on Vercel for AIPH3 course participants (open link, synthetic data), testers need a way to report a problem, and a runtime crash must not leave a blank page. This closes the production-readiness items `support-info` and `observability-preparation` (docs/production-readiness.html).

## Decisions (Filip, 2026-11-30)

- Floating "Zgłoś błąd" button in the bottom-right corner on every screen (top-right would cover the menu and navigation).
- The tester marks the place of the problem by clicking an element on the page, then describes it.
- Reports go by e-mail (mailto) to gicior@ymail.com. No backend, no third-party form service, no tracking tool. The address is public in the page source by Filip's decision.

## Behavior

- Button → pick mode: a hint bar explains what to do; the hovered element is outlined; a click/tap marks it. Escape or "Anuluj" cancels; "Pomiń" opens the form without marking (keyboard path).
- Dialog: marked place (re-mark possible), required description, list of technical details that will be attached, "Otwórz e-mail" (mailto with subject and body) and "Kopiuj treść" fallback.
- Report body: description, screen (hash route), marked element (role/label/short visible text, nearest heading), active persona role, viewport, user agent, build version. Values of form fields are never included; visible text is truncated.
- Error boundary: on a render crash shows a Polish error screen with reload, report (mailto with error message, no stack) and download of the raw local save.

## Acceptance criteria

- [ ] Button visible on public and workspace screens at 1280 and 390; does not cover the last content (page bottom padding) and sits under modal dialogs.
- [ ] Pick mode works with mouse and tap; Escape cancels; keyboard path via "Pomiń"; focus returns to the button after closing.
- [ ] mailto link contains the address, subject and body with the marked element; form field values excluded.
- [ ] Error screen renders instead of a blank page and offers reload/report/export.
- [ ] Unit tests for report building; e2e journey for the button; `./scripts/verify` passes on Node 24; FEATURES.md updated.

## Implementation and verification (2026-11-30)

- `bug-report-model.ts` (report text, mailto, element description that removes form fields before reading text), `bug-report.tsx` (floating button, pick mode, dialog), `error-boundary.tsx` (crash screen), `src/app/bug-report.css`. Recipient comes from `VITE_BUG_REPORT_EMAIL` at build time and is not stored in Git; without it only "Kopiuj treść" is offered. `__APP_VERSION__` is the Vercel commit SHA or "lokalna".
- Also fixed an I5 regression found by the first full e2e run: at ≤600px the three record tabs clipped the CV tab at 320px (`records.css`). Four e2e tests were updated for intended I5 behavior (extra own-work textboxes and keyboard stops, extra "Własna praca" tab, no Match Score for employers).
- Node 24.22.3 (nvm) and Playwright chromium-headless-shell 1243 were installed with Filip's approval. `./scripts/verify` passed: format, design-system check, lint, types, 36 unit tests, packet, build, 38 e2e tests (including 4 new bug-report journeys at 1280/390, keyboard path, field values excluded, axe on the dialog).
- Screenshots at 1280 and 390 with a sample recipient: button, pick highlight, dialog; mailto body checked. Crash screen checked once by a temporary thrown error in the dev server (reverted).

## Separate review (2026-11-30)

Reviewed the full diff. No blocking findings. Known limits kept: on touch devices tapping a form field during pick mode may focus it before the click is captured; very long reports can exceed the mailto length some mail clients accept (copy fallback exists); the description is kept after sending until the page reloads; "Pobierz kopię danych" does nothing when there is no save.
