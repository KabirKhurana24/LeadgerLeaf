# LedgerLeaf

## Run

Use Node.js 22.13+ or 24+. Run `npm ci`, then `npm run dev` and open http://localhost:3000. For production run `npm run build` followed by `npm start`. Vercel can use the default Next.js settings.

With the server on port 3000, run `npm test`. If system Chromium is unavailable, run `npx playwright install chromium` first.

## Demo

- Use Camera on localhost or HTTPS. Allow access, fit the full page in view, then choose Take photo and Use photo. If access is blocked, choose a photo or upload a file. In Forma, open Finance → Bill capture first.
- Upload one English invoice at a time, up to 25 MB and 10 PDF pages. PDF text is read directly. Photos and image-only pages use local English OCR. Check all fields, especially dates, tax, currency and item descriptions. US-style decimal amounts work best.
- Source files stay in memory during processing. The browser saves bill fields, timestamps, filenames and fingerprints. Reselect the file if a refresh interrupted OCR. Exact duplicates reopen the existing attempt. Export bills CSV saves draft and approved records.
- Sample buttons run fictional scenarios independently of OCR.
- The inbox starts with three fictional bills and three used credits. Select Clean invoice and open Fieldstone Paper when ready. Edit a line, adjust the total to match, select an account and tax code, and approve.
- Select Slow invoice twice. Refresh during In review. After about 16 seconds, open Atlas Design and choose a vendor. Select the sample again to reopen the same bill. Each successful invoice uses one credit.
- Select Unreadable invoice and open the failed row to upload a replacement. Use a different file to create a new attempt.
- Reset demo restores the original inbox in this browser.

## Live edits

- `app/docuread.ts` handles timings, vendors, sample data and completion.
- `app/page.tsx` contains the inbox, local persistence, upload handling and draft editor including account and tax options.
- `app/style.css` controls layout and colors.
- `test.mjs` runs the browser checks.
- `app/reader.ts`, `app/parse.ts`, `app/Camera.tsx` and `assets.mjs` control local capture. `capture-test.mjs` exercises OCR and simulated camera controls.
