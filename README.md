<p align="center">
  <img src="docs/banner.png" alt="Aqar · عقار — Every enquiry gets an answer. The Arabic-first CRM for Egyptian real-estate brokerages." width="100%">
</p>

<h1 align="center">Aqar · عقار</h1>

<p align="center">
  <b>The Arabic-first CRM for Egyptian real-estate brokerages.</b><br>
  Listings, leads, WhatsApp follow-up, viewings and the deal pipeline — in Arabic and English, light and dark.
</p>

<p align="center">
  <a href="https://hassanosamaelnesr.github.io/aqar-realestate-crm/"><b>▶ Live demo</b></a> ·
  <a href="https://hassanosamaelnesr.github.io/aqar-realestate-crm/listings">Public listings portal</a> ·
  <a href="DESIGN.md">Design system</a> ·
  <a href="PRODUCT.md">Product brief</a>
</p>

<p align="center">
  <img alt="Angular 20" src="https://img.shields.io/badge/Angular-20-4f5e48">
  <img alt="Node + Express" src="https://img.shields.io/badge/API-Express%205-4f5e48">
  <img alt="MongoDB" src="https://img.shields.io/badge/DB-MongoDB-4f5e48">
  <img alt="Tailwind 4" src="https://img.shields.io/badge/Tailwind-4-4f5e48">
  <img alt="RTL" src="https://img.shields.io/badge/RTL-Arabic%20%2B%20English-4f5e48">
  <img alt="License MIT" src="https://img.shields.io/badge/license-MIT-4f5e48">
</p>

## Demo login

| Role | Email | Password | Sees |
|------|-------|----------|------|
| Owner (admin) | `demo@demo.com` | `demo1234` | Whole brokerage, team, settings |
| Agent | `agent@demo.com` | `demo1234` | Only their own leads and viewings |

The GitHub Pages demo runs entirely in your browser on realistic seeded data (no backend needed);
changes persist in `localStorage` and can be reset from **Settings → Reset demo data**.
Try it end to end: send an enquiry from the [public listings page](https://hassanosamaelnesr.github.io/aqar-realestate-crm/listings),
then sign in — the lead is already in **Leads**, assigned to the listing's agent.

<p align="center"><img src="docs/flow.gif" alt="Main flow: moving a lead through the pipeline on the landing page, signing in, dragging a lead between stages, opening the lead, and switching to Arabic" width="860"></p>

## Screenshots

| Desktop · light · English | Desktop · dark · العربية |
|---|---|
| ![Landing page](docs/screenshots/landing-desktop-light-en.png) | ![Landing page in Arabic, dark](docs/screenshots/landing-desktop-dark-ar.png) |
| ![Overview dashboard](docs/screenshots/overview-desktop-light-en.png) | ![Overview dashboard in Arabic, dark](docs/screenshots/overview-desktop-dark-ar.png) |
| ![Deal pipeline](docs/screenshots/pipeline-desktop-light-en.png) | ![Lead detail drawer, dark](docs/screenshots/lead-desktop-dark-en.png) |
| ![Public listings portal](docs/screenshots/portal-desktop-light-en.png) | ![Viewings week, Arabic](docs/screenshots/viewings-desktop-light-ar.png) |
| ![Settings](docs/screenshots/settings-desktop-light-en.png) | ![Onboarding, Arabic](docs/screenshots/onboarding-desktop-light-ar.png) |

| Mobile · AR light | Mobile · EN dark | Mobile · AR lead | Mobile · AR dark | Tablet · AR listings |
|---|---|---|---|---|
| ![](docs/screenshots/landing-mobile-light-ar.png) | ![](docs/screenshots/pipeline-mobile-dark-en.png) | ![](docs/screenshots/lead-mobile-light-ar.png) | ![](docs/screenshots/overview-mobile-dark-ar.png) | ![](docs/screenshots/listings-tablet-light-ar.png) |

## Features

- **Bilingual by design** — every screen in Arabic and English with real RTL (logical CSS properties,
  mirrored icons, Arabic numerals, EGP formatting via `Intl`), switchable per user.
- **Roles that protect the client list** — owner, manager and agent. Agents only see their own leads;
  managers reassign in one click. Enforced in the API, mirrored in the UI.
- **Lead capture + round-robin routing** — the public listings portal turns enquiries into leads,
  assigned to the listing's agent or the agent with the fewest open leads.
- **WhatsApp follow-up** — click-to-chat with the brokerage's bilingual template filled in
  (`{name}`, `{agent}`, `{listing}`); every follow-up is logged on the timeline.
- **Deal pipeline** — drag and drop between stages (keyboard-accessible "Move to…" on every card),
  optimistic updates, stage values in EGP.
- **Viewing scheduler** — Saturday-to-Friday week, durations, done / no-show outcomes; booking a viewing
  moves the lead to *Viewing* automatically.
- **Dashboard** — open pipeline value, new leads vs previous 30 days, viewings this week, won value and
  conversion, closed value by month, leads by source, agent leaderboard.
- **Listings inventory** — compound, district, type, finishing, delivery year, sale/rent, status,
  with a generated architectural elevation per unit until photos are uploaded.
- **Team & settings** — invite teammates, change roles, deactivate; brokerage profile, commission,
  WhatsApp templates, language and theme.
- **Onboarding** — three-step setup for a new brokerage (office, districts, message template).
- **States** — skeleton loading, empty, error-with-retry and success toasts on every screen.

## Tech stack

| Layer | Choice |
|-------|--------|
| Web | Angular 20 (standalone, signals, zoneless), Angular CDK drag & drop, Tailwind CSS 4 + CSS-variable design tokens, static prerendering for the landing page and portal |
| Data layer | `AqarApi` interface with two implementations: `MockApi` (in-browser, `localStorage`) for the demo and `HttpApi` for the real backend — switched by `environment.dataSource` |
| API | Node 22, Express 5, TypeScript, Zod validation, JWT auth, bcrypt, Helmet, rate limiting, pino logs |
| Database | MongoDB (Mongoose) — or an in-memory store when `MONGODB_URI` is empty |
| Shared rules | `models.ts`, `domain.ts`, `seed.ts` are shared verbatim by the web mock and the API (`npm run sync-shared`) |
| Quality | Karma/Jasmine (web), Vitest + Supertest (API, 29 tests), ESLint, Prettier, GitHub Actions |
| Deploy | GitHub Pages (web demo), Render blueprint / Dockerfile / docker-compose (API + Mongo) |

## Design system

Full spec in **[DESIGN.md](DESIGN.md)**. In short:

- **Direction: "the product performs"** — the landing page is built from working fragments of Aqar:
  the hero lead card actually moves through the pipeline as you click.
- **Colour: "Three stones" + sage** — limestone `#eeecea`, sandstone `#cdc3b6`, charcoal ink `#2b2a29`,
  one sage accent `#4f5e48` used on actions and data only; a full dark theme. All text pairs meet WCAG AA.
- **Type** — Archivo for Latin, IBM Plex Sans Arabic for Arabic, self-hosted; Arabic is never letter-spaced
  and gets taller leading.
- **One radius (6px), tone steps instead of shadows**, shadows only on floating layers.
- **Motion** — 120/200/320ms with one easing curve; staggered entrances, press scale, drawer and toast
  transitions; everything respects `prefers-reduced-motion`.
- **Accessibility** — visible focus rings, skip link, 44px targets, labelled icon buttons, native `<dialog>`
  focus trapping, live regions for toasts.

Lighthouse (production build, mobile, simulated slow 4G): landing **94 / 100 / 100 / 100**,
listings portal **90 / 100 / 100 / 100** (performance / accessibility / best practices / SEO).

## Run it locally

```bash
# 1 · Web app on mock data (same as the live demo)
cd web && npm ci && npm start            # http://localhost:4200

# 2 · API (in-memory store, seeded) — no database needed
cd api && npm ci && cp .env.example .env && npm run dev   # http://localhost:4000/api/health

# 3 · Web app against the real API
cd web && npx ng serve --configuration api

# Full stack with MongoDB
docker compose up --build
```

Tests and checks:

```bash
cd api && npm test && npm run lint && npm run format:check
cd web && npm run test:ci && npm run lint && npm run format:check
```

### Deploy

- **Web demo** — pushed to `main`, built and published by `.github/workflows/deploy-pages.yml`
  (Settings → Pages → Source: *GitHub Actions*).
- **API** — one click on Render with `render.yaml` (set `MONGODB_URI` to a MongoDB Atlas connection string),
  or any container host with `api/Dockerfile`. Point the web build at it by defining `window.AQAR_API_URL`
  before the app loads and building with `--configuration api`.

## Pricing

| Plan | EGP / month | USD / month | For |
|------|-------------|-------------|-----|
| Starter | 1,490 | 29 | Independent brokers — 3 seats, 150 listings, pipeline, WhatsApp, public page |
| Growth | 3,990 | 79 | Growing brokerages — 10 seats, unlimited listings, routing, viewings, dashboards, roles |
| Brokerage | 8,990 | 179 | Multi-branch firms — 40 seats, branches, API, custom portal domain, priority onboarding |

Yearly billing: two months free. 14-day trial, no card. See [PRODUCT.md](PRODUCT.md) for the full brief.

## Roadmap

- [ ] Facebook Lead Ads and Property Finder webhooks straight into the pipeline
- [ ] WhatsApp Business Cloud API (templated messages, delivery receipts)
- [ ] Listing photo uploads and a shareable brochure PDF per unit
- [ ] Installment-plan calculator on the public portal
- [ ] Commission tracking and payouts per agent
- [ ] Multi-branch workspaces and audit log
- [ ] Excel import/export of leads

## Author

Designed and built by **Hassan Osama Elnesr** — [Elevate](https://elevate.gt.tc).

© 2026 Hassan Osama Elnesr — Elevate. Released under the [MIT License](LICENSE).
