# LeakLens

LeakLens is an intelligent subscription waste detection platform that identifies unused subscriptions, overlapping services and potential savings. It features usage tracking, financial analytics, renewal alerts and a savings simulator. Built with MERN, microservices, Docker and CodeZero.

Know what you pay. Discover what you waste.

A statement shows what you paid. LeakLens adds usage evidence, benefit comparisons and renewal dates to help you decide what to keep. Try a cancellation scenario and see its effect on your monthly budget, without changing any plan or contacting a provider.

![LeakLens dashboard with sample subscriptions](docs/screenshots/dashboard.png)

[Local demo](http://localhost:5173) · [Setup and deployment](DEPLOYMENT.md) · [Architecture](ARCHITECTURE.md) · [API](docs/api/openapi.json) · [Tests](TESTING.md) · [Readiness](READINESS.md)

## Explore in two minutes

1. Open the local site and choose **Explore Live Demo**. The gateway creates a private two-hour workspace with sample plans and relative dates. No registration is required.
2. Open **Leak Detector**. Compare Netflix and Amazon Prime, including benefits that would be lost. Inspect the monthly equivalent of a yearly charge.
3. In **Savings Simulator**, select recommended plans, deselect one and move the horizon to ten years. No external account changes occur.
4. Record a use in **My Subscriptions**. Review **Usage Analytics** and the new cost per use. Set a budget in **Settings**. Open **Renewal Calendar** to review possible trial charges.
5. Reset the demo or sign out. For Chrome tracking, create a personal account and follow the [extension instructions](apps/chrome-extension/README.md).

| Subscription management | Savings simulator |
| --- | --- |
| ![Plans](docs/screenshots/subscriptions.png) | ![Simulation](docs/screenshots/simulator.png) |

More screenshots include [landing](docs/screenshots/landing.png), [registration](docs/screenshots/authentication.png), [leaks](docs/screenshots/leaks.png), [calendar](docs/screenshots/calendar.png), [mobile](docs/screenshots/mobile-dashboard.png) and the [extension fixture](docs/screenshots/extension.png).

## Run locally

Use Node.js 24 LTS or the locally tested Node 26 with npm. Chrome is needed for the default browser tests. Use a recent Docker Desktop with Compose v2 for the container path. Do not start both stacks on the same ports.

### npm

From the LeakLens directory run

```sh
npm install
npm run setup
npm run dev
```

Open http://localhost:5173 using the localhost hostname. Setup generates JWT_SECRET and INTERNAL_KEY in an ignored .env. WEB_ORIGIN defaults to the local site. Without MONGO_URI the launcher downloads a real MongoDB binary on first use and persists local files in .data. On Windows the download was about 600 MB. To use an existing server, set MONGO_URI in .env before starting. Mongoose chooses leaklens_auth and leaklens_subscriptions. Use a dedicated development deployment.

### Docker

```sh
npm run setup
docker compose up --build
```

Compose supplies its own MongoDB volume. Use docker compose down to stop it. For an already running stack use docker compose ps. The gateway exposes [liveness](http://localhost:4000/health) and [service readiness](http://localhost:4000/ready). See [deployment details](DEPLOYMENT.md) for environment variables, independent service startup, Vercel, private containers and Atlas.

## Architecture

```mermaid
flowchart LR
    W[React web app] -->|Vite or nginx| G[Gateway 4000]
    C[Chrome MV3] -->|Scoped key| G
    G --> A[Auth 4001]
    G --> S[Subscriptions 4002]
    G --> R[Analytics 4003]
    R -->|Internal REST snapshot| S
    A --> U[(leaklens_auth)]
    S --> D[(leaklens_subscriptions)]
```

Auth owns users and extension credentials. Subscriptions owns plans, separate event documents, budgets and dismissed recommendations. A unique owner and event ID pair protects retries. Analytics calculates reports on demand. The gateway verifies identity through auth and forwards a trusted owner. See [design and trade-offs](ARCHITECTURE.md).

| Folder | Purpose |
| --- | --- |
| apps/web | React, Vite, Tailwind CSS, React Router, Axios, TanStack Query, React Hook Form, Zod, Recharts, Lucide, Motion and date-fns |
| apps/chrome-extension | Opt-in Chrome Manifest V3 worker and popup |
| services | Express gateway and three services using Mongoose, JWT, bcrypt, Zod, Helmet and rate limiting |
| packages/shared | HTTP helpers, domain catalog, date logic |
| scripts | Local setup, process launcher, Compose smoke check |
| tests | Vitest, Supertest and Playwright suites |
| docs | OpenAPI contract and actual browser captures |
| .github/workflows | CI for install, lint, tests, build and browser checks |

## API and rules

The [OpenAPI file](docs/api/openapi.json) lists HTTP methods under /api/v1 for auth, subscriptions, usage, analytics, renewals, budgets, dismissals, extension access and demo startup. Cookie writes require the configured Origin and x-leaklens header set to 1. Prices are integer INR paise. Errors include a code and message. Import the OpenAPI JSON into an API client for exploration.

* Monthly equivalents use price divided by 1, 3 or 12, rounded to paise. Annual spend is 12 times the monthly sum. Cancelled and trial plans are excluded.
* Usage is measured over 30 IST calendar dates. With two uses of a ₹649 monthly plan, cost per recorded use is ₹324.50. Missing usage stays unknown or insufficient.
* Review thresholds change after days 7, 30 and 60. Shared benefits are determined by set intersection. Rules also flag high unit cost and approaching renewals. Selected costs count once.
* The usage score deducts up to 40 for idle spend, 20 for other overlaps, 20 for budget excess and 20 for underuse. It includes a coverage warning. These are explainable rules, unrelated to credit scoring.
* Savings are projections with constant prices and no returns. The payment chart uses future dates. A user must confirm any conversion, payment or cancellation with the provider.

## Quality and evidence

```sh
npm run lint
npm test
npm run build
npm run e2e
```


The full Vitest suite passed 54 cases (28 analytics, 8 security, 3 resilience and 15 API), ESLint passed, and the production build passed. [Earlier testing](TESTING.md) covers integration, responsive screens, the extension fixture and Docker smoke checks.

The development MongoDB test harness uses `mongodb-memory-server-core` ^12.1.0 with a pinned MongoDB 7.0.24 server.

[GitHub Actions CI](https://github.com/dattahotur/Frigga_Project/actions/runs/52896065911) completed successfully for commit `fb14698`, providing hosted verification of the automated quality checks and browser regression suite.

Native Chrome permission prompts, manual screen-reader checks and developer sign-off remain pending. Cloud deployment is optional under the assessment requirements and has not been performed.


## AI-assisted development

Codex assisted with service boundaries and schemas, gateway and authentication, responsive React screens, financial logic and extension design, and debugging automated tests. The first simulator assertion assumed a particular plan order. Testing exposed that assumption and the check now uses the selected set and reduction.

**Code0 review 1 of 5.** CodeZero traced a usage request and flagged MongoDB access from unrelated containers. The Compose fix limits database networking to auth and subscriptions. Independent automated checks confirmed isolation and one stored event after replay. The [evidence register](AI_USAGE.md#code0-evidence-register) records all five follow-ups.

**Code0 review 2 of 5.** Security Reviewer flagged inconsistent extension authorization and failed offline cleanup. The gateway now enforces bearer access for targets and usage, including trailing slashes. Disconnect clears local tracking data first. If remote revocation fails, revoke the key from the dashboard. Seven in-process cases passed with mocked persistence and Chrome APIs. [Security evidence and changed files](AI_USAGE.md#2-authentication-rest-apis-and-persistence) include the retained duplicate-registration disclosure.

**Code0 review 3 of 5.** Editing a rejected sign-in now clears the previous error so password guidance can appear. The password toggle exposes its state and the simulator identifies when it is calculating savings. A [focused Chrome check](AI_USAGE.md#3-react-dashboard-and-responsive-screens) reproduced all three issues and passed after the fixes with mocked APIs. It also checked horizontal overflow at 360px and 820px.

**Code0 review 4 of 5.** [Analytics verification](AI_USAGE.md#4-analytics-and-renewal-dates) found three boundary defects. Exact overlap ties now use the higher subscription ID so plan order cannot change savings. A used paid plan can have zero rounded cost per use. Trial and paid dates share the inclusive 366-day cutoff. All 28 focused unit cases passed.

**Code0 review 5 of 5.** The [final review](AI_USAGE.md#5-testing-debugging-and-review) fixed the display of ₹0 per use and guarded against late extension uploads restoring cleared data after disconnect. Regression checks passed. Vite warned about ignored dependency directives and the minified entry bundle exceeding 500 kB.

## Security, limits and next work

HTTP-only cookies, versioned sessions, input schemas, scoped queries and restricted host permissions protect the main flows. Only use payment labels. Never enter payment credentials in notes. Visits cannot establish actual use or detect activity on other devices. Current reporting uses INR and IST. No banking connection, automatic provider cancellation, verified payment history or public deployment is included. Next improvements include reversible dismissals, daily rollups, per-account time zones and broader accessibility testing.

## Author

Repository: [Frigga_Project](https://github.com/dattahotur/Frigga_Project)

Hotur Gargeya Datta · B.Tech Computer Science and Engineering · 2027 Graduate  
[Portfolio supplied by author](https://myprotfolio-gray-six.vercel.app/)
