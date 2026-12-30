# JobHunter AI

Single-user modular monolith. The Next.js server reads a public, minimal Fastify readiness contract. Only the API and worker load private settings. PostgreSQL owns durable state through Prisma. Redis supports BullMQ dispatch. Processes run locally on loopback with separate lifetimes for later VPS deployment.

Shared Zod contracts sit below applications. The database package owns persistence. Future controllers validate input and call services with injected repositories and provider ports. AI and integration adapters live in separate packages. External actions require persistent idempotency and audit records. No external actions or private dashboard data in Phase 1.

Schema ownership follows feature milestones. Keep profile and resume history separate, retain job provenance and evidence, distinguish drafts, acceptance and delivery. Require authentication before exposing personal records.

## Job discovery
Next.js proxies local browser requests to Fastify. Fastify rejects browser origins directly. The proxy restricts writes to same-origin JSON on port 3101. Keep these local-only services off public networks. Discovery validates adapter results, canonicalizes identity and calls an injected repository. Prisma upserts companies and jobs in one transaction. The first source URL remains available. Repeated sightings refresh lastDiscoveredAt. A missing role in a snapshot does not imply closure.
Frontend preferences and saved IDs stay in browser storage. The job proxy retains its same-origin checks. Preview pages have no private data access. See frontend.md for the component map.
