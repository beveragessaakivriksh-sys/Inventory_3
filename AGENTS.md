# SVB Inventory — project rules

Internal inventory tracker for Saaki Vriksh Beverages.

## Stack
- React 19 + TanStack Start / Router + TypeScript
- Vite 8 + Tailwind 4
- Supabase (Auth, Postgres, Realtime)
- Bun for package management

## Commands
- `bun install`
- `bun run dev`
- `bun run build`
- `bun run lint`

## Structure
- `src/routes/` — file-based routes
- `src/components/` — shared UI
- `src/lib/` — data stores and utilities
- `src/integrations/supabase/` — Supabase client/types
- `supabase/migrations/` — database schema

## Notes
- All business data lives in Supabase; no local persistence except the selected warehouse id.
- Keep environment variables in `.env` (never committed).
