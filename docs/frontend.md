# Frontend release notes

The active copy is on D at D:\jobhunter-ai. The Next.js app listens only on 127.0.0.1 port 3101. Refresh an old tab once after switching between development and production. Run only one web server on that port.

## Using the workspace

Start on Dashboard and choose Add Source. Select a supported import method, supply public details, choose the location filter to apply after import and confirm. Greenhouse and Lever read a whole board. Manual entry adds one job. Career page requires one pasted JSON-LD JobPosting. Imports can refresh existing jobs. The API does not separately count new and refreshed records.

Use Ctrl+K or Command+K to search jobs or jump to a page. Use Tab to select a destination and Escape to close. Browse Jobs uses desktop split view and mobile detail pages. Filters and pagination stay in the URL. Dates show unknown when absent. Saved and dismissed jobs are local to the browser. Settings includes service checks and controls to erase local activity. Managed sources are grouped by type. History includes up to 100 attempts on this browser only.

## Code map

- apps/web/app contains App Router pages, metadata, icons, global tokens, shell and product styles. apps/web/public/trail.svg is original vector artwork.
- apps/web/components/shell.tsx owns navigation, appearance and keyboard commands. ui.tsx contains shared controls, storage events and dialog feedback.
- home.tsx, jobs.tsx, wizard.tsx, sources.tsx and data.tsx provide the live flows. preview.tsx defines future experiences and preferences.
- geist supplies locally bundled type. lucide-react supplies icons. playwright-core is a root development dependency for the installed Chrome browser. Package manifests and pnpm-lock.yaml record these changes.
- No changes to the database, API permissions, email policies or provider credentials.

## Verification

Run pnpm test, pnpm typecheck, pnpm lint and pnpm --filter @jh/web exec next build --webpack. With the stack running on 3101 and Chrome installed, run node tests/browser.mjs. The suite intercepts job requests within an isolated browser, including two intentional 503 responses. System health remains live. Browser screenshots from repeat runs go to .temp/visual.

18 navigation routes were checked at 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920 CSS pixels with no detected horizontal overflow. A fixture covered mobile detail navigation. Production Chrome checks included theme persistence, sidebar state, history, keyboard controls, filters, validation, empty states, unavailable service recovery and bookmarks. A separate real temporary import through the UI verified persistence, local saving and history. Its database rows were removed.

Single local Chrome observations on the production build with the empty workspace, no simulated network or CPU throttling. Desktop 1440 × 960 LCP 1192 ms, CLS 0.000007, TTFB 182.5 ms. Mobile viewport 390 × 940 LCP 356 ms, CLS 0, TTFB 6 ms. The mobile run used an already warm server. No Lighthouse, field INP, assistive technology certification or physical phone measurements.

## Before public release

Keep this version local. Add authentication and authorization before exposing profile, resume or private application records. Move device state to authenticated storage for synchronization. Add server-side detail lookup, aggregates, saved filters and structured pay, experience and employment data. The current client may scan multiple API pages for bookmarks, advanced filters or direct job links, which can hit rate limits on large datasets. Salary and experience use text matching. No AI ranking, schedule, new-job delta, recruiter verification, sending or live Telegram connection is implied by preview pages. Finish approved provider phases and security review. Test scale, privacy, data retention, accessibility and performance across devices before launch.

