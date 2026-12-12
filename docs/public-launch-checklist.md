# CAD to Career — public launch checklist

## Release status · December 11, 2026

**Public course preview available. Unrestricted enrollment and verified graduation still need live evidence.**

- #41 reconciled nine current dependency updates in the separate Base44 app. #42 delivered the React and TypeScript learning interface. GitHub checks passed and Vercel served the exact tested production bundle. The owner approved the foundation.
- The automated browser exercise used two isolated HTTP fixtures. It covered the first four lessons, incorrect and correct feedback, different CAD models, logout and restoration at 360 and 1280 px. Database transactions checked learner isolation, reviewer rights, score validation, history visibility and revocation, then rolled back. The synthetic transactions did not issue an actual credential.
- Email registration and confirmation are enabled. The public provider settings show the four optional social providers disabled. The read-only GitHub URL check reported no configured management token. The exact private URL settings, sender configuration, external mail delivery and real reset flow remain unverified.
- One confirmed reviewer has access. The operator, retention terms and verified deletion process are published. Verify the contact and operational response separately. The database reported no recent scanner heartbeat. Keep uploads paused until a real worker passes the checks in [operations](launch-operations.md).
- Supabase reports a leaked-password protection warning. Review this separately before broad release. Verify alerts, abuse controls, account recovery, accessibility and search indexing.
- Follow [real-device acceptance](DEVICE_ACCEPTANCE.md) and record redacted evidence for issues 2, 4, 7, 10 and 15. Do not infer a successful run from a green build.

Supabase project: `kcerxxauczxydmexcdly` (CAD to Career).

## 1. Authentication redirect configuration — mandatory
Open [Supabase Auth URL Configuration](https://supabase.com/dashboard/project/kcerxxauczxydmexcdly/auth/url-configuration).

Set:
- **Site URL:** `https://cad-to-career.vercel.app`
- **Additional Redirect URLs:** `https://cad-to-career.vercel.app/**`
- For local development only: `http://localhost:8000/**`

Keep Email Confirmation enabled. Do not publish test accounts or passwords. The frontend signup and recovery requests now specify the fixed production return URL. Re-test fresh emails after SMTP is enabled; old emails cannot validate a new setting.

**Repeatable configuration option:** I added [a GitHub Actions workflow](https://github.com/Dirtbikingdad1993/cad-to-career/actions/workflows/supabase-auth-urls.yml) and a `scripts/auth-redirects.mjs` command. They can read or update the exact site/redirect URLs while preserving existing allowlisted destinations. They require a **project-scoped Supabase Management API token** stored as the protected repository secret `SUPABASE_MANAGEMENT_PAT` with `auth_config_read`, `auth_config_write` and `project_admin_write` permissions. Create that secret yourself, then run the workflow with mode **configure**. The tool connection here does not expose your Supabase Management API token, so this workflow has **not** been run. It does not manage SMTP credentials.

The script will also assert that email confirmation remains enabled. No third-party OAuth providers are automatically enabled without their own verified client credentials.

## 2. Transactional signup and password-reset email — mandatory for public users
Supabase's built-in SMTP is restricted to the Supabase organization team accounts. It is **not suitable for public signup**.

Open [Supabase SMTP Settings](https://supabase.com/dashboard/project/kcerxxauczxydmexcdly/auth/smtp).

Choose a transactional email provider (Resend, Amazon SES, Mailgun, etc.) and configure a verified sender domain with SPF/DKIM records. Enter SMTP host, port, sender address, username and password in Supabase's private dashboard; do not paste them into chat or GitHub and do not expose them as public Vercel client variables.

Verify:
- email confirmation reaches a non-team test address;
- confirmation returns to the CAD to Career URL and signs in;
- wrong passwords are rejected;
- password reset email returns to `/#/reset-password`;
- reset updates credentials and old credentials stop working;
- new device gets same CAD geometry and lesson progress;
- sign-out removes account session from that device.

## 3. Reviewer activation
One confirmed reviewer was present in the December 11 audit. No additional grant is needed for that reviewer. For a future authorized change, confirm the account privately, verify the email and use the reviewed [bootstrap procedure](../scripts/bootstrap-reviewer.sql). Verify student denial and independent decisions. Never grant a role from user-editable profile metadata.

## 4. Release checks
- Student A cannot read Student B's workspace or uploads.
- Project 1 must be server-verified; Projects 2–5 need signed-in reviewer approval.
- Capstone must reach >=85/100.
- Certificate must require every quiz pass, exercise confirmation, project approval and confirmed email.
- Public credential verification reveals name, issue date, validity, program only.
- Test on Android phones, desktop browsers and offline-to-online transitions.
- Exercise the published operator contact and deletion process, and verify malware screening before wide distribution.

## 5. Release evidence and responsibilities

- **Production code:** Confirm Vercel READY on the exact commit and GitHub test results after each change.
- **Connected service checks:** Supabase project health, workspace presence and advisor warnings can be read with the existing integration; the current integration cannot set Auth SMTP credentials or edit hosted Auth URL settings.
- **Account-holder actions:** Configure provider credentials only in secure Supabase/Resend dashboards, verify DNS ownership, designate the site's legal operator/contact and approve final data-retention rules.
- **Acceptance test:** From an unassociated email address, register, click the new verification link, reach the public site, sign in, reset password, recover work on a second device, and test unauthorized student/reviewer access. Complete this after production SMTP is working.

**Do not announce unrestricted public registration or independently verified credentials as fully tested until these prerequisites are satisfied.**
