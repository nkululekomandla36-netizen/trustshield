# Workspace

## Overview

TrustShield AI — a personal scam scanner for everyday users. Paste any suspicious link or message (SMS, WhatsApp, email) and AI analyzes it for phishing, fraud, and scams in seconds. Returns a clear verdict (Safe / Caution / High Risk), confidence score, red flags, and plain-language advice. All scans are saved to history.

## Stack

- **Monorepo**: pnpm workspaces
- **Node.js**: 24
- **TypeScript**: 5.9
- **Frontend**: React + Vite (artifacts/trustshield) at `/`
- **API**: Express 5 (artifacts/api-server) at `/api`
- **Database**: PostgreSQL + Drizzle ORM
- **AI**: Anthropic Claude Sonnet 4.6 via Replit AI Integrations (no API key required)
- **API codegen**: Orval from OpenAPI spec

## Features

- **Scan** — Tabs for Link or Message; AI verdict with confidence bar, red flags list, and plain-language advice
- **History** — Scrollable list of past scans, each expandable for full detail; delete individual scans or clear all

## Endpoints

- `POST /api/scan` — Scan a link or message; returns verdict + advice and saves to history
- `GET /api/history` — List recent scans
- `DELETE /api/history` — Clear all history
- `DELETE /api/history/:id` — Delete a single scan

## DB Tables

- `scans` — Saved scan results (type, content, verdict, confidence, summary, advice, threats[])

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
