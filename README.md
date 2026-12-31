<div align="center">

<img src="docs/logo.svg" alt="GrandFeast logo" width="96" height="96" />

# GrandFeast

### Feasts worth gathering for, without the haggling.

**A catering service management platform for Bangladesh** — fixed per-guest
prices, full menus up front, and payment only after your event is completed.

[![Live Demo](https://img.shields.io/badge/🌐_Live_Demo-grandfeast--catering.vercel.app-17452f?style=for-the-badge)](https://grandfeast-catering.vercel.app)
[![Server Repo](https://img.shields.io/badge/🖥️_API_Server-GrandFeast--Server-ecd9ae?style=for-the-badge&labelColor=17452f)](https://github.com/delusionalSpringTail/GrandFeast-Server)

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-149eca?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-38bdf8?style=flat-square&logo=tailwindcss&logoColor=white)
![Better Auth](https://img.shields.io/badge/Better_Auth-JWT_%2B_JWKS-17452f?style=flat-square)
![Stripe](https://img.shields.io/badge/Stripe-Checkout-635bff?style=flat-square&logo=stripe&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47a248?style=flat-square&logo=mongodb&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)

<img src="docs/screenshots/home.jpg" alt="GrandFeast home page" width="100%" />

</div>

---

## ✨ Why GrandFeast?

Booking catering in Bangladesh usually means phone calls, vague quotations, and
haggling. GrandFeast replaces that with a transparent marketplace:

- 💰 **Fixed, honest pricing** — every package shows its per-guest price up
  front. The total you see (`pricePerGuest × guestCount`) is the total you
  pay, computed and verified on the server. No negotiation, no surprises.
- 🎉 **Pay after the event** — no advance, no partial payments. You pay in
  full online via Stripe only once your event is marked **Completed**.
- 🍽️ **Full menus before you book** — every package lists its dishes by
  course (Starter / Main / Dessert / Drink / Side) with dietary labels
  (halal, vegetarian, and more).
- ✅ **Verified managers** — catering partners are approved by the admin
  team, and every booking is tracked on the platform end to end.
- 🤖 **GrandFeast Assistant** — an AI chat widget grounded in the live
  package catalog. It recommends real packages with real prices and links —
  it never invents a dish or a number.
- ⭐ **Reviews & testimonials** — customers review completed events; the
  best ones surface on the home page and package pages.

## 📸 Screenshots

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/packages.jpg" alt="Package catalog with search and filters" width="100%" />
      <p align="center"><b>Package catalog</b> — backend search, category &amp; price filters, sorting, pagination</p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/package-detail.jpg" alt="Package detail with menu and booking card" width="100%" />
      <p align="center"><b>Package detail</b> — full menu by course, reviews, live fixed-price total</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/about.jpg" alt="About GrandFeast page" width="100%" />
      <p align="center"><b>About</b> — the story and the promise</p>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/home-mobile.jpg" alt="GrandFeast on mobile" width="240" />
      <p align="center"><b>Mobile-first</b> — fully responsive at 390px and below</p>
    </td>
  </tr>
</table>

## 🧭 How it works

1. **Browse** — explore packages by category (Wedding, Corporate, Birthday,
   Outdoor, Family Gathering, Religious), search, filter by price, sort.
2. **Book** — pick a date, venue, and guest count. The price is fixed; the
   server snapshots the package so later edits never change your booking.
3. **Manager confirms** — the catering manager accepts or rejects the
   request. Prices never change in this step.
4. **Event day** — status moves forward only:
   `Confirmed → Preparation → In Progress → Completed`.
5. **Pay & review** — after completion, pay in full with Stripe Checkout and
   leave a review for future hosts.

## 👥 Roles & dashboards

Everyone signs up as a **customer**. Manager access is requested from the
dashboard and approved by an admin; admins are promoted in the database.

| Role | Workspace | Highlights |
| --- | --- | --- |
| 🛡️ **Admin** | `/dashboard/admin` | Aggregation analytics (monthly revenue, bookings per manager, popular packages, awaiting payment), managers & access requests, customers (role change, block), packages & categories, all bookings incl. flagged reports, transactions monitor |
| 👨‍🍳 **Manager** | `/dashboard/manager` | Revenue / successful-transactions / awaiting-payment analytics, own packages CRUD with menu builder, accept/reject requests, forward-only event stepper, payments, business + personal profile |
| 🎈 **Customer** | `/dashboard/user` | Overview analytics, explore packages, my bookings with live event progress, cancel pending requests, **Pay in Full** after completion, payment history, reviews, profile & account settings |

Public routes: `/` (dynamic home) · `/packages` · `/packages/[id]` ·
`/about` · `/contact` · `/login` · `/register`

## 🛠️ Tech stack

| Layer | Technology |
| --- | --- |
| Framework | **Next.js 16** (App Router, RSC) + **React 19** + **TypeScript** |
| Styling | **Tailwind CSS 4**, shadcn/ui (Base UI), lucide-react, framer-motion, sonner toasts |
| Auth | **Better Auth** — email/password + Google, JWT plugin with JWKS, role-based access, blocked-account enforcement |
| Data | **MongoDB** (auth + platform data, db `grandFeast`) |
| API | Companion **[grandfeast-server](https://github.com/delusionalSpringTail/GrandFeast-Server)** — Express + MongoDB + Stripe |
| Payments | **Stripe Checkout** — single full payment after event completion, server-verified |
| AI | GrandFeast Assistant via the server's Gemini endpoint, grounded in live catalog data |
| Uploads | imgbb for profile photos |
| Hosting | **Vercel** (client + server as separate projects) |

## 🏗️ Architecture

```mermaid
flowchart LR
    subgraph Client["grandfeast-client · Next.js 16"]
        UI["Public site + role dashboards"]
        Auth["Better Auth<br/>email · Google · JWT plugin"]
    end
    subgraph Server["grandfeast-server · Express"]
        API["REST API<br/>packages · bookings · payments<br/>reviews · analytics · AI"]
        JWKS["JWKS verification<br/>+ role / block re-read"]
    end
    DB[("MongoDB<br/>grandFeast")]
    Stripe["Stripe Checkout"]
    Gemini["Gemini"]

    UI -->|"Bearer JWT"| API
    Auth -->|"publishes /api/auth/jwks"| JWKS
    JWKS --> API
    Auth --> DB
    API --> DB
    API --> Stripe
    API --> Gemini
```

The client never talks to the database for platform data — every package,
booking, payment, and chart comes from the Express API. The API verifies the
Better Auth JWT against the client's JWKS endpoint, then re-reads the user's
role and blocked status from MongoDB on every request, so permission changes
apply instantly.

## 🚀 Getting started

> Prerequisites: Node.js 20+, a MongoDB database, and the
> [grandfeast-server](https://github.com/delusionalSpringTail/GrandFeast-Server)
> running (locally or deployed).

```bash
git clone https://github.com/delusionalSpringTail/GrandFeast.git
cd GrandFeast
npm install
# create .env with the variables listed below
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

Names only — values live in `.env` locally and in Vercel project settings in
production. **Never commit real values.**

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string (db `grandFeast`) |
| `BETTER_AUTH_SECRET` | Better Auth signing secret |
| `BETTER_AUTH_URL` | Public URL of this client |
| `GOOGLE_CLIENT_ID` | Google sign-in |
| `GOOGLE_CLIENT_SECRET` | Google sign-in |
| `NEXT_PUBLIC_API_BASE_URL` | Deployed `grandfeast-server` base URL |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe publishable key (the secret key lives only on the server) |
| `NEXT_PUBLIC_IMGBB_API_KEY` | Profile photo uploads |

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |

## 📁 Project structure

```text
src/
├── app/
│   ├── page.tsx              # Dynamic home (featured, categories, testimonials)
│   ├── packages/             # Catalog + [id] detail & booking form
│   ├── about/ · contact/     # Public pages
│   ├── (auth)/               # Standalone login / register
│   └── dashboard/
│       ├── admin/            # Overview, managers, customers, catalogue, operations
│       ├── manager/          # Overview, packages, requests, events, payments
│       └── user/             # Overview, bookings, payments, reviews
├── components/
│   ├── navbar/ · footer/     # Site chrome (sliding active pill, socials)
│   ├── home/ · packages/     # Landing + catalog building blocks
│   ├── dashboard/            # Shell, sidebar, charts, tables per role
│   ├── ai/                   # GrandFeast Assistant chat widget
│   └── ui/                   # shadcn/ui primitives
├── lib/
│   ├── auth.ts               # Better Auth server config (roles, JWT, blocking)
│   ├── auth-client.ts        # Better Auth client + JWT client
│   ├── api-client.ts         # Typed API client (Bearer JWT, envelope parsing)
│   └── dashboard/            # Dashboard types, formatting, API hooks
└── proxy.ts                  # Dashboard route guard
docs/
├── logo.svg
└── screenshots/              # Live-site screenshots used in this README
```

## 🎓 Assignment challenges

Built for **Assignment-10 (CAT_0015)** — all three challenges implemented:

| Challenge | Status | Where |
| --- | --- | --- |
| **1 — Backend search, filter, sort & pagination** | ✅ | `GET /api/packages` (search, category, price range, `price_asc`/`price_desc`/`newest`, page/limit) driving the `/packages` catalog |
| **2 — Better Auth JWT + JWKS on Express** | ✅ | JWT plugin here, `createRemoteJWKSet` verification + RBAC middleware on the server |
| **3 — MongoDB aggregation pipelines** | ✅ | `$match/$group/$lookup/$facet` analytics for admin, manager, and customer overviews |

## ☁️ Deployment

Deployed on **Vercel** as two projects from two repos:

- **Client** (this repo) → [grandfeast-catering.vercel.app](https://grandfeast-catering.vercel.app)
- **Server** ([GrandFeast-Server](https://github.com/delusionalSpringTail/GrandFeast-Server)) → Express API

After changing environment variables in Vercel, redeploy the project —
`NEXT_PUBLIC_*` values are baked in at build time. Pushing to `main`
redeploys automatically.

## 📜 License

This project was built as a course assignment. All rights reserved by the
author — please ask before reusing the code or branding.

<div align="center">

**GrandFeast** · Catering & events · Dhaka, Bangladesh

*Fixed prices. Composed menus. Payment only after the feast.*

</div>
