# Agent instructions

Multi-tenant church and temple management: SvelteKit, TypeScript, Tailwind, Zod, SQLite (`node:sqlite`), Node 22.13+.

## Commands
`npm install`, `npm run dev`, `npm run check`, `npm test`, `npm run build`

## Rules
- Every tenant query filters by `org_id`. Get a `Ctx` only from `authorize()`; never trust an org ID from the client.
- Check roles on the server in every load and action. Hiding a button is not access control.
- Validate input with Zod. Store money as integer minor units.
- Wrap multi-step writes in `transaction()` and record mutations with `audit()`.
- Church/temple wording comes from `terms()`; do not duplicate components.
- Import shared code as `#lib/...` with the file extension.

## Done means
`check`, `test` and `build` pass, new tenant data has a cross-tenant test, and FEATURES.md is updated.
