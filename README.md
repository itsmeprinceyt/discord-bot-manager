# Games Manager Pro

A comprehensive dashboard application for managing multiple gaming accounts and their bots, built with Next.js. Create and manage bot accounts, track balances across currencies, record crosstrades and currency crosstrades, analyze income with rich charts, keep notes and review admin activity — all in one fast, glass-styled interface.

## Features

### Dashboard & Overview

- Overview Dashboard - Total accounts, total trades and recent activity at a glance
- Vote All - Trigger voting for every active bot in one click
- Custom Vote - Pick specific accounts and bots to vote, with synced "last voted" state and blacklisted accounts excluded
- Recent Activity Feed - Latest actions performed by the account owner
- Live User Count - Public stats badge showing how many users are onboard

### Account Management

- Multi-Account Workspace - Create and manage multiple game accounts, each with its own UID
- Account Hub Page - View account details, bots, balances and quick links to every account tool
- Bot Management - Configure bots per account with currency, vote links and vote cooldown rules (normal and weekend days)
- Blacklist Awareness - Bots and accounts blacklisted by an admin are flagged, hidden from balance views and rejected by APIs
- Search & Filtering - Debounced account search with expandable account cards showing bot summaries
- Edit & Delete - Rename accounts, update UIDs and remove accounts with confirmation

### Wallet & Finance

- Balance Tracking - Monitor balances per bot across currency types (Tickets, Jade, Wist, etc.) with currency-aware colors
- Single Balance Edit - Update one bot balance at a time
- Bulk Edit Balances - Update every bot balance of a single account simultaneously
- Mass Update - From Manage Accounts, open a full-screen popup listing every account with its bots and save all balances in a single database transaction, so either every account updates or none of them change
- Manual Vote - Add the daily vote reward to an individual bot and refresh its balance
- Vote Cooldown Timers - Countdowns based on each bot's configured voting schedule
- Wallet Caching - Wallet snapshots cached in Redis and invalidated on writes for fast loads

### Crosstrade Management

- Crosstrade Entry - Record trades with buyer, seller, currency bought/sold, amount, payment method, status and notes
- Buyer Suggestions - Autocomplete buyer names and details from previous trades
- Conversion Rate Tracking - Store and reuse the last conversion rate and payment reference
- Transaction Details - Optional transaction ID and sold currency amount saved with each trade
- Trade Editing - Update existing crosstrades, including the sold currency amount when correcting a trade
- Currency Crosstrade - Separate flow for currency-to-currency trades with cross-account counterpart selection
- Crosstrade Logs - Review all crosstrades and currency crosstrades across accounts in dedicated log pages

### Analytics & Reporting

- Interactive Charts - Visualize your data with smooth area charts and custom SVG chart components
- Multi-Period Reports - Daily, monthly, yearly and lifetime income views in one place
- Lifetime Earnings Graph - Long histories automatically switch between monthly and yearly buckets
- Distribution Breakdowns - Toggle between account-wise and currency-wise distribution
- Detailed Trade Lists - Day-grouped trades with running totals for the selected month
- Export Functionality - Export reports and analytics data to Excel
- Per-Account Analytics - The same reporting experience scoped to a single account
- Crosstrade Log Pages - Dedicated logs for crosstrade and currency crosstrade history

### Suggestions & Productivity

- Suggestions - An overview of accounts and their bots sorted by last crosstrade, last currency crosstrade or balance
- Suggestion Filters - Filter by bot type and minimum balance, with collapsible filters and persisted preferences in localStorage
- Countdown Timers - See how long since each bot was last traded with live relative timers
- My Notes - Personal markdown notes in a masonry grid with drag-to-reorder, autosave every few seconds, character counters, relative timestamps and a distraction-free editor modal
- Help & Support - Built-in contact page

### Administration

- Admin Dashboard - Platform-wide statistics including total users and recent activity
- User Management - Paginated list of users with their bot stats, expandable account details, and ban/unban actions
- Bot Management - Create platform bots with currency, vote links, and normal/weekend cooldown days; edit existing bots from a popup
- Audit Logs - Searchable, filterable history of every user and system action with action-type filters, date range filters, pagination, and expandable metadata
- Reset Password - Administrators can reset a user password, which revokes all active sessions for that user
- Role-Aware Routing - Admins land on `/choose` to pick the admin or user area; non-admins go straight to their dashboard

### Security

- Password Hashing - Secure password storage with bcryptjs
- Session Management - Secure session handling with NextAuth and JWT sessions
- Multi-Device Sessions - Session records are tracked individually per device (user agent, IP, last seen) and revoked immediately on logout, password change or admin reset
- Login Cooldown - 5 failed password attempts lock the account for 24 hours with a live countdown message on the login page
- Route Protection - Central request guard protects `/dashboard` and `/admin` pages and APIs, enforcing admin-only access and returning JSON 401/403 for API routes
- Rate Limiting - IP-based rate limiting backed by Redis Lua scripts, with proxy-aware IP detection, request fingerprinting, path exclusions, configurable limits and temporary blocks
- Banned User Gate - Banned users are blocked at the API layer
- Username Availability Check - Live, debounced username check during registration
- Audit Logging - Mutating actions are recorded with the actor, target, description and metadata

### UI & Experience

- Light & Dark Theme - Theme toggle with a pre-paint script so the saved theme applies without a flash; all custom surfaces adapt to light mode
- Glass Design System - Reusable glass surfaces (`glass`, `glass-card`, `glass-nav`, `glass-sidebar`, `glass-pill`, `glass-active`, `glass-menu`) with blur, subtle gradients, edge highlights and a blue glass active sidebar tile
- Responsive Sidebar - Collapsible desktop rail with portal-based tooltips and a mobile drawer with backdrop and scrollbar styling
- Animated Feedback - Motion animations, loading skeletons, full-screen loader, and toast notifications
- Debounced Search - Smoothed search inputs across accounts and audit logs
- SEO Ready - Rich metadata, Open Graph and Twitter cards, canonical URL, and icons
- Vercel Observability - Vercel Analytics and Speed Insights

### Performance & Caching

- Redis Caching - Dashboard, analytics logs, crosstrade logs, currency crosstrade logs, suggestions/wallet info, notes and public stats are cached with TTLs
- Cache Invalidation - Per-user invalidation utilities keep caches fresh after mutations
- Database Migrations - Timestamped SQL migrations applied automatically on server start
- Index Management - Dedicated index creation/drop definitions keep query paths indexed
- Heartbeat Endpoint - `/api/heartbeat` pings MySQL and Redis connections and tracks homepage heartbeat sessions
- Connection Pooling - Shared MySQL connection pool for all queries

## Technology Stack

### Core Framework

- Next.js 16 (App Router) - React framework with server routes and proxy request guard
- React 19 - UI library
- TypeScript 5 - Type safety and better developer experience

### Database & Caching

- MySQL2 - Primary database for users, game accounts, bots, wallets, crosstrades, notes and audit logs
- Upstash Redis - Caching, rate limiting and public stats

### Authentication

- NextAuth.js v4 - Credentials authentication with JWT sessions
- bcryptjs - Password hashing

### UI Components & Styling

- Tailwind CSS 4 - Utility-first CSS framework with custom glass theme in `globals.css`
- Motion / Framer Motion - Smooth animations
- Lucide React - Icon set
- Recharts - Composable charting library plus custom SVG charts
- react-hot-toast - Toast notifications

### Utilities

- Axios - HTTP client for API requests
- ExcelJS - Excel report export
- UUID - Unique identifier generation
- Vercel Analytics & Speed Insights - Usage and performance monitoring

## Project Structure

```text
scripts/
  dev-clean.mjs       Stop running dev servers, clear .next, start fresh dev server
src/
  app/
    (components)/     Shared UI (Sidebar, Balance modals, Analytics, Crosstrade, Charts, ...)
    admin/            Admin area (dashboard, users, bots, audit logs, reset password)
    dashboard/        User area (accounts, wallet, crosstrades, analytics, suggestions, notes, ...)
    api/              Route handlers for every feature
    globals.css       Glass design system, light theme mapping, scrollbars
  hooks/              Custom React hooks (sidebar state, heartbeat, element width)
  lib/
    Database/         Connection pool, migrations runner, index definitions and SQL dumps
    Redis/            Upstash client and rate limiter
  types/              Shared DTOs and types
  utils/              Validators, CSS helpers, Redis keys, audit logger, auth session utils
  proxy.ts            Route protection and rate-limit request guard
```

## Installation

Clone the repository

```bash
git clone https://github.com/yourusername/games-manager-pro.git
cd games-manager-pro
```

Install dependencies

```bash
npm install
```

Configure the required services (MySQL database, Upstash Redis and NextAuth) in your local setup before starting the app. Database migrations are applied automatically on server start. See `src/lib/Database/README.md` for adding migrations and `src/lib/Database/Index/README.md` for index definitions.

Start the development server

```bash
npm run dev
```

### Available Scripts

- `npm run dev` - Start development server with hot reload
- `npm run dev:clean` - Stop any running dev server for this project, delete the `.next` cache, then start `npm run dev`
- `npm run build` - Build the application for production
- `npm run start` - Start the production server
- `npm run lint` - Run ESLint for code linting

### Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## Links

1. Website: https://games-manager-pro.vercel.app/
2. YouTube Video: https://youtu.be/eDXwfjrHNUI
