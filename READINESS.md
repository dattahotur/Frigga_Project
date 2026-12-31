# Assessment readiness

**Local application verified. Submission evidence remains incomplete.** Open http://localhost:5173 with the Docker stack running. Choose Explore Live Demo. See [test results](TESTING.md) and [deployment instructions](DEPLOYMENT.md).

| Evaluation area | Evidence | Remaining work |
| --- | --- | --- |
| Technical implementation | React and four Node processes, two MongoDB databases, nginx and Docker Compose | Exercise production identity, database access and TLS on a host if deployed |
| Maintainability | Shared catalog and HTTP helpers, pure financial functions, formatted and linted code, API contract | Larger reports may benefit from additional component splitting |
| Problem solving | Explicit usage uncertainty, IST boundaries, integer amounts, comparison of benefits, unique savings and renewal anchors | Missing observations and overlapping services require user judgment |
| AI tool usage | Five CodeZero follow-ups recorded in AI_USAGE.md and README.md | Independent developer confirmation pending |
| Functionality and testing | 54 Vitest cases (28 analytics, 8 security, 3 resilience, 15 API), 9 Chrome cases and the extended worker fixture across runs | Native Chrome prompts, screen-reader review and sustained load |
| Repository and documentation | [GitHub repository](https://github.com/dattahotur/Frigga_Project), README, 26 application screenshots, architecture, deployment instructions, tests and GitHub Actions | Verify hosted CI separately. No application deployment requested |
| Independent understanding | Private INTERVIEW_PREP.md includes explanations, source map and 40 questions | Developer must verify and explain implementation personally |

## Before submission

- [ ] Follow the demo path and reproduce financial calculations independently. Confirm author and portfolio details.
- [x] Record the five CodeZero follow-ups and distinguish them from original desktop development.
- [ ] Verify the evidence personally and confirm the assessment accepts follow-up work.
- [ ] Load apps/chrome-extension in normal Chrome. Check site access denial, approval, foreground recording, pause, network recovery and revocation.
- [ ] Review known limitations in TESTING.md and ARCHITECTURE.md. Treat projections as estimates. Reporting is INR-only with IST day boundaries.
- [x] Review the publication file list and Git history for secrets, private evidence and generated files.
- [ ] Confirm hosted checks before submission. Deployment requires separate authorization.

No external submission, selection forecast or independent assessment score is claimed.

## Follow-up readiness

Nine focused cases passed across the follow-up runs. Automated accessibility checks covered 15 distinct views and four interaction cases verified keyboard and contrast behavior. All 96 load requests succeeded with eight clients. Twelve concurrent copies of one event produced a single record. A stopped subscription service recovered on explicit restart with its session and records intact. An interrupted extension worker resumed delivery without duplicating its queued visit.

These are local results. No external deployment, hosted CI run or independent developer review is claimed. Native permission behavior, physical-device accessibility, full browser restarts, database outage recovery and production-scale traffic remain unverified.

### Chrome evidence still needed

Follow [the seven native permission checks](TESTING.md#native-chrome-permission-verification) using the unmodified extension in regular Chrome. Record denial, acceptance, duplicate suppression, pause and permission removal. The temporary Chromium fixture cannot verify Chrome's own permission dialog.

### Security follow-up

[Activity 2 evidence and file list](AI_USAGE.md#2-authentication-rest-apis-and-persistence) records the independent review, gateway credential checks and offline popup cleanup. The focused suite went from three failures to seven passes with mocked persistence and Chrome APIs. Scoped ESLint passed. The MongoDB attempt stopped before assertions. Native Chrome cleanup and real database integration remain unverified for this change. Duplicate registration still reveals existing accounts through HTTP 409.

### React UI follow-up

[Activity 3](AI_USAGE.md#3-react-dashboard-and-responsive-screens) records three reproduced issues and fixes in the authentication form and savings simulator. `node tests/ui-feedback.js` failed before the fixes and passed afterward in headless Chrome with mocked APIs. It checked keyboard toggle state, validation after a failed login, simulator loading, empty and error states, and horizontal overflow at 360px and 820px. Scoped ESLint passed. Prior axe and navigation results were reused. Screen-reader and physical-device checks remain pending.

### Analytics follow-up

[Activity 4](AI_USAGE.md#4-analytics-and-renewal-dates) records the focused engine run. Three regressions failed before the fixes and all 28 cases passed afterward. Six input permutations yielded identical savings. The fixes cover tied overlap targets, zero rounded unit cost and the trial renewal cutoff. UI and integration suites were outside this run.

### Architecture follow-up

[Activity 1](AI_USAGE.md#1-microservices-docker-and-data-ownership) traced a usage write and isolated MongoDB from unrelated containers. Prior disposable Compose checks confirmed network isolation and one stored event after replay. Database credentials remain a separate migration.

### Final quality review

[Activity 5](AI_USAGE.md#5-testing-debugging-and-review) fixed the zero-cost display and stale extension writes after disconnect. All 36 focused Vitest cases passed, including eight with mocked persistence or Chrome APIs. ESLint and one production build passed. Headless Chrome checked that bundle with mocked API responses. Vite reported ignored dependency directives and a 1,060.70 kB minified entry chunk. The final pass did not repeat Compose or real database integration tests.

### Developer evidence still needed

1. Verified `frigga.code0` 2.3.9 in the Default profile. The developer enabled trust for LeakLens. The extension host logged activation and the CodeZero panel displayed the Frigga sign-in option.
2. Frigga sign-in and Codex connectivity were verified after the MXC fix. The first review used local source because the shared graph requires a Git remote. See [the review record](AI_USAGE.md#code0-evidence-register).
3. Pending developer review includes checking the scoped diffs and new tests, verifying a representative workflow personally and completing the verification fields in AI_USAGE.md. Retain redacted transcripts or screenshots if required. Keep credentials and personal data out of evidence.
