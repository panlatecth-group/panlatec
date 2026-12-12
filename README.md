# PanlaTEC V5.0 — RFQ setup

This repository contains the PanlaTEC industrial part services landing page. The RFQ form is **not yet live**: replace `PASTE_GOOGLE_APPS_SCRIPT_EXEC_URL` in `index.html` after deploying the Apps Script Web App.

1. Create a private Google Sheet, then copy the Spreadsheet ID.
2. From that sheet choose **Extensions → Apps Script**. Paste the contents of `Code.gs`.
3. Replace `PASTE_SPREADSHEET_ID` in `Code.gs` with the private Sheet ID. Keep this ID outside public website code.
4. Run `setup` to authorize Sheets access.
5. Deploy **Web app**, execute as **Me**, access **Anyone** (where permitted). Copy the final `/exec` URL.
6. Put the URL in `index.html`, commit the change and test with fictional information.
7. Confirm both the saved Sheet row and the email sent to **panlatecth@gmail.com**. A sent status does not prove inbox delivery.

**Do not submit confidential drawings:** this version has no upload. Before accepting real customers add rate limiting/CAPTCHA, privacy notice, retention policy, and clear service terms. Keep Sheets and customer data private.

The website is a commercial-services prototype. Check GitHub Pages' terms before publishing commercial lead collection; use a host that explicitly supports business sites for a production launch. GitHub Pages hosting settings and the Google account deployment must be completed by their respective account owners.
