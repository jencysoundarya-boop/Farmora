# FARMORA — SRS v2.0 Implementation & Verification Report

| Requirement ID | Module / Feature | Page / Route | Backend / DB Status | Test Status |
| :--- | :--- | :--- | :--- | :--- |
| **SH-AUTH-01..05** | Registration, Login, Session, RBAC, Clear Errors | `/login`, `/register` | Implemented (`/api/auth/*`, JWT + bcrypt) | Tested |
| **SH-LANG-01..10** | English / Tamil (`தமிழ்`) Switch & Persistence | `LanguageSwitcher` in all panels | Implemented (`i18n.ts`, `/api/auth/language`, `User.preferredLanguage`) | Tested |
| **SH-NOT-01..04** | In-app Notifications & Read/Unread States | `/account` | Implemented (`/api/notifications`, `Notification` model) | Tested |
| **CUS-HOME-01..03** | Homepage, Location Selector, Search, Categories | `/` | Implemented (SSR + Prisma) | Tested |
| **CUS-DISC-01..04** | Search, Category/District/Organic Filters, Sort | `/shop` | Implemented (`/api/products`, `/api/categories`) | Tested |
| **CUS-PROD-01..04** | Product Details, Farmer Info, Unit, Reviews | `/products/[id]` | Implemented (`/api/products/[id]`, `/api/reviews`) | Tested |
| **CUS-CART-01..04** | Cart, Server Price/Stock Check, Address, Slot | `/cart`, `/checkout` | Implemented (`CartProvider`, `/api/orders`) | Tested |
| **CUS-PAY-01..03** | Payment Method, Server Verification & Status | `/checkout`, `/orders/[id]` | Implemented (`Payment` model + Sandbox fallback) | Tested |
| **CUS-ORD-01..05** | Unique Order ID, Timeline, Cancel, Support | `/orders`, `/orders/[id]`, `/support` | Implemented (`/api/orders/[id]`) | Tested |
| **BIZ-01..06** | Pazhamudhir Bulk Portal, MOQ Pricing, Quick Reorder | `/business` | Implemented (`BusinessBuyerProfile`, `bulkPrice`) | Tested |
| **FAR-REG-01..04** | Farmer Onboarding & Admin Approval Gate (`BR-01`) | `/register`, `/farmer` | Implemented (`FarmerProfile.verificationStatus`) | Tested |
| **FAR-DASH-01..03** | Farmer Dashboard & Low Stock Alerts | `/farmer` | Implemented (`/api/farmer/dashboard`) | Tested |
| **FAR-PROD-01..05** | Add/Edit/Pause Product, Drafts & Listing Preview | `/farmer/products` | Implemented (`/api/products`, `DRAFT`/`ACTIVE`) | Tested |
| **FAR-MKT-01..07** | Market Price Intelligence, 7D/30D Chart, Source | `/farmer/market-intelligence` | Implemented (`/api/market-intelligence`, `MarketPrice`) | Tested |
| **FAR-AI-01..04** | Advisory AI Price Assistant (No Auto-Modify) | `/farmer/market-intelligence` | Implemented (`pricing-engine.ts`) | Tested |
| **FAR-ORD-01..04** | Accept/Reject Orders, Fulfillment & Earnings | `/farmer/orders` | Implemented (`/api/orders/[id]`) | Tested |
| **ADM-DASH-01..03** | Admin Overview KPIs, Category Revenue Chart | `/admin` | Implemented (`/api/admin/overview`) | Tested |
| **ADM-USER-01 / FAR-01** | User Management & Farmer KYC Approval | `/admin/users` | Implemented (`/api/admin/users`) | Tested |
| **ADM-PROD-01** | Product Moderation & Category Creation | `/admin/products`, `/api/categories` | Implemented (`/api/products/[id]`, `/api/categories`) | Tested |
| **ADM-ORD-01 / MKT-01** | Order Oversight & Verified Market Price Updates | `/admin/orders`, `/admin/markets` | Implemented (`/api/orders/[id]`, `/api/market-intelligence`) | Tested |
| **ADM-REP-01 / AUD-01** | CSV Order Report Export & Audit Logs | `/admin` | Implemented (`AuditLog`, CSV export) | Tested |
| **BR-01..BR-11** | Server Totals, Atomic Stock, Price Snapshots, RBAC | API Layer | Implemented (`prisma.$transaction`) | Tested |

## Open Decisions & External Integrations
- Unconfigured external providers (Payment Gateway, OTP SMS, Live AGMARKNET Feed, External Map Tiles, SMTP/WhatsApp) operate in documented `SANDBOX_FALLBACK` mode via [integrations.ts](file:///c:/Users/jency/Farmora/src/lib/integrations.ts) and [.env.example](file:///c:/Users/jency/Farmora/.env.example).
