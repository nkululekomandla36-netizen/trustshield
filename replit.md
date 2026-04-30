# Workspace

## Overview

TrustShield — a personal scam scanner for everyday users. Paste any suspicious link or message (SMS, WhatsApp, email) and AI analyzes it for phishing, fraud, and scams in seconds. Returns a clear verdict (Safe / Caution / High Risk), confidence score, red flags, and plain-language advice. All scans are saved to history.

## Stack

- **Monorepo**: pnpm workspaces
- **Node.js**: 24
- **TypeScript**: 5.9
- **Web frontend**: React + Vite (artifacts/trustshield) at `/`
- **Mobile app**: Expo (artifacts/trustshield-mobile) at `/mobile/` — iOS / Android via Expo Go, web preview included. Built with NativeTabs (liquid glass on iOS 26) and 4 tabs: Scan, Alerts, Learn, History. Consumes the same `/api` endpoints via the generated `@workspace/api-client-react` hooks (`setBaseUrl` configured from `EXPO_PUBLIC_DOMAIN`).
- **API**: Express 5 (artifacts/api-server) at `/api`
- **Database**: PostgreSQL + Drizzle ORM
- **AI**: Anthropic Claude Sonnet 4.6 via Replit AI Integrations (no API key required)
- **API codegen**: Orval from OpenAPI spec

## Features

- **Scan** — Single smart input that auto-detects link vs. message; live red-flag warnings as you type; ⌘/Ctrl+Enter to scan; AI verdict with confidence bar, threats, and advice; Report-this-scam and Protect-family actions on the result
- **Security Score** — 0-100 score (Strong ≥80, Watchful ≥50, At Risk <50) calculated from scan history, displayed at the top of Scan
- **Alerts** — Curated trending scams plus a live "Reported by users" feed
- **Learn** — Six core safety rules in a card grid
- **History** — Past scans with expand/delete/clear
- **Push-like alerts** — One-shot welcome toast on app load (per session) highlighting current threats
- **AI fallback** — If the AI service is unreachable, the scan still completes with a CAUTION verdict and safe-default advice instead of failing

## Endpoints

- `POST /api/scan` — Scan a link or message; returns verdict + advice and saves to history
- `GET /api/history` — List recent scans
- `DELETE /api/history` — Clear all history
- `DELETE /api/history/:id` — Delete a single scan
- `GET /api/reports` — Community-reported scams
- `POST /api/reports` — Report a scam to the community feed

## DB Tables

- `scans` — Saved scan results (type, content, verdict, confidence, summary, advice, threats[])
- `reports` — User-submitted scam reports (type, content)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
