# Discover Bangladesh

A modern, production-ready travel discovery platform for Bangladesh — **8 divisions, 64 districts, 19 travel experiences and a growing catalogue of destinations**. Built with vanilla HTML/CSS/JavaScript (Vite + ES modules), a Supabase backend, and zero heavy frontend frameworks.

> 🇧🇩 Beaches · Hills · Forests · Haors · Tea Gardens · Heritage · Wildlife · and so much more

---

## ✨ Features

**Public site**
- Home page with hero search, featured destinations, division/district/category explorers and themed rows (Nature, Historical, Beaches, Hills, Weekend ideas).
- Destination, division, district and experience category landing pages with rich travel guides.
- Full place pages: gallery + lightbox, interactive Leaflet map, practical info (budget, best time, duration, entry fee), transportation, things-to-do, travel tips, safety, accessibility, nearby & related places.
- Debounced global search with live suggestions.
- Accounts: sign up / sign in / password reset, profiles, and per-user **favorites**.
- Traveller **reviews** with ratings and moderation.
- SEO: per-route meta tags, canonical URLs, Open Graph, Twitter cards and JSON-LD (`BreadcrumbList`, `Place`, `TouristAttraction`).
- Fully responsive, dark-on-light design with Bengali (বাংলা) name support.

**Admin panel** (`/admin`)
- Dashboard with stats cards and Chart.js charts (places by division / experience).
- Full CRUD for destinations (with rich form, cover upload, auto-slug), divisions, districts and experience categories.
- Media library with drag-and-drop uploads to Supabase Storage.
- User role management and review moderation.
- Site settings editor (branding, social links, homepage section toggles).

**Engineering**
- **Demo mode**: with no Supabase keys the site runs entirely in-browser against the seed dataset — perfect for previewing before wiring up a backend.
- History-API SPA router with GitHub Pages deep-link fallback.
- Row-level security (RLS) enforced on every table.
- Seed script that syncs the live DB with the same data used by demo mode.

---

## 🚀 Quick start

```bash
npm install
npm run dev
```

Open http://localhost:5173 — the site runs in **demo mode** until Supabase keys are added.

## ☁️ Production setup (Supabase)

1. **Create a project** at [supabase.com](https://supabase.com).
2. **Apply the schema** — run `supabase/migrations/0001_init.sql` in the SQL editor (or `supabase db push` with the CLI). This creates all tables, RLS policies, the `images` storage bucket and helpers.
3. **Copy `.env.example` → `.env`** and fill in:
   - `VITE_SUPABASE_URL` — Project URL
   - `VITE_SUPABASE_ANON_KEY` — anon/public key
   - `SUPABASE_SERVICE_ROLE_KEY` — service role key (for the seed script only)
4. **Seed the database**:
   ```bash
   npm run seed
   ```
5. Restart `npm run dev` (or rebuild) and the site now reads/writes live data.

**Promote an admin** — after your first sign-up, set the user's `role = 'admin'` in the `profiles` table (SQL editor or the `profiles` admin screen). The admin panel lives at `/admin`.

## 📦 Build & deploy (GitHub Pages)

```bash
npm run build     # outputs to dist/
npm run preview   # local check of the production build
```

- Set `VITE_BASE_URL=/` for a user site, or `VITE_BASE_URL=/<repo-name>/` for a **project** site.
- The included `.github/workflows/deploy.yml` builds and publishes to Pages on every push to `main`. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as **repository secrets**.
- `public/404.html` + the router's redirect handling make deep links (e.g. `/places/cox-s-bazar-beach`) work on Pages.

## 🗄️ Project structure

```
src/
  css/            Design system + all page/admin styles
  data/           Seed data (single source of truth for demo mode & seeding)
  js/
    api/          Supabase + local (demo) API adapters
    admin/        Admin shell + section modules
    components/   Reusable UI (cards, map, gallery, modal, toast, header, footer…)
    pages/        Public pages
    main.js       Bootstrap + route registration
supabase/
  migrations/     SQL schema + RLS
  seed/           Node seed script
```

## 🛠️ Tech stack

Vite · Vanilla JS (ES modules) · Supabase (Postgres + Auth + Storage + RLS) · Leaflet · Chart.js · Lucide icons · DOMPurify

## 📄 License

MIT