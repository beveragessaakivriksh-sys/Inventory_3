## Goal
Move Saaki Vriksh Beverages from localStorage + client-side password gate to a real Supabase backend, so stock data is shared across devices and users in real time.

## What changes

### 1. Enable Lovable Cloud
Provisions Supabase (Postgres + Auth) for the project. No external accounts needed.

### 2. Authentication
Replace the shared username/password gate with **Supabase email + password auth**:
- Sign-up page: email + password (any password, no complexity rules — Supabase's built-in minimum only).
- Sign-in page: email + password.
- Every signed-in user is an editor (no roles).
- Header shows the signed-in email; "Sign out" calls `supabase.auth.signOut()`.
- `Gate.tsx` becomes an auth screen; routes move under `_authenticated/` so unauthenticated users are redirected to `/auth`.

Note: Supabase Auth is email-based, so we're switching from "username" to "email". If you'd rather keep a plain username (no email), tell me and I'll use a synthesized email like `username@saakivriksh.local` under the hood so the UI still asks for a username.

### 3. Database
One table:

```text
movements
  id          uuid pk
  type        text check in ('in','out')
  product     text
  quantity    numeric
  unit        text
  party       text            -- supplier or customer
  note        text nullable
  user_id     uuid -> auth.users
  user_email  text            -- denormalized for display
  created_at  timestamptz default now()
```

RLS: all authenticated users can SELECT/INSERT/UPDATE/DELETE (everyone is an editor). `anon` has no access. Proper GRANTs to `authenticated` and `service_role`.

### 4. Data layer
Rewrite `src/lib/inventory-store.ts`:
- Fetch via TanStack Query (`useQuery(['movements'])`) from Supabase.
- `addMovement` / `deleteMovement` become Supabase mutations that invalidate the query.
- Subscribe to Postgres realtime on `movements` so Incoming/Outgoing/Inventory/History update live across devices.
- `computeInventory` stays the same (pure function over the fetched list).

### 5. UI
Minimal changes:
- `MovementForm` calls the new async `addMovement`; shows a spinner while saving.
- Inventory/Transactions/Dashboard read from the query instead of `useMovements` localStorage hook (same shape).
- History shows `user_email` where it currently shows `user`.
- Existing localStorage data is **not** migrated (internal app, small dataset). If you want a one-time import button, say so.

### 6. Files touched
- New: `src/routes/auth.tsx`, `src/routes/_authenticated/route.tsx`, migration for `movements` table.
- Move under `_authenticated/`: `index.tsx`, `incoming.tsx`, `outgoing.tsx`, `inventory.tsx`, `transactions.tsx`.
- Rewrite: `src/lib/inventory-store.ts`, `src/lib/auth-store.ts` (thin wrapper over `supabase.auth`), `src/components/Gate.tsx` → `AuthForm`, `src/components/AppLayout.tsx` (email + sign out).
- Delete localStorage keys usage.

## Open question
Email login OK, or do you want to keep it as "username" in the UI (with a hidden synthetic email)?
