# Verification log

Local Windows development used Node 26.1.0 and npm 11.13.0. The Docker builds use Node 24. All financial and browser data used for tests was generated for the tests. No production account or database was used.

| Check | Result |
| --- | --- |
| npm dependency install | Completed after permitting registry access. Lockfile committed |
| npm run lint | Passed, exit 0 |
| npm test | 27 passed across two files, 19 unit and 8 integration |
| npm run build | Passed. Vite emitted third-party directive and annotation warnings and a chunk-size advisory |
| npm run e2e | One workflow passed in desktop Chrome. Final run took 46.1 seconds including startup |
| node tests/extension.js | Passed against a local page fixture with pre-granted fixture host permissions |
| docker compose config --quiet | Passed |
| docker compose up --build --wait -d | All six services reached healthy status |
| node scripts/smoke.js | Passed gateway readiness, production demo, direct SPA reload and logout |

## Reproduce

Run npm ci first. Run npm run lint, npm test, npm run build and npm run e2e from the root. Chrome must be installed, or install Playwright Chromium and set PW_CHANNEL to chromium. For the extension run npx playwright install chromium --no-shell and then node tests/extension.js. The first MongoDB download can be slow. Allow local loopback connections and free ports 5300–5304, 5400–5403 and 5600–5603. The tests create temporary MongoDB processes with fresh credentials and own URLs. The standalone smoke script is different. It requires the local Compose stack and creates a two-hour demo through the public API.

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

Verify actual permission prompts and denial in regular Chrome, offline retry after a worker restart, time-based expiry, password change across devices, deletion during simultaneous recording, persistent data after full server restart, high-volume workloads, assistive technology and hosted HTTPS settings. Overflow checks and selected visual inspections do not prove every control at every zoom level. CI, Atlas, Vercel and a hosted gateway have not been exercised.
