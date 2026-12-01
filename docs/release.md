# Release on Vercel

Static hosting for AIPH3 course participants: open link, synthetic data only, no server state. Owner and incident responder: Filip. Verified against Vercel documentation on 2026-11-30 (instant-rollback, node-js-versions, environment-variables, notifications, plans/hobby).

## Settings

- Plan: Hobby (personal, non-commercial course project). Included Fast Data Transfer: 100 GB per month; the full build is about 16 MB.
- `vercel.json`: `npm ci`, `npm run build`, output `dist/`. Hash routes need no rewrites.
- Node.js: `package.json` `engines` (`>=24 <27`) overrides the project setting. Check the Node version in the first build log; if it is not 24.x, decide whether to pin `engines` or accept it.
- Environment variable `VITE_BUG_REPORT_EMAIL` (Production and Preview): recipient of bug reports. It is read at build time and becomes visible in the page source. A change applies only after a redeploy.
- Environment variable `VITE_POSTHOG_KEY` (Production only): PostHog Cloud EU project key (`phc_...`). Without it analytics and session replay stay off. Public by design; it becomes visible in the page source. In the PostHog project keep autocapture and session replay enabled. Events go through the same-origin proxy `/r/*` (rewrites in `vercel.json` to PostHog EU), so ad blockers do not drop them.
- Production branch: `main`.

## Smoke test after each production deployment (5 minutes, phone and desktop)

1. Open the production URL over HTTPS; the homepage loads without console errors.
2. Enter as Anna Kowalska → apply to "AI Product Manager" with the own-work field and a link → submit.
3. Switch to Karolina Wiśniewska → `/#/app/kandydaci` shows the ordered list with briefs → open Anna's application → invite.
4. Reload: the scenario survives. Open a copied `/#/app/kandydaci/...` link directly: it loads.
5. "Zgłoś błąd" → mark an element → "Otwórz e-mail" opens a message addressed to the configured recipient.
6. The build log shows the expected commit and Node version.
7. PostHog → Activity: a click on "Zobacz oferty" on the homepage appears as an autocaptured event; Session replay shows the session with form fields masked.

## Roll back

On Hobby only the immediately previous deployment can be restored.

1. Project overview → Production Deployment tile → **Instant Rollback** → select the previous deployment → **Continue** → **Confirm Rollback**.
2. After a rollback, automatic assignment of new deployments to the production domain is off. To resume, click **Manage** on the production tile, pick the fixed deployment and confirm (or `vercel promote <url>`).
3. Tell testers. A tester whose browser saved data with the newer version may see the incompatible-save screen in the older one; data is not overwritten and can be exported or reset in Settings.

## Recovery

- Failed build: Vercel e-mails the deployment creator by default (Settings → My Notifications → Deployment Failures). Production keeps serving the last successful deployment. Fix locally, run `./scripts/verify`, push again.
- Broken screen reported by a tester: reproduce with the reported screen and version, roll back if the main journey is blocked, then fix forward.
- Tester data problems: Settings → export, import or reset. The crash screen also offers a download of the raw save.
