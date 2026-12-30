# JobHunter AI

Local, single-user Windows foundation. Read [architecture](docs/architecture.md), [decisions](docs/decisions.md) and the [roadmap](docs/implementation-plan.md). See [frontend release notes](docs/frontend.md). No authentication or personal records are exposed in this shell. Keep ports on loopback. Authentication is required before adding private screens. No scheduled discovery, AI calls, uploads or email delivery are active.

## First setup

Use Node 22.16+, Docker Desktop running Linux containers with Compose v2, and pnpm 10.28.2. In PowerShell from the repository root, if pnpm is missing, enable the Corepack shim for this session in a user-writable directory.

```powershell
$bin = Join-Path $env:LOCALAPPDATA 'jobhunter-corepack'
New-Item -ItemType Directory -Force $bin | Out-Null
corepack.cmd enable --install-directory $bin pnpm
$env:Path = "$bin;$env:Path"
```

Create a private root .env once. The setup below generates one local password for both Postgres and its connection URL. Never commit this file. Keep AI_PROVIDER=mock. Keep API_PORT at 4000 or set the same value in the shell before starting Next.js. Redis is local and unauthenticated.

```powershell
if (!(Test-Path .env)) {
  (Get-Content .env.example -Raw).Replace('REPLACE_ME',[guid]::NewGuid().ToString('N')) | Set-Content -Encoding ascii .env
}
pnpm install
docker compose up -d
docker compose ps
# Wait for both services to be healthy
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Before seeding, copy packages/database/seed.example.ts to packages/database/seed.local.ts and customize every profile field and skill. Local seed data stays out of Git. Automation starts disabled. Repeating it preserves edits. No resume or achievements are created. Use pnpm db:studio for local inspection.

## Daily use

Start Docker Desktop, run docker compose up -d and pnpm dev. Alternatively run pnpm dev:web, pnpm dev:api and pnpm dev:worker in separate terminals. Open http://127.0.0.1:3101 and open Settings for service status. GET http://127.0.0.1:4000/health checks liveness. /health/ready returns 503 if SELECT 1 or Redis PING fails. The foundation worker only answers ping jobs. Stop apps with Ctrl+C and services with docker compose stop to preserve volumes.

## Checks and troubleshooting

Run pnpm test, pnpm lint, pnpm typecheck and pnpm exec prisma validate. Build with pnpm --filter @jh/web exec next build --webpack. Vitest uses injected probes and needs no credentials.

- Missing Docker pipe means the Linux engine is unavailable. Wait for Docker Desktop and check docker version.
- For unavailable services, check docker compose ps, free ports 5432/6379 and compare .env with .env.example. Existing volumes retain their original password.
- For stale Prisma types, stop the apps and run pnpm exec prisma generate. Run pnpm db:migrate after schema updates.
- If PowerShell blocks shims, use pnpm.cmd. If downloads fail, check free disk space and retry pnpm install. Keep .env private when sharing diagnostics.
On this Windows installation run Start-JobHunter.cmd from D:\jobhunter-ai. Port 3101 avoids a Cursor port conflict.

## Phase 2 — Job discovery
Open http://127.0.0.1:3101/jobs and select Add Source. Use public job information only. Manual entry needs a company, title, location, description and HTTP(S) application URL. Career page accepts a source URL plus one JobPosting JSON-LD object, without script tags. Paste the structured data directly. No arbitrary page fetching or login automation is performed.

For Greenhouse or Lever enter the company name consistently and its public board slug. Tested examples are Grafana Labs (grafanalabs, Greenhouse) and Palantir (palantir, Lever). An import includes the entire returned public board, across locations. Respect provider terms. Requests are on demand, capped at six imports per minute and 16 MB per board response. No scheduled crawling, application submission, automatic expiry or AI ranking occurs.

GET /jobs on Fastify supports q, location, source, sort (recent, published, title), and page (20 per page). POST /jobs accepts JSON matching packages/shared/src/jobs.ts. The web proxy is /api/jobs. Counts include refreshed rows. Unknown publication dates stay unknown. Use the same company spelling across imports. Normalization ignores case, whitespace and common tracking parameters. Differing application URLs can represent separate jobs.


