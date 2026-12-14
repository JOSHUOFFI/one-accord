# Supabase setup and deployment checklist

This repository now includes a Supabase browser client, SQL schema/RLS migration, admin routes, and Edge Functions. **It is not connected to a live Supabase project yet:** no project URL, anon key, project access, or email/storage provider credentials were present in this workspace. Do not describe the backend as live until the steps below are completed and tested against the intended project.

## 1. Configure the browser client

In `config/site.js`, fill `supabaseUrl` with the project's HTTPS URL and `supabaseAnonKey` with its publishable/anon key. These two values are public by design. Never add `service_role`, database passwords, Resend credentials, or any privileged secret to this file. Keep authentication email allowlists and redirect URLs configured in Supabase Auth.

## 2. Apply the migration

Using Supabase CLI from this folder:

```powershell
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

Or review and run `supabase/migrations/202612160001_oneaccord_core.sql` in the Supabase SQL editor. Verify every statement succeeds. The migration enables RLS, installs the admin authorization function, adds explicit table grants, and creates `app-releases` (private APKs), `public-media` (published images), and `feedback-private` (private attachments) buckets and policies.

The `app-releases` bucket is private. Public APK downloads use a short lived signed URL from the `download-apk` Edge Function, which checks the current published latest release each time. Unpublishing blocks new links; links already issued remain usable for up to one minute. Review your Supabase storage plan and per-file upload limits before enabling large APK uploads. The admin interface caps APK files at 2 GB and does not implement resumable uploads; lower this limit to the project's actual quota before launch if needed.

## 3. Invite the owner — no password is stored here

1. In Supabase Auth, invite `chi2003david@gmail.com` through the dashboard. Do not enable public self-registration for admin access.
2. Configure the project email sender and redirect allowlist to include `/admin/reset-password.html` on the production domain.
3. The owner accepts the invitation and verifies the email.
4. Run `supabase/provision-owner.sql` in the SQL editor. Confirm the final SELECT shows one active owner row.
5. Open `/admin/login.html` and sign in. Password recovery is sent through Supabase Auth. Additional staff must be invited and mapped into `admin_profiles` only by a trusted operator; never expose mapping writes to browser clients.

The browser checks the configured owner email for the initial login experience, then verifies authorization with the database `is_admin()` function. The dashboard repeats this check on every protected load. RLS remains the actual data access control.

## 4. Deploy Edge Functions and secrets

Set secrets through the Supabase CLI or dashboard, never source files:

```powershell
supabase secrets set RESEND_API_KEY=... SUPPORT_FROM_EMAIL=... SUPPORT_TO_EMAIL=... DB_WEBHOOK_SECRET=...
```

The platform-provided `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are consumed server-side by Edge Functions; do not copy the service role key anywhere into this site. Deploy:

```powershell
supabase functions deploy download-apk --no-verify-jwt
supabase functions deploy send-enquiry-reply
supabase functions deploy notify-submission --no-verify-jwt
```

Keep `supabase/config.toml` aligned with the project's function JWT setting. `download-apk` is intentionally public and only issues a 60-second URL for the current published Android release. `send-enquiry-reply` verifies the caller's Supabase session and active admin mapping. Resend credentials stay in Edge Function secrets.

For new enquiry/feedback email alerts, configure Supabase Database Webhooks for INSERT on `public.contact_enquiries` and `public.feedback_submissions`, targeting `notify-submission`. Add `x-webhook-secret` with the exact `DB_WEBHOOK_SECRET` value in the webhook's secure headers. Confirm webhook retries and delivery logs in Supabase. Admin replies are saved even if email delivery is unconfigured or fails; the dashboard shows the delivery state.

## 5. Configure the site

- Host the full directory over HTTPS with ES modules enabled and a production CSP that permits the Supabase endpoint, `esm.sh`, Tailwind CDN, and the chosen font source. Remove external CDNs or self-host them if the CSP requires.
- Add the production domain to Supabase Auth Site URL and allowed redirect URLs.
- Replace `https://oneaccord.ng` canonical hosts if needed.
- Keep app store URLs and social links in `config/site.js` only after official URLs exist.
- Verify published Android/iOS metadata in Download page. Android APK files are served through the private-bucket function; iOS should use an official App Store/TestFlight HTTPS URL.
- Provide real Android and iOS app-link association files only after the mobile app identifiers and signing details are known.
- Consent, privacy notice, and lawful basis for analytics/advertising must be approved before enabling campaigns or tracking. Ad placements are rendered only from active database rows and labeled “Advertisement”.

## 6. Security and launch verification

RLS policies make anonymous inserts available only for validated new contact/feedback/review submissions and public reads of currently approved/published content. Anonymous clients cannot read private submissions or admin logs, manage content, read private feedback attachments, or change admin mappings. Service role is limited to server-side functions. Feedback files are private and signed links are generated only after an admin session reads the row.

Before launch, use a separate anonymous client and separate non-admin test account to verify: private table reads fail; admin writes fail; public inserts succeed only with allowed values; drafts, future announcements and expired ads are hidden; only approved featured testimonials appear; an unpublished APK returns 404; non-admin dashboard access is denied; and email failure is visible. Review Supabase Auth audit logs, RLS policies, storage policies, function logs and webhook retries. No live RLS, auth, upload, email, or mobile behavior test has been performed in this workspace.

Public form submissions use the Supabase anon key and RLS constraints, plus browser validation and a honeypot inherited from the current form markup. Add a server-side anti-abuse layer such as CAPTCHA verification and rate limiting before a public launch; browser-only honeypots are not a robust spam defense.

## Current implementation limits

- No live project or credentials were available, so migrations/functions were not deployed and no real sign-in or form delivery was verified.
- APK uploads use standard SDK upload with a 2 GB UI cap, not resumable uploads; verify actual bucket quotas.
- The notification webhook and Resend sending domain need manual setup and email verification.
- No CAPTCHA/rate-limit provider has been configured.
- Draft privacy policy, terms and community guidelines still require legal and product review. Update them for the real data flows and retention period.
- Tailwind is loaded from its CDN, as in the existing public site. Production CSP and performance review should confirm that choice.
