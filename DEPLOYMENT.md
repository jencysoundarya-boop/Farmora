# FARMORA Production Deployment Guide (Vercel + Supabase PostgreSQL)

## 1. Environments
Maintain separate `.env` configurations for:
- **Development:** SQLite (`file:./dev.db`) for zero-config local execution.
- **Staging / Production:** Supabase PostgreSQL (`DATABASE_URL="postgresql://..."`).

## 2. Database Migration
1. Update `provider = "postgresql"` in `prisma/schema.prisma`.
2. Push schema & run migrations:
   ```bash
   npx prisma migrate deploy
   ```
3. Apply Row Level Security policies from [0001_farmora_production_schema.sql](file:///c:/Users/jency/Farmora/supabase/migrations/0001_farmora_production_schema.sql) in the Supabase SQL Editor.

## 3. Vercel Deployment
1. Push repository to GitHub.
2. Import project in Vercel and configure environment variables from `.env.example`:
   - `DATABASE_URL`
   - `JWT_SECRET`
   - `FORCE_SECURE_COOKIE="true"`
   - External provider keys (`PAYMENT_GATEWAY_KEY`, `OTP_API_KEY`, `MARKET_DATA_API_KEY`, `MAPS_PROVIDER_KEY`).
3. Build command: `npx prisma generate && npm run build`.
