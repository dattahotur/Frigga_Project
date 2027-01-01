# Local and hosted deployment

## Local

Use Node 24 LTS with npm, or the tested local Node 26 installation. From the repository root run npm ci and npm run setup. The setup script creates random secrets only if .env is absent. Never commit this file. The local dev script loads it automatically.

| Variable | Where | Meaning |
|---|---|---|
| INTERNAL_KEY | All four backend processes | Same random secret, at least 32 characters |
| JWT_SECRET | Auth only | Independent random signing key, at least 32 characters |
| WEB_ORIGIN | Gateway | Exact browser origin, locally http://localhost:5173 |
| MONGO_URI | Auth and subscriptions | MongoDB connection URI. Separate least-privilege credentials recommended |
| AUTH_URL, SUB_URL, ANALYTICS_URL | Gateway | Private service base URLs including port, no trailing slash |
| SUB_URL | Analytics | Subscription service base URL |
| BIND, PORT | Per backend process | Default loopback and service-specific port. Bind 0.0.0.0 inside containers |
| TRUST_PROXY | Gateway | Optional trusted reverse proxy hop count. Use only with a known restricted path |
| GATEWAY_URL | Vite dev server | Proxy target, default http://127.0.0.1:4000 |
| VITE_API_URL | Web build | Defaults to /api/v1. For direct same-site deployment use https://api.example.com/api/v1 |
| NODE_ENV | Hosted services | production requires HTTPS origin on gateway |

For local npm development, leave MONGO_URI unset to run MongoDB 7 via mongodb-memory-server-core with persistent WiredTiger files under .data. The first download is large. Alternatively set MONGO_URI=mongodb://127.0.0.1:27017 for a local server. npm run dev launches all five processes. For individual backends, export their variables first and run npm start -w @leaklens/auth-service or substitute subscription-service, analytics-service or api-gateway. Individual starts need an existing MongoDB for stateful services. Use npm start -w @leaklens/web for Vite.

For Compose use docker compose up --build after setup. MongoDB uses the records volume and an internal database network shared only with auth and subscriptions. It has no published port. The local database runs without authentication, so both services can access both databases. Use separate database credentials in production. Use docker compose down to stop while retaining the data. Local npm and Docker databases are separate. Run one stack at a time.

## Hosting plan

1. Create an Atlas cluster, one database user with readWrite on leaklens_auth and another on leaklens_subscriptions. Restrict ingress to the hosting network. Supply TLS connection strings through the respective secret managers. Do not reuse local secrets.
2. On a Docker host such as Render, build from the repository root and select the relevant services/<name>/Dockerfile per process. Run three private services with BIND=0.0.0.0 and ports 4001–4003 or assigned ports. Configure private DNS URLs accordingly. Expose only the gateway over HTTPS. Use /health per service and /ready for gateway checks. Restrict internal traffic and configure the proxy hop count after verifying the actual network.
3. For Vercel use the repository root, npm ci, npm run build, output apps/web/dist. Configure a fallback rewrite to /index.html for client routes and route /api/v1/* to the HTTPS gateway before that fallback. Preserve Origin and Set-Cookie. Alternatively assign sibling HTTPS domains and set VITE_API_URL at build time. Set WEB_ORIGIN to the exact frontend origin. Third-party default hosting domains are often cross-site. Verify cookie persistence, sign-out and rejection of untrusted writes before admitting users.
4. The local nginx proxy strips X-Forwarded-For because the gateway also accepts direct connections. Proxied clients share a rate limit. For a multi-user host, restrict gateway ingress to trusted proxies before configuring client IP forwarding and TRUST_PROXY together. Terminate TLS upstream. Adjust extension URLs per the [extension README](apps/chrome-extension/README.md).
5. Smoke-test with a new test account, two isolated demos and one explicit permission grant. Configure alerts, data retention, database backups, error reporting and budgets. Private services, always-on compute, storage, network transfer, custom domains and backups can cost money. Free tiers may sleep or limit private networking.

## Free assessment deployment

Create a Render Blueprint from main using render.yaml. It runs four Node processes on one free Singapore instance. They share resources and restart together. Only the gateway binds externally. Idle instances can sleep. Automatic deploys are off.

Use separate Atlas Free database users with readWrite on leaklens_auth and leaklens_subscriptions respectively. Enter their full driver connection strings privately in Render as AUTH_MONGO_URI and SUB_MONGO_URI. Allow the service's outbound ranges in Atlas and retry deployment if initial startup preceded network access. Render generates both keys. Check /ready for HTTP 200 before routing traffic.

Use the Vercel setup above and match WEB_ORIGIN to the actual production alias. Keep database credentials out of the frontend and Git. This configuration leaves the local Compose setup unchanged.
