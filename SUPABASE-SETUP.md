# PanlaTEC RFQ — Supabase Deployment (current)

## Confirmed completed
- Supabase organization: BTT_A; project: **PanlaTEC** (`dxxjclvhykmcoanzvgfh`), Singapore.
- Dashboard: https://supabase.com/dashboard/project/dxxjclvhykmcoanzvgfh
- Database `public.rfq_requests` created and RLS enabled. Public `anon` and `authenticated` roles are not granted access to customer records.
- Edge Function `submit-rfq` deployed. Endpoint: `https://dxxjclvhykmcoanzvgfh.supabase.co/functions/v1/submit-rfq`. JWT verification intentionally off because visitors aren't signed in; the request handler validates Turnstile before insert.
- Website's Supabase endpoint has been configured in `index.html`, but **website RFQ automation remains intentionally OFF** until the public Turnstile site key is configured.
- Existing Google Apps Script integration is retired and must not be deployed.

## Owner actions needed to go live
1. Log in to Cloudflare (https://dash.cloudflare.com/). Under **Turnstile**, create a widget, add host `panlatecth-group.github.io`. Copy the **site key** (public) and **secret key** (private). This website is served at `https://panlatecth-group.github.io/panlatec/` (host is just `panlatecth-group.github.io`).
2. In Supabase **Edge Functions > Secrets**, https://supabase.com/dashboard/project/dxxjclvhykmcoanzvgfh/functions/secrets, create `TURNSTILE_SECRET` = your Turnstile **secret key**. The secret must be configured **inside Supabase only**, not GitHub or chat.
3. Provide only the public **site key**, so the `TURNSTILE_SITE_KEY` placeholder can be replaced in GitHub `index.html`.
4. For email notifications to `panlatecth@gmail.com`: configure a verified sender domain and sender email in Resend (https://resend.com/). In Supabase Edge Function Secrets, configure `RESEND_API_KEY` and `RESEND_FROM` (e.g., `RFQ <quotes@your-verified-domain>`). Do not share API keys in chat or GitHub. Without this email integration, RFQ records may be saved but email notification remains `Pending`.
5. Test only with dummy data: confirm Turnstile completes, HTTP 201 / RFQ ID appears, record is saved in Supabase Table Editor, email status is correct, duplicates and invalid requests are rejected. The backend logs should not expose customer data.

## Source files
- `supabase/migrations/20261213_create_rfq_requests.sql`
- `supabase/functions/submit-rfq/index.ts`
- `supabase/config.toml`
- `index.html`

## Security and scope
- `TURNSTILE_SECRET`, `RESEND_API_KEY` and any Supabase secret/service-role key are server-side only. Never insert them into public HTML or commits.
- The public API is intentionally open to unauthenticated website visitors, with input validation, an Origin check, and mandatory Turnstile server verification. Origin checks by themselves are not strong authentication. Consider monitoring and additional rate limits if abuse increases.
- Supabase is now the source of truth. Legacy Google Sheets tabs are **not synced** with Supabase.
- Notification `Sent` denotes service acceptance, not guaranteed inbox delivery.
