# Smash Circle architecture overview

This repository is organized as a monorepo following the backend-driven architecture described in the project SRS.

## Monorepo layout

- apps/web: Next.js admin/member portal
- apps/mobile: Expo React Native client
- services/backend: centralized NestJS backend
- packages/api-types: shared API contracts
- packages/config: base TypeScript configuration
- prisma: shared database schema

## Design principles

- One backend service for web and mobile
- Shared API contracts
- Supabase/Postgres as the shared persistence layer
- Backend-enforced authorization and financial logic
- Vercel-friendly configuration
