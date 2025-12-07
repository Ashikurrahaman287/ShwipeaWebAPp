# Shwipea Business Manager

## Overview

Shwipea Business Manager is a production-grade, all-in-one Business Management ERP & POS system designed for daily business operations. The application combines inventory management, point-of-sale functionality, expense tracking, investor capital management, and comprehensive business analytics into a single, productivity-focused platform.

**Key Capabilities:**
- Multi-module business management (Dashboard, POS, Inventory, Expenses, Investors)
- Role-based access control (Admin and Moderator roles)
- Bilingual support (English and Bengali)
- Real-time barcode scanning and thermal receipt printing
- WhatsApp invoice sharing integration
- Responsive design optimized for desktop and mobile POS workflows

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Technology Stack:**
- **Framework:** React 18 with TypeScript, bundled via Vite
- **UI Component Library:** Shadcn/ui (built on Radix UI primitives)
- **Styling:** Tailwind CSS with custom design system
- **State Management:** TanStack Query (React Query) for server state caching
- **Form Handling:** React Hook Form with Zod validation
- **Routing:** Wouter (lightweight client-side routing)
- **Charts:** Recharts for data visualization

**Design Philosophy:**
The application follows a "productivity-first" design approach inspired by Linear, Notion, and Shopify POS. Every pixel serves a functional purpose, maximizing data visibility and workflow efficiency. The design prioritizes information density over aesthetics, with a focus on fast data entry and minimal navigation friction.

**Layout Structure:**
- Fixed sidebar navigation (collapsible on mobile)
- Responsive grid systems optimized per module (dashboard metrics, product cards, POS split-view)
- Typography system using Inter for UI and JetBrains Mono for transactional data
- Comprehensive skeleton loaders to handle data latency gracefully

**Key Frontend Patterns:**
- Context-based authentication with JWT token storage
- Language context for i18n (English/Bengali switching)
- Theme context for light/dark mode
- Protected route wrapper with feature-level permissions
- Optimistic UI updates with React Query mutation callbacks

### Backend Architecture

**Technology Stack:**
- **Runtime:** Node.js with Express.js (TypeScript)
- **Database:** Google Sheets as primary data store via `google-spreadsheet` npm package
- **Authentication:** JWT-based session management with bcrypt password hashing
- **Caching:** In-memory cache (node-cache) to prevent Google Sheets API rate limiting

**Data Layer Design:**
Google Sheets serves as the database, with each worksheet tab representing a relational table:
- **Users:** User accounts with role-based permissions
- **Products:** Inventory catalog with SKU, pricing, stock levels, and barcode data
- **Sales & SaleItems:** Transaction headers and line items (normalized structure)
- **Expenses:** Business expense records with categorization
- **Investors & Capital:** Investor profiles and capital transaction ledger

**API Architecture:**
RESTful endpoints organized by domain:
- `/api/auth/*` - Login and session management
- `/api/products/*` - Inventory CRUD operations
- `/api/sales/*` - POS transaction processing
- `/api/expenses/*` - Expense tracking
- `/api/investors/*` - Investor and capital management
- `/api/dashboard/metrics` - Aggregated business analytics

**Caching Strategy:**
Server-side caching is critical due to Google Sheets API latency and rate limits. The cache layer:
- Stores frequently accessed data (products, sales) with configurable TTL (default 5 minutes)
- Invalidates cache patterns on mutations (e.g., creating a sale invalidates sales cache)
- Provides instant UI responses by serving cached data while background requests refresh

**Authentication & Authorization:**
- JWT tokens issued on login, stored in localStorage on client
- Middleware validates tokens on protected routes
- Role-based access control with two tiers:
  - **Admin:** Full access to all modules
  - **Moderator:** Limited to dashboard, POS, inventory, and expenses

### Build & Deployment

**Build Process:**
- Vite bundles the React frontend into static assets
- esbuild compiles the TypeScript backend into a single `dist/index.cjs` file
- Server dependencies are bundled (allowlist strategy) to reduce filesystem overhead and improve cold start times

**Production Server:**
Express serves both the API and the pre-built frontend as static files, with a fallback route for client-side routing.

**Development Setup:**
- Vite dev server with HMR for frontend
- TSX for hot-reload backend development
- Replit-specific plugins for runtime error overlay and cartographer integration

## External Dependencies

### Third-Party Services

**Google Sheets API:**
- **Purpose:** Primary database storage
- **Authentication Method:** OAuth2 with refresh token credentials
- **Environment Variables Required:**
  - `GOOGLE_SHEET_ID` - Target spreadsheet ID
  - `GOOGLE_CLIENT_ID` - OAuth2 client ID
  - `GOOGLE_CLIENT_SECRET` - OAuth2 client secret
  - `GOOGLE_REFRESH_TOKEN` - OAuth2 refresh token for persistent access

**WhatsApp Business API:**
- **Purpose:** Invoice sharing functionality
- **Integration:** URL-based deep linking (`wa.me` links) with pre-populated invoice text
- **Implementation:** Client-side link generation, no server-side integration

**Barcode Scanning:**
- **Library:** html5-qrcode
- **Capabilities:** Camera-based barcode/QR code scanning for product lookup in POS

### UI Component Libraries

**Radix UI Primitives:** Provides accessible, unstyled component foundations (dialogs, dropdowns, tooltips, etc.) that Shadcn/ui builds upon

**Recharts:** Declarative charting library for dashboard visualizations (bar charts, pie charts for revenue/expense analytics)

### Database Schema Assumptions

The application expects Google Sheets to have specific tabs with predefined headers. The backend automatically validates and creates these if missing:

- `Users`: id, username, password_hash, role, created_at
- `Products`: sku, name, category, brand, buy_price, sell_price, stock_qty, reorder_level, unit, image_url, barcode
- `Sales`: invoice_no, date, customer_name, subtotal, discount, tax, grand_total, payment_method, due_amount, created_by
- `SaleItems`: invoice_no, sku, product_name, quantity, unit_price, total
- `Expenses`: id, date, category, description, amount, created_by
- `Investors`: id, name, phone, email, total_invested
- `Capital`: id, investor_id, date, amount, type, note

### Key NPM Dependencies

**Runtime:**
- `express` - Web server framework
- `google-spreadsheet` / `googleapis` - Google Sheets integration
- `bcryptjs` - Password hashing
- `jsonwebtoken` - JWT authentication
- `node-cache` - In-memory caching
- `drizzle-orm` - Type-safe database queries (configured for potential PostgreSQL migration)

**Frontend:**
- `@tanstack/react-query` - Server state management
- `react-hook-form` - Form state management
- `zod` - Schema validation
- `date-fns` - Date manipulation
- `html5-qrcode` - Barcode scanning
- `recharts` - Data visualization