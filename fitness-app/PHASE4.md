# Kinetix Phase 4 • local mock review

This is a partial implementation. No paid or live adapter exists. The [Gemini terms](https://ai.google.dev/gemini-api/terms) exclude this intended under-18 use. No model, billing account or provider credential is required.

## Isolated setup for an authorized tester

1. Use a disposable unlinked copy with no hosted environment overrides or production data. The existing project dependencies suffice for npm run check. The separate integration exercise requires prior approval for any missing Supabase CLI and container runtime. Never point the exercise at a linked project.
2. From fitness-app run `supabase start` only against a fresh local stack. Inspect the migration list first. The four earlier files precede 20261220000100_phase4_coach.sql. On an existing authorized test database verify the first four versions and review only the pending delta. Stop on drift. Never reset a shared database.
3. Use an ignored local environment file in that copy with VITE_SUPABASE_URL set to the local HTTP loopback URL including port, VITE_SUPABASE_PUBLISHABLE_KEY set to the local public client key and VITE_COACH_LOCAL=true. Check for conflicting shell variables. Keep privileged credentials out of Vite and Git.
4. Run `supabase functions serve ai-coach` with JWT verification on. Use the runtime's SUPABASE_URL and SUPABASE_ANON_KEY. Leave AI_PROVIDER unset or mock. No provider key. Run `npm run dev -- --port 5173 --strictPort` in another terminal. Use localhost or 127.0.0.1. Stop on token incompatibility. See [Auth](https://supabase.com/docs/guides/functions/auth) and [runtime secrets](https://supabase.com/docs/guides/functions/secrets).
5. Follow USER_ACTIONS.txt with synthetic accounts. Stop the local services afterward. No deployment is required. Any later test deployment requires explicit approval, reviewed project reference, origin and client gate changes, [deployment review](https://supabase.com/docs/guides/functions/deploy) and a separate rollback plan. Disable the client feature first on rollback. Preserve owner records.

## Data and migration review

The default tab-only mock runs locally. Only a consented weekly review in the enabled local stack invokes the function with a topic, consent and request ID. The handler verifies the caller, restricts origins and input, requests counts under the caller's JWT and validates a fixed synthetic reply. Other replies are local. Keyword routing is limited and cannot reliably detect risk. No arbitrary assistant command is executed.

Saving is a separate affirmative action per read-only snapshot. Exact trimmed prompts and fixed replies can reveal sensitive context, including inferred readiness. Structured check-ins and derived review details are excluded. No browser transcript cache. RLS scopes reads and deletions to the owner. The archive function derives the owner from auth.uid(), validates bounded pairs against fixed server replies and disallows arbitrary assistant text. It proves membership in the mock catalogue, not that an exchange took place. Update SQL and the catalogue together. Direct authenticated RPC access means usage controls are unsuitable for paid billing.

Review grant changes, definer search paths, owner predicates, parent-child cascade, and invoker calendar checks before use. A preview is valid for ten minutes. Confirm only one eligible change after checking the target, version and logs. Ordinary signed-in builds retain manual scheduling.

Expiry hides archived chats on fresh reads after 30 days. Already loaded copies may remain in memory until reload. Owner activity prunes expired chats on save and stale metadata on reservation. Before any real use arrange separately authorized daily cleanup under a restricted maintenance role and verify backup retention. Proposed maintenance only, never run by the app.

```sql
delete from public.coach_conversations where expires_at <= now();
delete from public.coach_request_usage where started < now() - interval '1 day';
```

## Optional local tests

The isolated SQL harness uses the bare @electric-sql/pglite import. With that package already resolvable run `node supabase/tests/postgres.mjs` from fitness-app. Otherwise run an identical copy of that script in a prepared PGlite workspace while keeping fitness-app as the working directory. Only simulated claims and an ephemeral database are used. The ad hoc jsdom interaction probe is external to the project and needs its own existing jsdom setup. Neither is part of npm run check.
