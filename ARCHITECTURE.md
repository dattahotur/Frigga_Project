# Architecture and business rules

## Request lifecycle

The web client uses /api/v1 through the Vite proxy or nginx. The gateway on 4000 generates a request ID, limits requests, sets security headers and checks the allowed Origin and custom header on cookie-authenticated writes. The HTTP-only ll cookie carries an HS256 JWT with account ID, version and expiration. HTTPS origins enable Secure. SameSite=Lax assumes a same-site frontend and API.

The gateway sends the JWT to the auth service on 4001 for signature, expiry, user and version checks on each request. Registration and login use bcrypt with cost 12. Logout invalidates all browser sessions via a version increment. Password changes also remove the extension key. Avoid separate public origins on unrelated domains. Cross-site cookies may be blocked.

The gateway constructs new internal headers from verified context. Internal calls carry a shared x-key and request ID, with a timeout of eight seconds per hop. Clients cannot choose x-owner. Never publish private ports. Use a trusted private network with transport encryption in production. A shared secret assumes trusted peers. Rotate it across all services together.

Analytics on 4003 requests a scoped snapshot from subscriptions on 4002. It never opens a database connection. MongoDB groups events by plan before returning totals. The web client refreshes data after mutations, on stale refocus and once per minute while active. API failures yield structured errors. The gateway logs method, service, status and request ID without recording payloads or tokens.

## Ownership and indexes

| Owner | Collection | Relationships and access |
|---|---|---|
| leaklens_auth | users | Unique normalized email, bcrypt hash, session version, demo expiry |
| leaklens_auth | extensioncredentials | Unique owner and unique SHA-256 token digest. One active key per user |
| leaklens_subscriptions | subscriptions | Owner plus status. Amount in paise, recurring date anchor and optional trial end |
| leaklens_subscriptions | usageevents | Owner plus plan and descending time, unique owner plus event UUID for retries |
| leaklens_subscriptions | budgets | One budget per owner |
| leaklens_subscriptions | dismissedrecommendations | Unique owner plus plan or sorted pair key |

Owner and plan references are string IDs. There are no cross-database joins. Demo documents use absolute TTL expiration after two hours. MongoDB cleanup is asynchronous. Auth rejects expired accounts even before cleanup. Reset starts a fresh isolated workspace. The old one ages out. A demo account cannot generate an extension key. The extension uses a random 30-day bearer key with access only to eligible plan discovery, event ingestion and self-revocation. See [tracking behavior](apps/chrome-extension/README.md).

## Rules

* India Standard Time defines the calendar day. Dates are ISO day strings. Renewal occurrences are calculated from the initial anchor, clamping each month independently. The calendar projects a year of dates. Manual plans show their next entered date. A trial remains a trial until edited. Auto-renewing trials appear as possible charges. Neither charges nor cancellations are confirmed externally.
* Input amounts are integer paise. Divide monthly, quarterly and annual prices by 1, 3 or 12 respectively. Round each positive result to the nearest paise, halves upward. Annual projection equals twelve times that rounded monthly sum. Small differences from the original invoice are possible. Paid plans marked active count toward the run rate even if renewal is manual.
* Events from today and the previous 29 IST dates count toward unit cost. Divide the monthly equivalent by that count and round to paise. No events means no unit cost. Manual and browser events are signals with equal weight.
* Last use 0–7 days is recent, 8–30 underused, 31–60 rare and 61+ inactive. Before-start and pre-reactivation last uses are ignored for classification. Missing history is insufficient for the first seven days and unknown afterward. Thresholds are in services/analytics-service/engine.js.
* Compare lowercase benefit sets in pairs. Prefer reviewing the plan with fewer uses, then lower monthly cost. Pair comparisons preserve unique benefits. They cannot establish substitutability. A plan appears once in possible savings even when several signals fire. Underuse, rare use, inactivity, an overlap target or at most two recorded uses costing at least ₹300 each can trigger review. An approaching renewal adds urgency. Dismissing a pair removes that signal. Dismissing a plan hides its recommendation without erasing usage. Dismissals persist.
* The score starts at 100. Round each penalty separately. Subtract 40 times the fraction of spend rare or inactive, 20 times the fraction on other overlap targets, up to 20 for budget excess (20 times excess divided by limit), and 20 times the fraction of paid plans underused. Empty denominators contribute zero. A plan in the overlap term can also contribute to frequency, but its spend cannot enter both cost terms. At least three known paid plans and 70% coverage are required for normal confidence. Bands begin at 0 Critical, 25 Poor, 50 Needs Improvement, 75 Good and 90 Excellent. This heuristic is unrelated to creditworthiness.
* Simulation deduplicates selected IDs and projects the avoided monthly amount with constant prices and no returns. No plan is mutated. The dashboard payment graph is prospective. LeakLens has no bank feed or verified payment history.

## Trade-offs and scaling

Separate processes demonstrate authorization boundaries, independent data ownership and stateless analysis. A modular monolith would simplify local setup, transactions and observability. This design introduces network latency, service availability dependencies and more infrastructure. Account checks require auth uptime. An unavailable subscription service prevents reports. /health indicates process liveness and /ready probes internal HTTP availability. Neither replaces database monitoring.

With n paid plans, b benefits per plan and e usage events, grouping scans the user's events. Pair detection takes O(n² b) time and up to O(n² b) space for output. Savings selection uses a Set and a linear scan. For larger accounts, preaggregate daily events, index benefits to candidate plans and page the reporting snapshot. Current query caching and process-local rate limits suit a small deployment. Multi-instance gateways need coordinated limits. Plan deletion and event cleanup are separate writes. A crash can leave orphan records. Add transactions or reconciliation before scaling.
