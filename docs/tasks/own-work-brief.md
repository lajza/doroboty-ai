# Own-work field and recruiter brief instead of Match Score

Slug: `own-work-brief`
Created: 2026-11-29

## Goal

AIPH3 Case Forge prototype for idea I5 (opportunity P1: "before inviting, the employer does not know whether the candidate can actually do this work"). The user is the employer. The path runs end to end: a candidate applies with an optional "what did you do yourself" field → the employer sees applications ordered by the clarity of the candidate's own role, each with a short brief and no Match Score → the employer invites a candidate.

## Context (from discovery, fictional case data)

- S9: the candidate's sentence about their own role predicts continuation after the first conversation: own responsibility 39.7% (454/1144) vs side activity 13.1% (86/656), June 2026. Match Score does not separate them (74.7 vs 77.0).
- S10: on 75 held-out June jobs, among the first 4 people ordered by the rule below, 38.0% (114/300) continued; by Match Score 28.0% (84/300); random about 29%. The agent's pair scoring was not blind.
- S9 was measured on the draft answer before the writing assistant, which keeps the candidate's concrete detail intact in only 28.4% (3322/11700) of applications. Therefore the product needs a dedicated candidate input (decision 2026-11-29).
- Interview F4: "If I only see 87 points, I still don't know what to base the next question on."

## Decisions

- The candidate gets an optional field: what you did yourself in one project. The form says employers read it first and that it can improve results. Input: text plus any number of attachments: links, screenshots, a voice note (transcribed) or a screen recording. Recordings state that a person watches them and AI only summarises.
- Ordering rule (4 yes/no questions): own responsibility, concrete task, effect in use, role boundary. Order by number of "yes", ties by Q1, then Q3, then earlier submission.
- The recruiter sees the four answers (described / missing) next to the brief, never a total score; each "missing" suggests an interview question.
- Match Score is removed from employer views. The candidate's own views are unchanged.

## Simulated, not real

- Brief text, the four answers, transcription and summaries of attachments are prepared scenario results (as with the existing Match Score/summary). No model call.
- Attachments store only names, kinds and links in localStorage; file contents are not stored.
- Six synthetic candidates are seeded on job "AI Product Manager" (Karolina Wiśniewska) so that ordering is visible. They are not selectable personas.

## Acceptance criteria

- [ ] Candidate form shows the optional own-work field with explanation and attachment kinds; submission works with and without it; drafts keep it.
- [ ] Version-1 saves/imports without the new fields still load (defaults).
- [ ] `/#/app/kandydaci` for Karolina lists applications ordered by the rule with brief and four answers; no Match Score.
- [ ] `/#/app/kandydaci/:id` shows the brief, own-work text and attachments; no Match Score; inviting still works.
- [ ] Desktop 1280 / mobile 390 checked; keyboard access; FEATURES.md updated; `./scripts/verify` run and results recorded.

## Implementation and verification (2026-11-29)

- Model: `ownWork` (text + attachments) on drafts and applications, `brief` on applications, `exampleBrief`/`listed` on persons; all defaulted, so version-1 saves and imports load. `scenarioBrief` and `rankApplications` in `model.ts`.
- UI: `own-work.tsx` (OwnWorkEditor, AttachmentList, CriteriaList, BriefSummary) composed into the application form, employer list and ApplicationRecord; styles in `application.css` and `records.css` using existing contour/fact roles. Match Score stays on candidate views only.
- Seeds: `data/own-work-seeds.json` and six hidden synthetic candidates in `people.json`.
- Checks run with Node 25.9.0: `format:check`, `lint`, `typecheck`, `test` (31 unit tests, including ordering, verbatim sentences, empty field and legacy defaults), `verify:packet` and `build` passed.
- Not run: `./scripts/verify` stops at `design-system:check`, which requires Node 24 exactly. `test:e2e` could not start: the locked Playwright expects chromium_headless_shell-1243, which is not provisioned. Per AGENTS.md nothing was installed.
- Manual browser check (desktop, Chrome, dev server): employer list order Ewa, Piotr, Marek, Joanna, Kamil, Agata, Bartosz; candidate Anna submitted text plus a link and appeared third (3 answers, tie with Piotr broken by earlier submission); detail view shows the Own work tab and missing-answer questions; picker hides synthetic candidates. Mobile width and keyboard pass not yet done.

- Added after review with Filip: top-right badge "Jasny opis własnej roli" (kit yellow mark role with ink contour and Lucide Quote icon; pink avoided because it means primary action, no check icon because the description is not verified) on employer list entries with at least 3 of 4 answers. Named after what the rule measures, not "initiative" or amount filled (Kamil and Agata filled the field but score 1). Checked in the browser: Ewa, Piotr and Anna show it; others do not. Lint, types and 31 unit tests pass.

- Mobile and keyboard (2026-11-29, Chrome, 390px in same-origin iframes because the window could not be narrowed): employer list and detail have no horizontal overflow; the badge wraps under the name; the brief rows stack; the margin brief follows the materials. Candidate form Tab order: own-work text → link input → Dodaj link → screenshot/voice/recording pickers (focus-within outline).

## Separate review (2026-11-29)

Reviewed the full diff: schema defaults and legacy import, seed construction, submit/draft wiring, ordering, employer-only rendering of brief/badge and candidate-only Match Score, attachment rendering, CSS ownership. Findings fixed: attachment `url` accepted any string in the schema, so an imported scenario could place a non-http(s) scheme into an `href`; the schema now allows only an empty value or an http(s) link (unit test added). Clarified the rule comment. Known limits kept as documented: a candidate persona without `exampleBrief` who fills the field gets no brief and sorts last; seeds attach to the first job; existing saves need reset/import to show seeds. `git diff --check` clean. Checks after fixes: format, lint, types, 32 unit tests, packet verification and build pass; `./scripts/verify` (Node 24) and browser journeys not run, as above. No merge or publishing claimed.
