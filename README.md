# MBO

Event site: nights, artists, venues, tickets and shop. React + TypeScript + Vite, Supabase backend, deployed on Vercel.

## Run

```sh
cp .env.example .env   # fill in the values
npm install
npm run dev
```

`npm run build` type-checks and builds to `dist/`. `npm run lint` runs oxlint.

## Layout

- `src/data.ts` — nights, artists, venues, products, team (site content lives here)
- `src/pages/` — one file per route (routes in `src/App.tsx`)
- `src/components/` — shared UI
- `src/lib/` — helpers (Supabase client, tickets, dates, SEO meta, flags)
- `public/` — images, video, audio; night galleries in `public/img/nights/<night-id>/`
- `supabase/migrations/` — database schema; `supabase/functions/` — edge functions
