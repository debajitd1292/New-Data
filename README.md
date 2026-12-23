# Employee Intelligence Dashboard — Cloudflare Edition

This is a separate application from the PPU Operations Dashboard.

## Architecture

- **Cloudflare Pages:** serves the PWA frontend.
- **Cloudflare Pages Function:** `GET /api/database` reads the workbook from R2.
- **Cloudflare R2:** stores the private Excel workbook.
- **Cloudflare Access:** protects the Pages hostname and therefore the application/API.
- **SheetJS:** parses the downloaded workbook in the browser.

The browser does not upload Excel files and does not persist employee records in localStorage. The only local preference saved is the light/dark theme.

## Required R2 object

Create a private R2 bucket, for example `employee-database-storage`, and upload the Excel workbook with this exact object key:

`employee_master.xlsx`

The Function reads the first worksheet in the workbook. The existing column names and employee data structure used by the original application should be retained.

## Deploy to Cloudflare Pages

1. Push the contents of this project to a separate GitHub repository (or replace the files in the existing Employee Database repository).
2. In Cloudflare Dashboard, open **Workers & Pages → Create → Pages → Connect to Git** and select the repository.
3. Use the repository root as the project root. No build command is required. Set the output directory to `.` (the repository root).
4. After deployment, open the Pages project **Settings → Functions → R2 bucket bindings**.
5. Add an R2 binding:
   - Variable name: `EMPLOYEE_DB`
   - R2 bucket: `employee-database-storage` (or the bucket name you created)
6. Redeploy the Pages project after adding the binding if required.

The Pages Function is at `functions/api/database.js` and is exposed as `/api/database`.

## Configure Cloudflare Access

1. In Cloudflare Zero Trust, open **Access → Applications → Add an application → Self-hosted**.
2. Add the hostname used for this application. A dedicated custom domain/subdomain is recommended, e.g. `employees.your-domain.example`.
3. Create an **Allow** policy for your own login email address (or the identity provider you use).
4. Set the policy to require authentication. Do not create an `Everyone` allow policy.
5. Test in a private/incognito browser: unauthenticated access should redirect to Cloudflare Access login; after login, the app and `/api/database` should be accessible.

If using the default `*.pages.dev` hostname, check the current Cloudflare Access hostname/application support in your account. A dedicated custom hostname is the recommended production setup.

## Updating the Excel workbook

When the employee data changes:
1. Open the R2 bucket.
2. Upload the replacement workbook using the exact object key `employee_master.xlsx` (overwrite the existing object).
3. Open the application and press the refresh icon. The browser fetches the current R2 object with `no-store` cache controls.

Keep a separate offline backup before overwriting the R2 object. The app does not expose an upload or delete control.

## Security and data handling

- Keep the R2 bucket private; do not enable public bucket access or public object URLs.
- Keep the Pages application protected by Cloudflare Access.
- Do not expose R2 credentials or API tokens in frontend code.
- The Pages Function returns the workbook only to requests that reach the protected Pages hostname. Cloudflare Access should be configured to cover the entire application hostname, including `/api/*`.
- Employee data is parsed in memory in the browser. This PWA intentionally does not cache API responses or save employee records to localStorage.
- Theme preference is stored locally and contains no employee information.

## Notes

- The application reads the first worksheet in the workbook.
- Existing employee column headings and promotion/seniority data should remain unchanged.
- `xlsx.full.min.js` is still loaded from jsDelivr as in the original application.
- The current promotion eligibility calculation is retained from the supplied source. Review the HR policy and source workbook dates before relying on it for formal decisions.
