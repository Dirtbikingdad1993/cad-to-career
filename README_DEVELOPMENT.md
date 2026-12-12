# CAD to Career — Development and Release Status

## Current stack
- React and strict TypeScript for the course shell, search and glossary. Existing drafting, assessment and lesson views retain their JavaScript event handlers. esbuild produces static assets and crawlable course pages.
- **Public** GitHub repository: Dirtbikingdad1993/cad-to-career (never commit secrets or private exam keys)
- Vercel production: https://cad-to-career.vercel.app/
- Supabase Auth, PostgreSQL, private Storage and JWT-authenticated Edge Functions
- Responsive Android PWA with offline lesson files and on-device draft cache

## Implemented
- 53 detailed lessons, including 20 core lessons and 33 additional practice-only lessons, with 159 practice quiz questions and a student dashboard
- Real 2D SVG CAD editor, numeric dimensions, import/export, undo/redo
- Five project briefs and five assessment rubrics
- Email/password account registration, login, logout, recovery and password updates
- Private cloud workspace per authenticated user; automatic save after edits, restore on login
- Guest-to-account import and account-to-account isolation
- Official server-side quiz scoring with **60 different server-held official questions**, a 5-attempt/24h limit and `foundations-v2-private` credit, plus exercise confirmations and Project 1 geometry checks. The 159 publicly visible questions remain local **practice only**.
- The existing certificate uses only the original 20 core lessons. Additional lesson quizzes and confirmations are practice records and do not create official assessment entries or change credential eligibility.
- Private evidence uploads for Projects 2–5 and Needs Review status
- Reviewer-only queue, private short-lived evidence links, verdicts, rubric scores and feedback
- Server-controlled credential eligibility and minimal public credential verification
- Student account protection via Supabase RLS; Vercel previews protected, production public
- Unit smoke tests and security-focused checks

## Live Supabase project
- Project: `kcerxxauczxydmexcdly` (us-west-1)
- Publishable key is in public `cloud-config.js`, as intended. **Never** commit service-role keys.
- Applied migrations include the initial schema, secure cloud workspaces, reviewer integrity, least-privilege student grants, atomic reviewer decisions, opt-in portfolio drafts, and `20261117103000_private_official_quiz.sql` / `20261117104500_service_private_quiz_usage.sql`.
- Edge Functions: `cad-assess` (JWT required) and `cad-verify` (public read-only)
- RLS and private quiz tests using synthetic users passed. Tested correct and incorrect answers, rate limits, and service-only bank access; all synthetic records were rolled back.

## Before broad enrollment

One confirmed reviewer has access. Verify the sign-in and private review process with that account and a separate ordinary learner. Privacy and terms identify the operator. Follow [the operations guide](docs/launch-operations.md) for the 30-day verified deletion process, export and credential withdrawal.

Keep new file intake paused when the scanning worker has no current heartbeat. Verify the mail sender, URL allowlist, actual Android and desktop sign-in and recovery, assistive technology and a complete consented review cycle before advertising public certification. Track the unresolved checks in [issue 15](https://github.com/Dirtbikingdad1993/cad-to-career/issues/15).

## Privacy and credential integrity
- Cloud workspace JSON is for **practice**; localStorage and browser states are not trusted as certification evidence.
- Official quiz and Project 1 scores are computed independently in a JWT-authenticated Supabase Edge Function and saved by a service role.
- Human-reviewed Projects 2–5 require authorized reviewer membership. No student may self-assign a reviewer role.
- A certificate is issued only after all official course and project requirements pass, capstone ≥85/100, confirmed email, and a server-side eligibility check.
- Public verification returns name, program, issue date and validity only. It does not disclose student emails or CAD files.

## Run the independent application

Use Node 22 or 24, npm and Python 3 at the repository root. The optional Base44 subproject has its own build. This site needs neither its SDK nor Lovable.

```bash
npm ci --ignore-scripts
npm run build
npm run preview
```

Open http://localhost:8000/#/courses and rebuild after changes. Only serve `vercel-output/`. The source directory contains backend and test code and does not contain the compiled UI. No secret or environment variable is needed for guest practice or the build.

## Authentication and storage

The public `cloud-config.js` supplies the Supabase project URL and publishable key. For integration testing use a dedicated development project with matching migrations, Edge Functions and CSP hosts. Do not send test registrations to production. For deployment use the exact site and redirect origins in [the checklist](docs/public-launch-checklist.md). Keep confirmation enabled. Verify that recovery returns to `/#/reset-password`, an updated password works and the old password fails.

Supabase provides `SUPABASE_URL` and the server credentials `SUPABASE_SECRET_KEYS` or `SUPABASE_SERVICE_ROLE_KEY` to functions. The worker also needs a private service role key. Optional tutor settings are `OPENAI_API_KEY` and `OPENAI_MODEL`. Keep them out of the browser bundle and repository. `SUPABASE_MANAGEMENT_PAT` is only for the operator's Auth check. The read-only command is `node scripts/auth-redirects.mjs check`. Configure the verified sender in the private Auth dashboard. Social buttons require the corresponding provider configuration.

## Test the production output

```bash
npm run build
npm test
npm ci --prefix tests/db --ignore-scripts
node --test tests/db/*.test.cjs
python3 -m venv /tmp/cad-browser
/tmp/cad-browser/bin/pip install playwright==1.56.0
/tmp/cad-browser/bin/python -m playwright install chromium
/tmp/cad-browser/bin/python -B tests/browser.py
```

The browser runner also accepts `CHROMIUM_PATH`. It exercises two isolated HTTP fixtures, separate browser sessions, 360 and 1280 px layouts, the lesson checks and CAD controls. No actual emails or credentials are issued. Run `tests/db/learner-rollback.sql` and `tests/db/launch-rollback.sql` in isolated privileged transactions on a migrated test database. Check the final assertions and rollback. Pair this evidence with real device testing for issues 7, 10 and 15.

## GitHub and Vercel

Branch from current `main` with `git switch -c feature/short-name`, commit source and lockfile changes, push the topic branch and open a pull request into `main`. Keep generated output out of Git. GitHub Actions runs the checks on the PR and main. For public application changes, check the protected Vercel preview against the exact head SHA. Review the browser console and test refresh, keyboard navigation and small widths. Merge after checks pass. The production deployment must be READY for the merged SHA before release. Compare the served UI assets with a clean build. Documentation-only changes may skip Vercel via `ignoreCommand`. Promote the last known working deployment if a release fails. A Vercel deployment does not apply migrations or deploy Edge Functions.

## License
Repository remains private with no declared open-source license. Course content is free to access, but do not assume source redistribution permissions.

