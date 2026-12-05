# Clear-role badge: AI summary popover

Slug: `clear-role-badge-ai-summary`
Created: 2026-12-05

## Goal

On the employer candidate list (`/#/app/kandydaci`), the "Jasny opis własnej roli" badge shows a short simulated AI summary of what the candidate did themselves.

## Context

Decision by Filip (2026-12-05): a new AI summary in the popover, in addition to the brief that stays visible on the card; signalled with an "i" icon, no blinking (WCAG 2.2.2, distraction). Risk noted before implementation: an AI rewrite of the candidate's own words is the layer I5 removed (the assistant kept the candidate's specifics in only 28.4% of case applications), so the popup states it is a scenario simulation that summarises without assessing, and points to the unchanged words in the brief.

## Plan

- [x] Add optional `aiSummary` to the brief schema (default `""`, so version-1 saves and imports still parse).
- [x] Write synthetic summaries for badge-eligible briefs: Ewa, Piotr (seeds), Anna (`exampleBrief`), faithful to their own-work text or CV.
- [x] `ClearRoleBadge` in `own-work.tsx`: Base UI Popover with `openOnHover`; plain badge when no summary.
- [x] Styles in `records.css`: Poster People ink contour, no shadow, reduced-motion safe.
- [x] Update FEATURES.md (EMP-07, OPS-12).
- [x] Run `./scripts/verify`; check desktop, mobile tap and keyboard.

## Acceptance Criteria

- [x] Hover on the badge opens the summary; moving away closes it.
- [x] Tab to the badge + Enter/Space opens it; Escape closes it.
- [x] Tap opens it on mobile width; the popup fits a 375 px viewport.
- [x] Badge without a summary stays a non-interactive label.
- [x] Summary text is masked in session replay (`PRIVATE`).
- [x] `./scripts/verify` passes.

## Files / Areas

- `src/features/prototype/model.ts`, `own-work.tsx`, `workspace.tsx`
- `src/features/prototype/data/own-work-seeds.json`, `people.json`
- `src/app/records.css`, `FEATURES.md`

## Revision 2026-12-05: summarise materials, not the description

Filip saw that the first popover restated the brief already visible on the card. Decision: the popover summarises what is inside the attached materials (screenshot, recording, voice note, link), one entry per material, which the card does not show. `aiSummary` became `materialsSummary` (kind, name, summary; default `[]`). Seeded Ewa and Piotr have entries aligned with their attachments; Anna's prepared brief has none, because the prototype stores only names of files she adds. The popup sits above the floating bug-report trigger (z-index 50).
