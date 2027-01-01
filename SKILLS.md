# How-to recipes

## Add a tenant table
1. Add it to `src/lib/server/schema.sql` with `org_id` and composite keys `(org_id, id)`.
2. A new column on an existing table also needs a guarded `ALTER TABLE` in `tenant.ts`.
3. Put queries in `src/lib/server/<name>.ts`, taking `Ctx` first.
4. Test that organisation B cannot read or change organisation A's rows.

## Add a page
Create `src/routes/[orgSlug]/<name>/`. Call `authorize()` with the allowed roles in `load` and in each action.

## Add a template section
1. Add the type to `Config` in `src/lib/config.ts`.
2. Render it in `src/lib/Renderer.svelte`.
3. Add an "add" control in the studio page (it only adds `text` today).

## Add a theme preset
Add a `make(...)` entry to `presets` in `src/lib/config.ts`; the studio lists it automatically.
