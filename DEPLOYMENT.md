# FARMORA Production Deployment Guide (Render / Vercel + PostgreSQL)

## 1. Environments
Configure `.env` (local) and host environment variables (production) with a PostgreSQL `DATABASE_URL`:
- **Local Development:** PostgreSQL (`postgresql://postgres:postgres@localhost:5432/farmora?schema=public`) or your cloud PostgreSQL dev URL.
- **Staging / Production:** Render PostgreSQL or Supabase PostgreSQL (`postgresql://...`).

## 2. Database Migration
`prisma/schema.prisma` uses `provider = "postgresql"` with migrations in `prisma/migrations/`.
1. Apply migrations to the target database:
   ```bash
   npx prisma migrate deploy
   ```
2. (Optional, first-time demo seed only) Seed initial records:
   ```bash
   npx tsx prisma/seed.ts
   ```
   *(Note: `prisma/seed.ts` clears and re-inserts demo data—only run on an empty database, never on live production data.)*

## 3. Render Deployment
1. Push repository to GitHub (`main` branch).
2. In Render Dashboard, create a **PostgreSQL** database (e.g., `farmora-db`) and copy its **Internal Database URL** (for Render Web Services in the same region) or **External Database URL**.
3. In your Render **Web Service** (`farmora`), configure:
   - **Build Command:** `npm install && npx prisma generate && npx prisma migrate deploy && npm run build`
   - **Start Command:** `npm run start`
4. Set **Environment Variables** in Render:
   - `DATABASE_URL` (from your Render PostgreSQL database)
   - `JWT_SECRET` (a strong random secret)
   - `FORCE_SECURE_COOKIE="true"`
   - `NODE_ENV="production"`
   - Optional external provider keys (`PAYMENT_GATEWAY_KEY`, `OTP_API_KEY`, `MARKET_DATA_API_KEY`, `MAPS_PROVIDER_KEY`).

*(A `render.yaml` Blueprint is also included in the repository root.)*

## 4. Vercel Deployment (Alternative)
1. Import project in Vercel and configure environment variables from `.env.example`.
2. Apply Row Level Security policies from [0001_farmora_production_schema.sql](file:///c:/Users/jency/Farmora/supabase/migrations/0001_farmora_production_schema.sql) if using Supabase.
3. Build command: `npx prisma generate && npx prisma migrate deploy && npm run build`.
