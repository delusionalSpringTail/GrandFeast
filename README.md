# GrandFeast — Catering Service Management Platform

GrandFeast connects customers with catering managers for weddings, corporate
events, birthdays, and gatherings. Customers browse fixed-price catering
packages, request a booking, track their event, and pay in full online only
after the event is completed. Managers publish packages with embedded menus
and run their events; admins moderate the whole platform.

**Live URL:** _add the deployed Vercel URL here_

## Key features

- **Public site** — dynamic home (featured packages, categories,
  testimonials), `/packages` catalog with backend search / category + price
  filters / sort / pagination, package details with full menu and reviews,
  About and Contact pages, footer with newsletter UI.
- **Auth & roles** — Better Auth (email/password + Google) with JWT plugin;
  roles `user` / `manager` / `admin`, manager-access requests, blocked-account
  enforcement. Everyone signs up as `user`; admins are promoted in the
  database (no demo credentials are stored in this repo).
- **Customer dashboard** — overview analytics, explore packages, my bookings
  with live event progress, cancel pending requests, Stripe **Pay in Full**
  after completion, payment history, review submission, profile.
- **Manager dashboard** — revenue / successful-transactions /
  awaiting-payment analytics, own packages CRUD with embedded menu-item
  builder, accept/reject booking requests (fixed prices, no negotiation),
  forward-only event status (`Confirmed → Preparation → In Progress →
  Completed`), payments, business + personal profile.
- **Admin dashboard** — aggregation charts (monthly revenue, status
  distribution, bookings per manager, popular packages, awaiting payment),
  managers + access requests, customers (role change, block), packages
  visibility, categories CRUD, all bookings incl. reported/flagged,
  transactions monitor.
- **GrandFeast Assistant** — floating AI chat grounded in live database
  packages (never invents prices), with clickable recommendations. Requires
  the server-side Gemini key; shows a friendly notice until configured.
- **Payments** — Stripe Checkout, single full payment after event completion,
  amount always taken from the database booking total, verified server-side
  (webhook + session verification). No advance or partial payments.

## Tech stack

- Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4
- shadcn/ui (Base UI), lucide-react, sonner toasts, framer-motion
- Better Auth + MongoDB (auth data), imgbb for profile photo uploads
- Companion API: `grandfeast-server` (Express + MongoDB + Stripe), called
  with a Better Auth JWT (`Authorization: Bearer …`)

## Getting started

```bash
npm install
npm run dev
```

Create `.env` with these variable **names** (values are never committed):

| Variable | Purpose |
| --- | --- |
| `BETTER_AUTH_SECRET` | Better Auth signing secret |
| `BETTER_AUTH_URL` | Public URL of this client |
| `MONGODB_URI` | MongoDB connection string (db `grandFeast`) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google sign-in |
| `NEXT_PUBLIC_API_BASE_URL` | Deployed `grandfeast-server` base URL |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe publishable key |
| `STRIPE_SECRET_KEY` | Stripe secret key |
| `NEXT_PUBLIC_IMGBB_API_URL` / `NEXT_PUBLIC_IMGBB_API_KEY` | Profile photo uploads |

## Scripts

- `npm run dev` — development server
- `npm run build` — production build
- `npm run start` — serve the production build
- `npm run lint` — ESLint

## Business rules

- Package prices are **fixed** — totals are `pricePerGuest × guestCount`,
  computed and verified on the server; there is no negotiation or quotation
  flow.
- Payment unlocks only when a booking is `Completed` and unpaid, and is a
  single full transaction.
- Event status moves strictly forward; managers can never mark a booking
  paid.
