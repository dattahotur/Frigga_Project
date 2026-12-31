# AI assistance and evidence

## Verified session

This implementation was generated with OpenAI Codex desktop. No Code0 session, transcript or independent human verification was available. These activities cannot be counted as Code0 use.

The supplied project brief included the instruction “Build the actual working application in the workspace.” The following work came from that single brief. These are summaries of implementation activity, not five separate conversations.

| Phase | Codex assistance and decisions | Verification |
| --- | --- | --- |
| 1 | Created LeakLens, workspaces, setup script and catalog. Chose separate logical databases for ownership | Local Git initialization and package installation |
| 2 | Added HTTP utilities, gateway and auth. Used session version checks to support logout | Syntax checks, then API suite |
| 3 | Created models, usage aggregation and isolated sample records. Separate event IDs support retries | Scoped reads and updates verified using two test users |
| 4 | Built pure analysis, benefit sets and projections. Anchored month-end recurrence to avoid drift | 19 unit cases passed |
| 5 | Implemented landing preview, protected routes, forms, charts and simulator | Vite production build passed |
| 6 | Built the Chrome worker and popup with optional permissions | Syntax and API checks. Real prompt remains pending |
| 7 | Removed test ordering assumptions and moved suggestions out of the label after browser failures | 27 Vitest cases, browser workflow and pre-granted extension fixture passed |
| 8 | Configured Docker, nginx, private container connections, CI and API documentation | Compose healthy and production smoke passed |
| 9 | Reviewed scope, recorded limitations and prepared interview practice | Local results in TESTING.md. Human review pending |

## Code0 setup and authorization

**Setup record.** CodeZero AI IDE 2.3.9 was installed in VS Code 1.150.0 on Windows. After the restart VS Code showed 1.151.1. Frigga sign-in succeeded and CodeZero displayed Codex as the selected provider. The CLI reported a ChatGPT login.

The first setup check found the Default profile in Restricted Mode. VS Code explicitly disabled CodeZero for the untrusted workspace. Its manifest declares 22 commands and startup activation, but the extension host had no CodeZero activation entry. Local screenshot `.code0-evidence/01-restricted-mode.jpg` records that blocker only. The initial revision was `032ac43` with pre-existing changes.

After the developer trusted LeakLens, the VS Code extension host logged activation of `frigga.code0` via `onStartupFinished`. The CodeZero sidebar and sign-in page opened. Local screenshot `.code0-evidence/02-codezero-active.jpg` records activation. The Frigga sign-in action reached VS Code's external website prompt. These setup steps do not count as development reviews.

Local settings disable diary sweeps, hide paid OpenRouter models and set the helper budget to its minimum of 100,000 tokens. This is a ceiling for helper work, not a billing guarantee or a delegation switch. Git ignores the machine-specific settings and raw evidence.

The developer approved sharing only the LeakLens index. Restarting VS Code restored Git detection after an inherited Git configuration error. CodeZero then rejected indexing because the checkout has no remote, confirmed with `git remote`. The developer chose to continue locally. No remote was added or push performed.

The desktop-bundled Codex CLI 0.180.0-alpha.5.1 and standalone CLI 0.180.0 both reported a ChatGPT login. CodeZero logged use of the configured provider path. Both attempts failed before a model response because Windows sandbox provisioning was unavailable. The standalone executable was installed outside the repository and selected in local settings. Sandbox protections stayed enabled. The developer authorized a free OpenRouter fallback.

### Submitted review request

The following single prompt was submitted through CodeZero with Codex selected. The startup failures count as zero completed reviews. Local screenshots 03–10 under `.code0-evidence/` document the connection, indexing outcome, submitted prompt and errors.

> Review the local LeakLens working tree only. Work alone, no delegation, no edits, tests or network actions. Skip secrets, .env, .data, generated files and dependencies. Give five numbered findings under 55 words each, with file:line evidence and a focused check. 1. Trace Docker Compose gateway routing to subscription storage and service readiness. 2. Check REST authentication and per-user isolation of POST usage. 3. Review React App.jsx header popup keyboard focus and accessibility. 4. Check engine.js annual INR 1200 plus monthly INR 199 normalization and Chrome worker retry deduplication. 5. Inspect tests/api.test.js for one missing usage validation or idempotency regression and specify the assertion. State limitations. No plan or changes.

### Independent automated checks

These checks were run by Codex separately from CodeZero. Developer sign-off remains pending.

- `docker compose config --quiet` passed. `docker compose ps` showed six running containers. This did not simulate a cold start.
- Direct Node assertions on `normalize` passed. INR 1,200 yearly plus INR 199 monthly yielded 29,900 paise monthly and 358,800 annually.
- A one-off Supertest check used `tests/stack.js` on port 5710 with temporary MongoDB. Anonymous, different-owner and malformed UUID requests returned 401, 404 and 400 respectively with zero writes. Two concurrent submissions of one UUID returned one true and one false recorded flag, with one event and one analytics use.

1. From the LeakLens root run `code .`. Check `code --list-extensions --show-versions | Select-String '^frigga\.code0@'`. If absent, run `code --install-extension frigga.code0`. If Restricted Mode is active, review the checkout before trusting only the LeakLens folder in **Manage Workspace Trust**. Use Ctrl+Shift+P → **Developer: Reload Window** if the commands are missing.
2. Open CodeZero in the Activity Bar or use Ctrl+Shift+P → **CodeZero: Sign In**. Authenticate in the browser, complete email verification if prompted, choose the intended Frigga organization and allow the browser to return to VS Code. Keep login codes, tokens and keys private.
3. Check **Code Zero: Show Indexing Status**. Adding a checkout shares its graph with the organization. Review the committed snapshot, history and pending changes first. Git ignores local .env, .data, dependencies and builds. The CodeZero repoScanExclude setting affects checkout discovery only. Tracked documentation screenshots remain in Git. Confirm indexing scope and obtain explicit approval for the named organization before using **Code Zero: Add a Repository to Your Team's Graph**. Select only LeakLens. Never use the window-wide share command.
4. Use **CodeZero: Open Chat**. In the chat header select an authorized provider. The [publisher's setup and provider guide](https://marketplace.visualstudio.com/items?itemName=frigga.code0) lists OpenRouter, Claude Code, OpenAI Codex, GitHub Copilot CLI and Cursor. CLI providers use their existing credentials and billing. Confirm permission to share project context with the provider before sending anything.
   - For free models, run **CodeZero: Connect OpenRouter**, authorize the free account in the browser, check **CodeZero: OpenRouter Status** and select **Auto (free)**. Stop if asked to pay or if the free quota is exhausted. Workspace settings hide paid OpenRouter models and disable automatic diary follow-ups. They do not prevent CLI charges.
   - For Codex, only with authorized usage, run `codex --version` and `codex login status` in the VS Code terminal. If signed out run `codex login` and complete the browser flow. Select Codex in the CodeZero header. If missing, use **Locate a CLI…** with the native executable returned by `(Get-Command codex.exe).Source`. Restart VS Code if needed. A separate Codex desktop conversation cannot establish CodeZero usage.

## Code0 evidence register

All five activities below are CodeZero follow-ups to the original desktop implementation. The earlier Codex startup issue was resolved by enabling the supported MXC preference. CodeZero then returned `THREAD_OK` with Codex selected.

### 1. Microservices, Docker and data ownership

On 2026-12-31 CodeZero 2.3.9 used the Codex provider in LeakLens. The shared graph was unavailable without a Git remote. CodeZero reported using its local call graph and working tree. Local screenshots in `.code0-evidence/` are `12-architecture-prompt.jpg` and `13-architecture-response.jpg`.

> Review LeakLens microservices architecture, API Gateway, MongoDB ownership and Docker networking. Use the CodeZero graph if available to trace POST /api/v1/subscriptions/:id/usage end-to-end, otherwise use local source. Identify only confirmed architectural defects and suggest minimal fixes if necessary. Cite files and a focused verification. Read-only, no agents, edits, tests, secrets, generated files or network actions. Under 150 words.

CodeZero traced the verified owner through the gateway to an idempotent usage write and identified MongoDB connectivity from unrelated containers. It recommended a private network and per-database credentials. The network change in `docker-compose.yml` preserves the local records volume. Credential migration remains separate because the existing local database runs without authentication. Both database clients are trusted locally.

Independent automated verification by Codex used disposable Compose projects and local images. Before the change, web and gateway resolved mongo. Afterward, Docker network inspection showed only mongo, auth and subscriptions on the internal network. TCP checks from gateway and analytics were blocked, both intended clients connected, and nginx could no longer resolve mongo. A Supertest POST through nginx produced HTTP 200 in gateway, auth and subscriptions logs with the same request ID. A different owner received 404. Replaying the event left one MongoDB event and one analytics use.

The trace also exposed a proxy header validation warning. After updating `apps/web/nginx.conf`, a second isolated run with that file mounted passed nginx configuration validation, GET and POST checks and the gateway log check. `.dockerignore` excludes local settings and evidence. Local deployment limits are in `DEPLOYMENT.md`. Human verification remains pending.

### 2. Authentication, REST APIs and persistence

> Audit LeakLens authentication, JWT, authorization, CORS, CSRF, input validation, rate limiting, secret exposure, extension credentials and user isolation. Use the Security Reviewer where useful. Fix only confirmed vulnerabilities. Run targeted security tests without repeating Activity 1 checks. Preserve existing functionality and architecture. Record genuine CodeZero evidence, findings, changed files, independent verification and outcomes in AI_USAGE.md, README.md and READINESS.md. Minimize token usage. Do not expose secrets, publish or deploy.

On 2026-12-31, CodeZero with Codex reviewed the local working tree at `032ac43`. The checkout already had edits, including the popup and all three documentation files. The CodeZero task and reviewer references are retained privately. The follow-up request preserved duplicate registration behavior and required isolated tests.

- **Extension authorization (medium).** The reviewer identified a trailing-slash gap. Comparing `docs/api/openapi.json` lines 441–456 with `services/api-gateway/server.js` lines 29–33 and 69 also showed cookie access to targets. The gateway now requires extension authorization for targets and usage with either path ending. Cookie-based linking and revocation remain available.
- **Offline disconnect (medium).** The reviewer found that a failed revoke prevented cleanup. In `apps/chrome-extension/popup.js`, disconnect now clears local and session storage and requests removal of site permissions before remote revocation. If revocation fails, the popup directs the user to the dashboard. The server key may remain valid. The worker checks for a stored token before tracking.
- **Account discovery (low, retained).** Duplicate registration returns 409 in `services/auth-service/server.js` lines 57–60. Login also skips bcrypt for unknown accounts. The requested registration contract stays intact. Changing the message alone would still reveal the status difference.

**Independent automated checks.** The initial disposable MongoDB run exited 1 with loopback `EACCES` before all six cases, which were skipped. The replacement `tests/security.test.js` exercises real Express gateway, auth and subscription handlers, JWT verification and middleware. It mocks Mongoose persistence, interservice transport, Chrome and the popup DOM. No real database or native Chrome result is claimed.

- `node node_modules/vitest/vitest.mjs run tests/security.test.js --reporter=verbose` exited 1 before the fixes (three failures, four passes). Both path variants and offline cleanup reproduced the problems. After the fixes and additional assertions it exited 0 (seven passed in 5.23 seconds). The six API cases cover both suffixes, origin/header and schema checks, owner scoping and revocation, modified and logged-out sessions, and throttling. The seventh checks cleanup before a simulated network failure and the warning afterward.
- `node node_modules/eslint/bin/eslint.js services/api-gateway/server.js apps/chrome-extension/popup.js apps/chrome-extension/background.js tests/security.test.js` exited 0 with no diagnostics.

This activity changed the gateway, popup, new security test file, `AI_USAGE.md`, `README.md` and `READINESS.md`. Manual developer confirmation remains pending. Activity 1 checks were excluded.

### 3. React dashboard and responsive screens

> Audit LeakLens React UI for accessibility, responsive layouts, keyboard navigation, form validation, loading states, error handling and usability. Focus on genuine unresolved issues rather than redesigning the existing premium UI. Reuse existing test results and run only targeted checks for new findings. Apply minimal necessary fixes. Capture genuine CodeZero evidence and update AI_USAGE.md, README.md and READINESS.md with actual findings, changes, independent verification and outcomes. Minimize tokens, avoid unnecessary delegation and preserve backend functionality. Do not publish or deploy.

> Review LeakLens React frontend for responsive layouts, accessibility, keyboard navigation, form usability, loading indicators, empty states and user-friendly error messages. Preserve the existing visual design. Fix confirmed UI issues only and run targeted frontend tests. Document actual findings, changes and verification results in AI_USAGE.md, README.md and READINESS.md. Minimize token usage and avoid backend changes, unnecessary refactoring or deployment.

On 2026-12-31, CodeZero with Codex reviewed the local checkout at `032ac43`. Both components and all three evidence documents already had edits. The review reused the 15-view axe results and prior keyboard, tablet and dashboard recovery coverage in `TESTING.md`.

The new `tests/ui-feedback.js` runs Playwright against the React application bundled in memory by Vite. It intercepts requests and supplies fixture responses. The first `node tests/ui-feedback.js` run exited 1 and reproduced three issues.

- After a rejected sign-in, the previous server message hid the short-password guidance. Editing the form now clears the stale message in `apps/web/src/main.jsx` lines 51 and 124.
- Space and Enter changed password visibility, but the toggle exposed no pressed state. Line 81 now reflects visibility through `aria-pressed`.
- The simulator showed a loading indicator without a named status. `apps/web/src/Reports.jsx` line 321 now exposes “Calculating savings” while waiting.

The same command exited 0 after the fixes, including additional assertions for clearing the old message and showing the new guidance. The empty simulator prompt and simulated 503 message appeared, and neither the 360px login nor the 820px simulator overflowed horizontally. No CSS or backend edits were needed. A separate `node node_modules/eslint/bin/eslint.js apps/web/src/main.jsx apps/web/src/Reports.jsx tests/ui-feedback.js` check exited 0 without diagnostics.

Documentation changed in `AI_USAGE.md`, `README.md` and `READINESS.md`. These are automated Chrome results with mocked APIs. Screen-reader output, physical devices and independent developer confirmation remain unverified.

### 4. Analytics and renewal dates

> Review LeakLens cost normalization, inactivity classification, savings calculations, cost per use, subscription overlaps and renewal dates. Check boundary conditions, zero usage, rounding and duplicate savings. Fix only confirmed defects and run focused unit tests. Reuse existing evidence, avoid full repository scans and unnecessary specialist delegation. Update AI_USAGE.md, README.md and READINESS.md with genuine findings, changes and verification results. Preserve UI and architecture. Return a concise report.

On 2026-12-31, CodeZero with Codex checked the local working tree at `032ac43` against the calculation rules in `ARCHITECTURE.md` lines 28–32. The date helper, test file and three documents already had edits. Four cases were added to `tests/engine.test.js` alongside existing cutoff, leap-year, rounding and savings tests.

`node node_modules/vitest/vitest.mjs run tests/engine.test.js` exited 1 before fixes (25 passed, 3 failed) and 0 afterward (28 passed).

- In `services/analytics-service/engine.js`, equal usage and cost made the review target depend on plan order. The higher ID now breaks exact ties. A separate Node check of all six orderings of the three-plan fixture returned 64,900 paise each time. Two overlapping pairs shared one target.
- The same engine returned null for a used, paid annual plan costing one paisa. It now returns zero after rounding. Zero uses still gives null. Half-paisa cases round upward.
- In `packages/shared/dates.js`, a trial ending on day 367 escaped the paid renewal cutoff. Both now include day 366 and exclude day 367.

The independent arithmetic check matched the report. ₹199 monthly plus ₹1,200 yearly gives ₹299 monthly and ₹3,588 annually. Pre-reactivation use was ignored for classification at ages seven and eight days. No classification or normalization change was needed. Evidence was recorded in `AI_USAGE.md`, `README.md` and `READINESS.md`. This was local unit verification only. Developer sign-off remains pending.

### 5. Testing, debugging and review

> Perform a focused final code quality review of LeakLens. Inspect changes from Activities 1–4 for regressions, error handling, maintainability and uncovered edge cases. Fix only confirmed defects. Run relevant regression tests, lint and production build once. Verify documentation matches actual implementation. Record genuine CodeZero evidence and summarize all five activities in AI_USAGE.md, README.md and READINESS.md. Clearly distinguish verified results from pending manual checks. Avoid full repository rescans, specialist delegation, repeated tests and unnecessary refactoring. Preserve UI and architecture. Do not publish or deploy. Return a concise final report.

On 2026-12-31, CodeZero with Codex reviewed the working tree at `032ac43`. Scoped Git status showed pre-existing Activity 1–4 edits, including untracked `tests/security.test.js` and `tests/ui-feedback.js`. Source inspection confirmed the private database network, gateway checks, React feedback changes and analytics rules. Earlier Compose and database evidence was reused.

Two defects crossed activity boundaries. In `apps/web/src/Plans.jsx` line 303, a truthiness check displayed “No recurring cost” for a paid plan with zero rounded cost per use. An explicit null check preserves ₹0. In `apps/chrome-extension/background.js`, a late upload failure could overwrite the disconnect warning and restore the old queue. The worker now checks the current credential before writing after asynchronous work. The two test files above cover the fixes. Documentation changed in `AI_USAGE.md`, `README.md` and `READINESS.md`.

### Final automated checks

Each command ran once and exited 0. The findings came from code inspection. There was no pre-fix test run for Activity 5.

| Command | Observed result |
| --- | --- |
| `node node_modules/vitest/vitest.mjs run tests/engine.test.js tests/security.test.js` | 36 passed in 18.45 seconds. Includes 28 analytics cases and eight isolated security and extension cases with mocked persistence, transport and Chrome APIs. |
| `npm.cmd run lint` | ESLint passed without diagnostics. |
| `npm.cmd run build` | Vite built 3,850 modules in 64 seconds. It ignored dependency `use client` directives and warned about the 1,060.70 kB minified entry chunk (330.25 kB gzip). |
| `node tests/ui-feedback.js --dist` | Headless Chrome reused that build with mocked API responses. Keyboard, validation, simulator, overflow and zero versus absent cost checks passed. |

No fresh MongoDB, Compose, native extension or screen-reader run is claimed. Human review remains pending. No publishing or deployment occurred.

## Developer's own verification and understanding

- Name, date and environment — pending
- Source files personally reviewed and explanation in your words — pending
- Independent calculations and expected outcomes — pending
- Commands run personally and observed results — pending
- Changes made personally, rationale and unresolved questions — pending
- Screenshot or evidence references reviewed for private data — pending
