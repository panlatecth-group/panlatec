# PanlaTEC V5.0 — Setup and launch checklist

**Current state:** The website files are on GitHub, but RFQ delivery is **NOT LIVE** until Google Apps Script is deployed and its `/exec` URL replaces the placeholder in `index.html`. Recipient: **panlatecth@gmail.com**. No actual inbound email delivery has been verified.

## A. Set up Google Sheets and Apps Script

1. Log in to the Google account that will own the RFQ system. Create a private spreadsheet named **PanlaTEC RFQ Database**.
2. Copy its Spreadsheet ID from the address bar: `https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/edit`.
3. Open **Extensions → Apps Script** within that spreadsheet.
4. Copy `Code.gs` from this repository into the Apps Script editor. Set `SHEET_ID` to the actual ID. Keep this ID out of public website files.
5. Save. Select function **setup** and Run. Grant requested Google permissions; verify that the sheet tab **RFQ** has its headings.
6. Select **Deploy → New deployment → Web app**. Choose **Execute as: Me** and a supported access level allowing public form submissions (**Anyone**, if available and acceptable). Authorize and copy the **Web app URL ending in `/exec`**.
7. In the public GitHub repository, edit `index.html` and replace **`PASTE_GOOGLE_APPS_SCRIPT_EXEC_URL`** with that exact URL. Commit the change.
8. Perform a test using only fictional data. Confirm a new row appears in the private spreadsheet and a notification arrives at **panlatecth@gmail.com**. Check Spam if needed. Check the email status column in the sheet.
9. Test invalid data, repeated submissions and mobile layout. Do not advertise working RFQ emails before a successful end-to-end test.

## B. Hosting

This repository holds the site source. It does **not** mean the site has been published.

If using GitHub Pages for a permitted demo, open the repository's **Settings → Pages → Build and deployment → Deploy from a branch → main → /(root) → Save**, then check the displayed live URL. Verify GitHub Pages' current permitted use and traffic limits; for the live commercial RFQ service choose a host that supports commercial sites.

## C. Security and scope

- **Prototype only.** No drawing file upload, no account login, no real-time admin dashboard.
- Basic hidden-field spam detection is **not** enough for an open public form; add CAPTCHA, quotas/rate limiting, monitoring, and abuse handling before broad promotion.
- The deployed Web App URL is public; it is *not* an authentication secret. Never place Google credentials, API keys, Sheet access tokens or customer data in the public repository.
- Keep the RFQ spreadsheet private, establish retention and deletion procedures, and publish appropriate privacy information before collecting real customer data.
- The mail status `Sent` means the email send method completed, **not** that the message reached the recipient's inbox.
- For complex or safety-critical manufacturing requests, require professional review of specifications.

**Next required step:** owner account authorizes Google Apps Script, shares the deployed **/exec** URL (not any password), and tests form delivery.
