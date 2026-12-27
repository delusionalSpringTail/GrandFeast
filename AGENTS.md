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
- **Auth:** use the real `useSession`/`signOut` from `src/lib/auth-client.ts`; handle loading, signed-out, and signed-in states with matching footprint (no layout shift, no Login flash). Never mock or recreate the auth client; do not touch `src/lib/auth.ts`, `src/proxy.ts`, or `src/app/api/`.
- **shadcn:** style is `base-nova` (Base UI `@base-ui/react`, `render` prop — not Radix `asChild`). Reuse `src/components/ui/` primitives; generate missing ones with the shadcn CLI on the server and apply the files here.

