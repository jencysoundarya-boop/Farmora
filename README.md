# FARMORA — Farm to Home, Fresh to You

A three-sided agricultural marketplace & intelligent ecosystem connecting **Farmers**, **Household Customers**, and **Pazhamudhir / Bulk Business Buyers** with centralized administration, live market price intelligence, and an **Intelligent Nature UI** design system.

## Tech Stack

- **Framework:** Next.js 16 (App Router, TypeScript)
- **Styling:** Tailwind CSS v4 with centralized **Intelligent Nature UI** tokens (`#0F4D2E`, `#4CAF50`, `#FFC20E`, `#FFF8E6`, `#6B4E2E`, `Poppins`)
- **Database & ORM:** Prisma ORM (SQLite `file:./dev.db` for zero-config local dev; PostgreSQL-ready)
- **Authentication:** HTTP-only signed JWT cookies (`jose` + `bcryptjs`) with server-side RBAC
- **Charts & Icons:** Recharts + Lucide React

## Local Setup & Run

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Initialize & seed the database:**
   ```bash
   npx prisma generate
   npx prisma db push
   npx tsx prisma/seed.ts
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Demo Accounts (Development Seed)

| Role | Email | Password | Panel |
| :--- | :--- | :--- | :--- |
| **Customer** | `priya@farmora.in` | `Customer@123` | `/` & `/shop` |
| **Pazhamudhir B2B** | `pazhamudhir@farmora.in` | `Business@123` | `/business` |
| **Farmer (Verified)** | `siva@farmora.in` | `Farmer@123` | `/farmer` |
| **Farmer (Pending KYC)** | `anitha@farmora.in` | `Farmer@123` | `/farmer` |
| **Admin** | `admin@farmora.in` | `Admin@123` | `/admin` |

## Production Notes

- Update `DATABASE_URL` and `provider = "postgresql"` in `prisma/schema.prisma` for PostgreSQL deployment.
- Set a strong `JWT_SECRET` in `.env`.
- Market price seed entries are explicitly labeled `Dev Seed Reference` until connected to a live AGMARKNET / State Mandi feed.
