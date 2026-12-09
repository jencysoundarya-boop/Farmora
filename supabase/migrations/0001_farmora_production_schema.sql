-- FARMORA Production PostgreSQL + Supabase RLS Migration
-- Mirrors prisma/schema.prisma for Supabase PostgreSQL deployment

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enable Row Level Security on core farmer/buyer tables
-- (When using Supabase Auth, auth.uid() maps to User.id)
ALTER TABLE IF EXISTS "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS "FarmerProfile" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS "Product" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS "HarvestPlan" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS "BuyerOffer" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS "FarmerExpense" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS "LogisticsBooking" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS "Order" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS "Notification" ENABLE ROW LEVEL SECURITY;

-- Example RLS Policies for Supabase Production:
-- Farmers can only read/write their own expenses, harvest plans, and logistics
CREATE POLICY IF NOT EXISTS "farmer_own_expenses" ON "FarmerExpense"
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM "FarmerProfile" fp
      WHERE fp.id = "FarmerExpense"."farmerId" AND fp."userId" = auth.uid()::text
    )
  );

CREATE POLICY IF NOT EXISTS "farmer_own_logistics" ON "LogisticsBooking"
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM "FarmerProfile" fp
      WHERE fp.id = "LogisticsBooking"."farmerId" AND fp."userId" = auth.uid()::text
    )
  );

CREATE POLICY IF NOT EXISTS "user_own_notifications" ON "Notification"
  FOR ALL USING ("userId" = auth.uid()::text);
