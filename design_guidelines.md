# Shwipea Business Manager - Design Guidelines

## Design Approach: Productivity-First Application Design

**Selected Framework:** Modern Enterprise Design System approach, drawing from Linear's clarity, Notion's information density, and Shopify POS's efficiency. Using Shadcn/ui component library as the foundation ensures consistency and accessibility.

**Core Principle:** Maximize data visibility and workflow efficiency. Every pixel serves a functional purpose - this is a tool for daily business operations, not a marketing site.

---

## Typography System

**Font Families:**
- Primary: Inter (via Google Fonts) - excellent for UI, supports Bengali characters
- Monospace: JetBrains Mono - for SKUs, invoice numbers, monetary values

**Type Scale:**
- Headings: text-2xl (Dashboard titles), text-xl (Section headers), text-lg (Card titles)
- Body: text-base (Default content), text-sm (Table cells, labels, metadata)
- Captions: text-xs (Helper text, timestamps, badges)
- Invoice/Receipt: text-sm for items, text-base for totals (thermal print optimization)

**Weights:** 
- Regular (400) for body text
- Medium (500) for labels and subheadings  
- Semibold (600) for primary headings and CTAs
- Bold (700) for dashboard metrics and totals

**Bilingual Considerations:** Ensure adequate line-height (leading-relaxed) for Bengali script readability

---

## Layout System

**Spacing Primitives:** Use Tailwind units of 2, 4, 6, and 8 for consistency
- Component padding: p-4, p-6
- Section spacing: gap-4, gap-6, gap-8  
- Margins: m-2, m-4 for tight groupings
- Page containers: p-6 to p-8

**Grid System:**
- Dashboard: 3-4 column metric cards (grid-cols-1 md:grid-cols-2 lg:grid-cols-4)
- Product inventory: 3-column responsive grid for product cards
- POS layout: 2-column split (60% cart/items, 40% checkout panel)
- Forms: Single column max-w-2xl for focused data entry

**Sidebar Navigation:** 
- Fixed left sidebar (w-64) with collapsible option on mobile
- Icon + label pattern for main modules (Dashboard, POS, Inventory, Expenses, Investors)
- Role-based visibility (Admin sees all, Moderator limited)

---

## Component Library

### Navigation & Structure
- **App Shell:** Fixed sidebar + top header with user profile, language toggle (EN/BN), notifications
- **Breadcrumbs:** Show current location path for deep navigation (Dashboard > Sales > Invoice #123)
- **Tabs:** For switching between related views (All Products / Low Stock / Categories)

### Data Display
- **Metric Cards:** Large number display (text-3xl font-bold) with label and trend indicator (↑/↓ icon + percentage)
- **Tables:** Dense, striped rows with sticky headers, sortable columns, row actions (Edit/Delete icons)
- **Charts (Recharts):** Bar charts for monthly trends, pie charts for distribution (products, investor ownership), line charts for profit trends
- **Badges:** For stock status (In Stock/Low Stock/Out), payment status (Paid/Due), user roles

### Forms & Input
- **Search Bars:** Prominent placement with keyboard shortcut hint, barcode scanner auto-focus
- **Form Layouts:** Consistent label-above-input pattern, clear validation states (red border + error text)
- **Dropdowns:** Shadcn Select component for categories, payment methods, customer selection
- **Number Inputs:** Steppers for quantity adjustment, formatted currency inputs (৳ symbol for Bengali, $ for English)

### POS-Specific Components
- **Cart Item List:** Each item shows thumbnail, name, SKU, quantity controls (+/-), unit price, subtotal
- **Checkout Panel:** Running totals (Subtotal, Discount, Tax, Grand Total) with large text-2xl for final amount
- **Payment Methods:** Radio buttons or pill toggles (Cash/Card/UPI/Credit)
- **Barcode Scanner Input:** Full-width search with camera icon button for mobile scanning

### Feedback & States
- **Skeleton Loaders:** Shimmer effect matching component shapes (card skeletons, table row skeletons)
- **Toast Notifications:** Shadcn toast component for success/error messages (top-right placement)
- **Error States:** Inline field validation, full-page error boundaries with retry action
- **Empty States:** Friendly illustrations + "Add First Product" CTA when no data exists

### Thermal Print Template (80mm)
- **Layout:** Single column, no padding on sides, monospace font for alignment
- **Content Structure:** 
  - Shop name/logo (text-center, text-lg font-bold)
  - Invoice # and date (text-sm)
  - Item table (aligned columns using monospace)
  - Totals (right-aligned, text-base)
  - Footer text (Thank you message, text-xs text-center)
- **Print CSS:** `@media print` removes all UI chrome, forces black text, white background

### Investor & Profit Module
- **Ledger Table:** Chronological entries with investor name, date, amount, type (deposit/withdraw)
- **Ownership Chart:** Pie chart showing capital contribution percentages
- **Profit Calculator Display:** Formula breakdown showing (Revenue - COGS - Expenses = Net Profit)

---

## Interaction Patterns

**Primary Actions:** 
- Full-width buttons in forms (Add Product, Complete Sale)
- Prominent CTAs use Shadcn Button with default variant

**Secondary Actions:**
- Ghost/outline buttons for cancel, back, alternative options
- Icon-only buttons for table actions (Edit, Delete, View)

**Keyboard Shortcuts:**
- `/` to focus search (global)
- `Ctrl+K` for command palette (quick navigation)
- `Enter` in barcode field auto-adds to cart

**Barcode Scanning:**
- USB scanner acts as keyboard input - auto-submit on detection
- Mobile camera scanning via html5-qrcode library with viewfinder overlay

**WhatsApp Integration:**
- Button appears after successful checkout
- Icon + "Send Invoice via WhatsApp" label
- Opens wa.me link in new tab with pre-formatted message

---

## Responsive Behavior

**Desktop (lg: 1024px+):** Full sidebar, multi-column layouts, expanded tables
**Tablet (md: 768px):** Collapsible sidebar, 2-column grids, horizontal scrollable tables
**Mobile (base):** Bottom navigation bar, single column, stacked forms, card-based product lists

**POS Optimization:** Tablet landscape mode (iPad-sized) is primary POS target - ensure cart and checkout panel both visible

---

## Data Density & Clarity

**Dashboard:** 4 metric cards across top, 2-column chart layout below (Sales vs Expenses bar chart left, Top Products pie chart right)
**Inventory Table:** Show SKU, Name, Category, Stock, Reorder Level, Actions in single view - use pagination (50 items/page)
**Sales History:** Condensed table with expandable rows for sale items detail
**Expense Tracking:** Calendar-based entry with daily total summaries

---

## Accessibility & Localization

- All interactive elements meet WCAG AA contrast ratios
- Form labels always present and associated with inputs
- Language toggle switches all UI text (maintain separate translation object)
- Bengali numerals option for invoice display (১২৩ vs 123)
- Focus indicators visible on all keyboard-navigable elements

---

## Production Polish

- Smooth page transitions (fade-in on route change)
- Optimistic UI updates (add to cart immediately, sync to Sheets in background)
- Inline validation (check SKU uniqueness as user types)
- Confirmation modals for destructive actions (Delete Product, Clear Cart)
- Auto-save drafts for incomplete sales/expense entries