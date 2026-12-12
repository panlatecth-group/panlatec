# PanlaTEC — Supabase RFQ migration

## What changed
- Keep the public website on GitHub Pages.
- Supabase Postgres stores RFQs privately (RLS enabled, no anon/client access).
- Public POST goes through `submit-rfq` Edge Function with Cloudflare Turnstile verification.
- Optional Resend notification to panlatecth@gmail.com (no email is promised without configuration).
- The old Google Apps Script code is legacy only. Do **not** deploy it for the new architecture.

## Setup
1. Create a Supabase project at https://supabase.com/dashboard (owner action).
2. Run `supabase/migrations/20261213_create_rfq_requests.sql` in the project's SQL Editor.
3. Create a Cloudflare Turnstile widget for `panlatecth-group.github.io`; copy the public **site key** for the website, and save its **secret key** as `TURNSTILE_SECRET` in Supabase Edge Function Secrets. Never commit the secret key.
4. Deploy `supabase/functions/submit-rfq/index.ts` as function **submit-rfq** using the Dashboard editor or CLI (`supabase functions deploy submit-rfq --no-verify-jwt`). This endpoint is public: the Turnstile verification is mandatory. An allow-listed browser Origin header is not authentication.
5. The Edge Function requires server-only Supabase credentials (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`; hosted projects commonly inject these automatically). Never expose service-role/secret keys in website HTML.
6. To enable notifications, use a verified sender domain with Resend, then set `RESEND_API_KEY` and `RESEND_FROM` as Supabase Edge Function secrets. The receiver is fixed at **panlatecth@gmail.com**. Until then emails remain `Pending` in Supabase.
7. In GitHub `index.html`, replace `PASTE_SUPABASE_FUNCTION_URL` with `https://YOUR_PROJECT_REF.supabase.co/functions/v1/submit-rfq` and `PASTE_TURNSTILE_SITE_KEY` with the public Turnstile site key. No private credentials belong here.
8. Test with fictional data, confirm HTTP 201 + RFQ ID, check the private `rfq_requests` table and notification status. Check that spam or invalid requests are rejected. Confirm the browser doesn't claim success until POST is acknowledged.

## Important limitations
- Google Sheets `RFQ` and `Dashboard` are **not** synchronised with Supabase by this version. Supabase becomes the source of truth. Build a private Supabase admin view after confirming RFQ intake.
- Existing Gmail manual-compose fallback stays active until both public configuration values are added.
- The hosted Edge Function has not been deployed or tested until a Supabase project has been connected and the secrets configured.
- `email_status = 'Sent'` means the mail service accepted a request, not inbox delivery confirmation.
- Add further monitoring/rate limits if inbound volume increases; Cloudflare Turnstile is an anti-abuse measure but not a guarantee.

Official references:
- https://supabase.com/docs/guides/functions/quickstart-dashboard
- https://supabase.com/docs/guides/functions/secrets
- https://supabase.com/docs/guides/functions/examples/send-emails
