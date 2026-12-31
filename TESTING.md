# Verification log

Local Windows development used Node 26.1.0 and npm 11.13.0. The Docker builds use Node 24. All financial and browser data used for tests was generated for the tests. Automated suites use temporary databases. Local production-build checks use expiring demo records in the Compose volume.

| Check | Result |
| --- | --- |
| npm dependency install | Completed after permitting registry access. Lockfile committed |
| npm run lint | Passed, exit 0 |
| npm test | 54 passed across four files (engine, security, resilience, api) |
| npm run build | Passed. Vite emitted third-party directive and annotation warnings and a chunk-size advisory |
| npm run e2e | Nine Chrome cases passed across the audit and focused reruns. See the execution breakdown below. |
| node tests/extension.js | Passed with pre-granted fixture hosts, simulated permission error, offline retry and refresh deduplication |
| docker compose config --quiet | Passed |
| docker compose up --build --wait -d | Five Docker health checks passed and nginx served the browser smoke test |
| node scripts/smoke.js | Passed gateway readiness, production demo, direct SPA reload and logout |

## Reproduce

Run npm ci first. Run npm run lint, npm test, npm run build and npm run e2e from the root. Chrome must be installed, or install Playwright Chromium and set PW_CHANNEL to chromium. For the extension run npx playwright install chromium --no-shell and then node tests/extension.js. The first MongoDB download can be slow. Allow local loopback connections and free ports 5300–5304, 5400–5403, 5600–5603 and 5700–5703. The tests create temporary MongoDB processes with fresh credentials and own URLs. The standalone smoke script is different. It requires the local Compose stack and creates a two-hour demo through the public API.

* Unit tests cover three normalization periods, rounding, usage boundaries, future and missing usage, new plans, month ends, leap years, combined benefits, trials, cancelled records, budgets, cost per use and unique selection.
* Supertest runs one ordered account lifecycle across all four processes. It expects invalid origin rejection, denied anonymous reads, duplicate registration rejection, logout, invalid and valid login, validation, persistence across requests, ownership isolation, retry safety, calculated cost, extension revocation and deletion.
* Playwright checks the landing preview, demo navigation, simulator selection, calendar, registration, login, create, edit, use, delete and mobile logout. Document scroll width is checked at 360, 390, 768, 1024, 1440 and 1920 pixels on landing, overview, subscriptions, leaks, simulator, calendar, usage and settings. The test records console warnings and fails on uncaught page exceptions. Actual captures are in [screenshots](docs/screenshots). The reduced-motion development notice is expected.
* Chromium loaded a temporary copy of the unpacked extension. The harness substitutes an isolated local API port and pre-grants the fixture origins. Playwright intercepts the HTTPS fixture request locally. The popup must link, a foreground visit must arrive, reload must leave the count at one, pause must change state and revocation must disconnect.

## Debugging

1. Sandbox DNS and local socket restrictions prevented initial setup. Approved local execution allowed npm, MongoDB and loopback tests.
2. The simulator test assumed the first record was recommended. Demo seeding is concurrent. The corrected test checks that at least one box is selected and spending falls.
3. Exact label lookup timed out with the datalist nested in the service label. Moved the datalist outside and used the accessible combobox role.
4. Headless Chrome did not grant the optional site prompt. A checked box alone was misleading. The extension handles permission failures and the test verifies stored opt-in. The pre-granted fixture isolates worker behavior from Chrome's permission UI.
5. Review tightened Vite file access, moved the usage index before model compilation and rejected future event timestamps.

## Outstanding checks

Verify actual permission prompts and denial in regular Chrome, natural TTL cleanup, password change across physical devices, deletion during simultaneous recording, persistent data after full server restart, high-volume workloads, assistive technology and hosted HTTPS settings. Overflow checks and selected visual inspections do not prove every control at every zoom level. CI, Atlas, Vercel and a hosted gateway have not been exercised.

## Earlier end-to-end audit · 30 December 2026

**51 distinct cases passed, zero unresolved failures.** There were 55 case executions including four failed attempts followed by four successful retries. Counts exclude lint, builds, individual assertions, viewport repetitions and historical runs. The final result combines the initial run and focused reruns.

| Group | Distinct cases | Result |
| --- | ---: | --- |
| Vitest financial and calendar rules | 24 | All passed |
| Supertest, gateway, real services and temporary MongoDB | 15 | All passed |
| Chrome via Playwright | 9 | Initial eight ran with five passes and three failures. Those three passed on rerun. A new tablet test failed on an ambiguous locator and passed when scoped to the correct field. |
| Unpacked Chromium extension | 1 | Passed with a disposable manifest and controlled faults |
| Local Docker production checks | 2 | Browser smoke and a separate API scenario passed |

### Faults found and corrected

1. The API search filter turned punctuation into regex wildcards. A literal plus now matches A+B and excludes AxB. Confirmed through the packaged gateway too.
2. Past trial dates appeared among upcoming renewals. Only current and future trials appear there. Expired trials remain visible for review on the calendar. Checked yesterday and today.
3. A Chrome host permission exception wrote to the stored error string instead of the popup element. The fixture now checks the message and unchecked state on a simulated exception.
4. A failed login carried its message into registration. The route change now clears the error. The landing and auth case reproduced the failure and passed after correction.
5. Losing the response after recording initial usage caused a second plan on retry. The open editor now reuses the saved plan and event UUID. Playwright let the first request complete, replaced the response with a 503 and retried. One quarterly ₹333.33 plan remained with one use at ₹111.11. This protection covers retry in the same open editor after plan creation succeeds. It does not provide general idempotency for a lost plan creation response.

Two other failed attempts were automation errors. The dismissal assertion counted buttons before the page mounted. The tablet test selected both budget and plan amount inputs. Both tests now wait for or identify the intended control. The budget query also uses Mongoose's current returnDocument option. The production API check verified the returned amount and updated dashboard.

### Scope and evidence

- Browser checks exercised navigation, anchors, FAQ, calculator, authentication validation and visibility, private routes, demo reset, menus, search, sorting, filtering, pagination, native validation, modal close and Escape, edits, cancel and reactivate, usage history, leaks, pair dismissal, simulator changes, projection controls, chart tooltips, scoring explanation, renewals, settings, extension key generation and revocation, loading, 503 recovery and loss of session. The new browser cases monitor page exceptions and console errors, excluding resource failure messages during deliberate API errors. The existing workflow logs warnings and checks uncaught exceptions. No unexpected console failure was observed.
- Width assertions covered 360, 390, 768, 1024, 1440 and 1920 pixels. Desktop and mobile captures were visually reviewed. The additional 360px and 768px workflows used the actual form and drawer.
- API checks included anonymous and cross-account access, direct private service rejection, cookie flags, missing write header, expired signed JWT, password rotation, extension token revocation, demo restrictions, invalid inputs, repeated event IDs, direct database reads and deletion. The extension fixture forced the first transport attempt to fail, then verified that the original UUID reached the server once. The native Chrome permission dialog remains a manual check.
- Verified npm run setup, lint, tests, e2e, Compose configuration and production build via Docker's npm ci and npm run build. Only web, subscriptions and analytics needed rebuilding. Five services reported healthy through Docker health checks. The web container has no separate Docker health probe and was verified via the browser. The additional production API check created an isolated demo, set a 12,345-paise budget, added an expired QA+Trial, searched for a literal plus and checked dashboard budget and upcoming dates before logging out. The README's install and native dev commands were checked against the launcher and earlier setup. A separate native stack was not started on occupied Compose ports.
- This audit covers the listed paths. It does not certify every possible interaction sequence, native permission UX, all browser engines, full browser restarts, TTL timing, database recovery after an outage, load capacity, assistive technology or hosted services. No public deployment or third-party assessment was performed.

## Focused follow-up QA

Nine distinct cases passed across focused runs. Three keyboard cases initially failed. All three passed after the fixes. This follow-up includes the extended worker test previously counted in the earlier audit, so the totals should not be added. No unrelated suites were repeated.

| Area | Result and limits |
| --- | --- |
| Worker recovery · 1 case | The disposable extension used an intercepted HTTPS fixture and pre-granted fixture origins. With usage transport forced offline, one queued entry and zero persisted visits were observed. Chromium stopped the worker in its isolated profile. The periodic alarm started a new worker with a different boot ID. The original event UUID reached the service once, the queue emptied, and refreshing did not double-count it. This covers worker termination with the browser open. |
| Concurrent retries · 1 case | Twelve simultaneous POSTs sharing a UUID returned one recorded event and eleven duplicates. History contained exactly one event. |
| Lightweight API load · 1 case | Eight clients made 96 authenticated requests in 1.02 s. All 96 succeeded at 94.1 requests/s. Median 68 ms, p95 236 ms, maximum 250 ms. Each client repeated four operations three times. These were a unique usage write, list, dashboard and simulation. The 24 new events plus one previous event yielded 25 recorded uses. |
| Service recovery · 1 case | Stopped only the temporary subscription process. Readiness, dashboard and event write returned 503. Auth remained available. After explicit process restart, readiness recovered in 3,096 ms. The original session read all 25 events, the failed write had added none, and another write succeeded. No automatic process supervisor or MongoDB outage was tested. |
| Automated accessibility · 1 case | axe-core reported no violations for the configured WCAG A/AA tags in 13 initial views and two additional popup states. The changed drawer and dialog were rescanned. The 15 distinct views were landing, login, register, overview, plan editor, subscriptions, usage, simulator, leaks, calendar, extension settings, account settings, drawer, profile popup and notifications. |
| Keyboard and contrast · 4 cases | Verified both ends of dialog tab order, close and Escape, drawer entry and focus containment, route selection, popup focus and Escape, chart period by keyboard, visible focus ring, sidebar collapse, viewport transition and hover contrast. Targeted ESLint passed. |

The load check used a single temporary user, one plan, loopback networking, local Node processes and temporary MongoDB. Timings include client and gateway processing. The sample is too small to estimate production capacity. The worker test used a controlled transport failure. Real connection loss, native permission prompts and a full Chrome restart remain separate checks.

### Fixes verified

- The subscription dialog now wraps Tab and Shift+Tab and calls native close on teardown to restore focus.
- Mobile navigation now enters the active route, keeps background controls inert while open and returns focus to Menu. Crossing the desktop breakpoint resets the drawer. Escape leaves a collapsed desktop sidebar unchanged.
- Profile and renewal popups focus their first link and return focus to the corresponding trigger. Navigation buttons expose their expanded state.
- Small hovered links and buttons previously used #059669 on #ecfdf5, about 3.58:1. The revised #047857 foreground gives about 5.21:1. The tested primary button is about 4.53:1. A visible blue focus ring with a light separator was added. These checks do not establish WCAG conformance or screen-reader usability.

### Rerun individual checks

From the repository root after npm ci, run only the applicable command.

~~~sh
node tests/extension.js
npm test -- tests/resilience.test.js --reporter=verbose
npm run e2e -- accessibility.spec.js
~~~

The extension needs Playwright Chromium. Use npx playwright install chromium --no-shell if missing. The web checks default to installed Chrome. The test harness uses disposable local profiles and databases. Keep production secrets out of test output.

### Native Chrome permission verification

1. Run the local app at http://localhost:5173. In a fresh regular Chrome profile, open chrome://extensions, enable Developer mode, select Load unpacked and choose the repository's apps/chrome-extension folder. Use the original manifest. Pin LeakLens. Leave incognito access off.
2. Create a local personal test account. Add two active monthly plans using the Netflix and Canva suggestions, with start dates today and no initial usage. Check the saved domains are netflix.com and canva.com. Record each baseline Browser count under Usage Analytics.
3. Open Browser Extension in the app and select Generate linking key. Copy the private field into the extension popup and select Link. Clear the clipboard and close the key screen. Never include the key or a session cookie in evidence.
4. Check Netflix. Decline the native Chrome site-access prompt. Reopen the popup. Expect Netflix to be unchecked. Inspect the extension's Details page under Site access and confirm that Netflix has no grant. Keep https://www.netflix.com/ active for 90 seconds, reload Usage Analytics and verify no increment. No provider login is needed.
5. Check Netflix again. Approve only the requested Netflix origins. If no prompt appears, inspect existing grants and repeat in a fresh test profile. Verify the selection persists. Keep the matching HTTPS page foregrounded in a focused window for 90 seconds. Open the popup to check Last sync, refresh Usage Analytics and expect one additional browser event. A redirect to a different hostname does not qualify.
6. Refresh the site and repeat within 30 minutes. Expect no second event. Visit unselected Canva for 90 seconds. Expect no Canva event. Grant Canva, pause tracking, visit Canva again for 90 seconds and check it still has no event. Resume and repeat to verify one Canva event.
7. Uncheck Netflix and verify Chrome removes its optional site access. Select Revoke and disconnect and confirm the popup returns to Link. Record Chrome version, timestamp, grant decisions and before/after counts. Store only redacted evidence. Report discrepancies instead of checking off the step.

See the Code0 checklist in READINESS.md for separate assessment evidence.
