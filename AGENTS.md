<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## GrandFeast UI standard

- **Hardware rule:** friday's PC is for writing/saving files only. Run every type check, lint, build, and dev-server/runtime check on the server, never on friday's PC. Do not ask friday to run `npm run dev`, `npm run build`, or `tsc` locally.
- **Tokens only:** colors, radii, fonts, and shadows come from `src/app/globals.css` CSS variables (warm ivory ground, deep spruce/olive `--primary`, warm sand `--accent`). No hardcoded or neon/clashing colors in components; light and dark must both work.
- **No generic UI:** elevated, hospitality-forward, architectural components — sculpted containers, hairline borders, purposeful micro-interactions. Brand name/tagline and nav routes live in `src/components/navbar/nav-config.ts`.
- **Responsive + accessibility baseline:** semantic landmarks, `aria-current`/`aria-expanded`, visible `focus-visible` rings, keyboard support, `min-h-11` touch targets, no wrapping or crowding (`whitespace-nowrap` where needed), `prefers-reduced-motion` respected. Check 390 / 768 / 1024 / 1440px.
- **Auth:** use the real `useSession`/`signOut` from `src/lib/auth-client.ts`; handle loading, signed-out, and signed-in states with matching footprint (no layout shift, no Login flash). Never mock or recreate the auth client. Change `src/lib/auth.ts` / `src/proxy.ts` only when the task explicitly calls for it, and follow the auth rules below.
- **shadcn:** style is `base-nova` (Base UI `@base-ui/react`, `render` prop — not Radix `asChild`). Reuse `src/components/ui/` primitives; generate missing ones with the shadcn CLI on the server and apply the files here.

## GrandFeast auth rules

- **Roles:** `user` / `admin` / `manager` (`UserRole` in `src/lib/auth.ts`). Everyone signs up as `user`; promote admins/managers directly in the MongoDB `grandFeast` database only — never from the client.
- **`input: false` fields are sacred:** `role`, `managerRequest`, and `isBlocked` must stay `input: false` in `user.additionalFields`. Clients must never set them via sign-up, `updateUser`, or OAuth profile mapping. `managerRequest` flips only through the `requestManagerRole` server action (`src/lib/actions/request-manager-role.ts`), which resolves the user from the server session and never trusts a client-supplied id/role.
- **Blocked users:** `isBlocked: true` blocks new sessions (`databaseHooks.session.create.before` throws a 403 with a clear message), `src/proxy.ts` treats blocked sessions as unauthorized on `/dashboard`, and the navbar signs blocked users out to `/login?blocked=1`. Keep all three layers.
- **Cookie cache stays off:** `session.cookieCache.enabled` is `false` on purpose so `isBlocked` / `role` / `managerRequest` changes apply immediately instead of after a 7-day JWT cache. If re-enabling, use a short `maxAge` (e.g. 60s) and re-check blocked enforcement.
- **Phone:** optional, `input: true`, validated international-friendly (optional `+`, digits/spaces/hyphens/parentheses, 7–20 chars) by the Standard Schema validator in `src/lib/auth.ts`. Do not hardcode a single country format.
- **Types:** `Session` / `User` / `UserRole` are exported from `src/lib/auth.ts` and re-exported from `src/lib/auth-client.ts` via type-only imports — no server code or secrets in the client bundle. Legacy user docs may lack the new fields or carry the old `staff` role; treat missing/`staff` as regular `user` in UI and guards.
- **MongoDB, no migrations:** the adapter is `@better-auth/mongo-adapter` (db `grandFeast`, collection `user`); additional fields need no schema migration, defaults apply to new users, and existing docs are backfilled with mongosh snippets when needed.

