# LedgerLeaf

## Run

Use Node.js 22 or newer. Run `npm ci`, then `npm run dev` and open http://localhost:3000. For production run `npm run build` followed by `npm start`. Vercel can use the default Next.js settings.

With the server on port 3000, run `npm test`. If system Chromium is unavailable, run `npx playwright install chromium` first.

## Demo

- The inbox starts with three fictional bills and three used credits. Select Clean invoice and open Fieldstone Paper when ready. Edit a line, adjust the total to match, select an account and tax code, and approve.
- Select Slow invoice twice. Refresh during In review. After about 16 seconds, open Atlas Design and choose a vendor. Select the sample again to reopen the same bill. Each successful invoice uses one credit.
- Select Unreadable invoice and open the failed row to upload a replacement. Use a different file to create a new attempt.
- Uploaded PDFs and images use fictional data. Include “slow” or “unreadable” in the filename to try those paths. Identical file contents reopen the first attempt even after renaming.
- Reset demo restores the original inbox in this browser.

## Live edits

- `app/docuread.ts` handles timings, vendors, sample data and completion.
- `app/page.tsx` contains the inbox, local persistence, upload handling and draft editor including account and tax options.
- `app/style.css` controls layout and colors.
- `test.mjs` runs the browser checks.
