# Workspace

## Overview

TrustShield AI — a cybersecurity platform for enterprise security operations teams. Features threat intelligence, vulnerability management, incident response, and asset inventory, all connected to a real PostgreSQL backend.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (artifacts/trustshield) at `/`
- **API framework**: Express 5 (artifacts/api-server) at `/api`
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Features

- **Dashboard** — Security command center with KPIs, threat trends chart (Recharts), and live activity feed
- **Threats** — Threat intelligence list and detail views with severity/status management
- **Vulnerabilities** — CVE tracker with CVSS scores and remediation tracking
- **Incidents** — Incident response board with P1-P4 priority workflow
- **Assets** — Asset inventory with risk levels and monitoring status

## DB Tables

- `threats` — Security threats (malware, phishing, APT, etc.)
- `vulnerabilities` — CVEs and internal vulnerabilities
- `incidents` — Security incidents with priority/status workflow
- `assets` — Monitored infrastructure assets

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
