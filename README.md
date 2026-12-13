# PanlaTEC — Website & RFQ

**Current architecture: Supabase.** The PanlaTEC Supabase project and private RFQ table are created, and the `submit-rfq` Edge Function is deployed (v2). GitHub Pages serves the website. **Automatic RFQ intake is not yet live** until the owner adds the Cloudflare Turnstile secret in Supabase and supplies its public site key for the HTML form. Resend email notifications additionally require verified sender domain + credentials. The form intentionally continues to open Gmail Compose for manual sending until these settings are complete. Follow [live deployment steps](SUPABASE-SETUP.md). Never publish server-only credentials.


**Legacy below:** The prior Google Apps Script documentation is retained for reference only. Do **not** deploy Google Apps Script for the new Supabase-based workflow.

---

## Legacy Google Apps Script notes (inactive)


**คู่มือภาษาไทย:** [เปิดระบบ RFQ อัตโนมัติทีละขั้นตอน](SETUP-TH.md)

**Current state:** The website files are on GitHub, but automatic RFQ delivery is **NOT LIVE** until Google Apps Script is deployed and its `/exec` URL replaces the placeholder in `index.html`. In the meantime, the form provides a **manual Gmail fallback**: it opens Gmail Compose in the browser with details prefilled. The visitor must be signed in to a Gmail account and **press Send**. No RFQ row is saved by this fallback, and opening Gmail alone does not send or submit a request. Recipient: **panlatecth@gmail.com**. No actual inbound email delivery has been verified.

## A. Set up Google Sheets and Apps Script

1. Open the existing private **PanlaTEC RFQ Database** spreadsheet in the connected Google account: https://docs.google.com/spreadsheets/d/1NWzrwTRZPBaNMqZ7UG-fHoFw27MdWK6i1plxo0SATpY/edit . The **RFQ** worksheet and its header row have already been created.
2. Select **Extensions → Apps Script** inside this spreadsheet (the Apps Script must be **bound** to this sheet).
3. Copy `Code.gs` from this repository into the Apps Script editor. The script uses `SpreadsheetApp.getActiveSpreadsheet()`; no Spreadsheet ID is required.
4. Save. Select function **setup** and Run. Grant requested Google permissions; verify that the sheet tab **RFQ** has its headings. Next run **checkConfiguration** (does not send email or create a row). Confirm its execution log reports the RFQ tab, recipient and remaining email quota. Then run **testRfQ** once to create one labelled test record and send one test email to the owner. This test is not automatic; the owner must run it manually and authorize Google permissions.
5. Select **Deploy → New deployment → Web app**. Choose **Execute as: Me** and a supported access level allowing public form submissions (**Anyone**, if available and acceptable). Authorize and copy the **Web app URL ending in `/exec`**.
6. In the public GitHub repository, edit `index.html` and replace **`PASTE_GOOGLE_APPS_SCRIPT_EXEC_URL`** with that exact URL. Commit the change.
7. Perform a test using only fictional data. Confirm a new row appears in the private spreadsheet and a notification arrives at **panlatecth@gmail.com**. Check Spam if needed. Check the email status column in the sheet.
8. Test invalid data, repeated submissions and mobile layout. Do not advertise working RFQ emails before a successful end-to-end test.

## B. Hosting

This repository holds the site source. It does **not** mean the site has been published. The expected GitHub Pages URL could not be verified as live.

If using GitHub Pages for a permitted demo, open the repository's **Settings → Pages → Build and deployment → Deploy from a branch → main → /(root) → Save**, then check the displayed live URL. Verify GitHub Pages' current permitted use and traffic limits; for the live commercial RFQ service choose a host that supports commercial sites.

## C. Security and scope

- **Prototype only.** No drawing file upload, no account login, no real-time admin dashboard.
- Basic hidden-field spam detection is **not** enough for an open public form; add CAPTCHA, quotas/rate limiting, monitoring, and abuse handling before broad promotion.
- The deployed Web App URL is public; it is *not* an authentication secret. Never place Google credentials, API keys, Sheet access tokens or customer data in the public repository.
- Keep the RFQ spreadsheet private, establish retention and deletion procedures, and publish appropriate privacy information before collecting real customer data.
- The mail status `Sent` means the email send method completed, **not** that the message reached the recipient's inbox.
- For complex or safety-critical manufacturing requests, require professional review of specifications.

**Next required step:** owner account opens the RFQ spreadsheet, installs the bound Apps Script code and authorizes setup + checkConfiguration; then deploys a Web App and shares the **/exec** URL (not any password) for connecting the site. Test using dummy data only; verify the RFQ row and inbox. Until then, the public form button is manual Gmail compose only. Until then, the public form button uses a manual Gmail compose workaround only.

## RFQ input validation (updated)

The Apps Script checks required company/contact/email/service/details fields, validates optional quantity and date formats, and applies a 60-second per-email cooldown to reduce accidental duplicate requests. This does **not** replace CAPTCHA, abuse monitoring, or server-side rate limits for a public launch.

When pasting the latest Code.gs into the bound Apps Script project, replace the entire previous script, save, then run `setup`, `checkConfiguration`, and optionally the manual `testRfQ` once. Update the Web App deployment to a new version if one has already been deployed.

## Quotation follow-up columns in the private RFQ Google Sheet

The **RFQ** tab now has 16 columns. Columns A–L are collected or populated by the RFQ script. Columns M–P are for manual quote tracking:

- **M — Quotation Status:** New / Reviewing / Quoted / Won / Lost / Closed (dropdown). New requests are marked `New` by the latest `Code.gs`.
- **N — Quoted Amount (THB):** amount quoted, entered by PanlaTEC staff.
- **O — Follow-up Date:** date to follow up.
- **P — Internal Notes:** private follow-up notes.

The updated script must be pasted into Google Apps Script and deployed; updating the public GitHub file alone does not change the installed script.

## RFQ Dashboard in the private spreadsheet

A native `Dashboard` sheet now calculates counts and totals from the private `RFQ` tab: all requests, New, Reviewing, Quoted, Won, Lost, Closed, total quoted THB, won quoted THB, follow-ups due/overdue, failed email notifications and won-to-decided conversion rate. It is formula-driven and will update as records arrive or the owner changes quotation statuses in columns M–O. It starts with zeros and no fictional customer records. The Dashboard is **not public** and contains no customer records itself.
