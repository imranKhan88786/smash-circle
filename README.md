# Smash Circle

Premium badminton club management platform scaffolded as a monorepo.

## Workspace structure

- apps/web: Next.js member/admin portal
- apps/mobile: Expo React Native app
- services/backend: centralized NestJS API
- packages/api-types: shared API contracts
- prisma: database schema foundation
- docs/architecture: architecture overview
- .github/workflows: CI pipeline scaffold

## Getting started

1. Install dependencies:
   npm install
2. Start the local PostgreSQL database:
   docker compose up -d
3. Copy `.env.example` to `.env` and configure `DATABASE_URL` for the database.
4. Apply database migrations:
   npm run prisma:migrate --workspace services/backend
5. Start the backend:
   npm run dev --workspace services/backend
6. Start the web app:
   npm run dev --workspace apps/web
7. In production, configure `DATABASE_URL` for the managed PostgreSQL instance and run:
   npm run prisma:migrate --workspace services/backend
   npm run build
   
   Do not use the local Compose credentials in production.
8. In production, build with:
   npm run build

## Current status

This repository currently contains the shared monorepo foundation and a working backend health endpoint, with the architecture ready for the next module implementation steps.
