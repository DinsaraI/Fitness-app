# Kinetix

[Open Kinetix](https://dinsarai.github.io/Fitness-app/) · React, Vite, TypeScript and Supabase

## Install on iPhone

1. Open [Kinetix](https://dinsarai.github.io/Fitness-app/) in Safari on your iPhone.
2. Tap Share, then **Add to Home Screen**. If it is missing, use **Edit Actions** in the Share menu.
3. Enable **Open as Web App** if shown, then tap **Add**.
4. Launch **Kinetix** from its lime K icon. Sign in inside the app if prompted, even if you already signed in through Safari.

Kinetix needs an internet connection for accounts and saving. It has no offline queue or service worker.
Save a workout before closing the app. See [Apple's installation guide](https://support.apple.com/guide/iphone/iphea86e5236/ios).

After deployment, check on a physical iPhone that the icon looks sharp and the app opens without Safari's address bar.
Check that the keyboard leaves the form usable, the tabs clear the Home indicator and dialogs scroll in landscape.
Sign in, navigate between tabs, save a session and reopen Kinetix to confirm the session and history are restored.

## Setup

From the repository root, use Node 24 and run `cd fitness-app`, `npm ci` and `npm run dev`.
Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and
`VITE_SUPABASE_PUBLISHABLE_KEY` from the Supabase Connect panel. Restart Vite.
Use a browser publishable key beginning with `sb_publishable_`. Vite embeds these
values in public assets. Keep all other credentials outside the app.

Without configuration the sign-in screen offers an explicit in-memory demo.
The demo has its own sample data and never writes to Supabase. Real accounts
start with an empty calendar. Choose activities or recovery in Training.
An unsaved draft exists in the current tab only. Save after reviewing it.

## Hosted database

Check for existing tables with the same names and back up an existing project
before applying changes. In the project's SQL Editor, open a new query for each
file under `supabase/migrations`, paste the whole file and run it once in this order.
Stop on any error and review the conflict. These scripts never reset the database.

1. `20261219000100_phase3_schema.sql` creates nine private tables, checks, indexes, timestamp triggers and immediate access restrictions.
2. `20261219000200_phase3_policies.sql` grants owner-scoped operations, validates dates and timezones, and only permits deletion of baseline entries.
3. `20261219000300_phase3_session_logging.sql` defines the invoker functions for setup, manual scheduling and atomic log corrections.
4. `20261219000400_expand_equipment.sql` expands the existing equipment check. On an existing Phase 3 project review and run **only this new file** before releasing the updated selector. It accepts older labels and stable IDs. The optional Other description uses a single `other:description` entry (80 characters maximum).

In Authentication → URL Configuration set Site URL to
`https://dinsarai.github.io/Fitness-app/`. Add this exact URL and
`http://localhost:5173/` under Redirect URLs. Enable Email sign-in and email
confirmation. Leave hash routes off the allowlist. See the official
[redirect guide](https://supabase.com/docs/guides/auth/redirect-urls) and
[React Auth guide](https://supabase.com/docs/guides/auth/quickstarts/react).
Use the default confirmation link template that honors the redirect URL.

## Data model

- Auth users own profiles. First login captures the browser's IANA timezone.
  Preferences store validated lists of goal labels, equipment and weekday abbreviations,
  one optional priority and a time range. Each baseline movement has at most one
  current observation. Omitted rows, null reps and zero reps remain distinct.
- A profile has at most one active challenge. Setup locks the profile and
  never starts a new challenge on an edit. Each challenge has at most one session
  per date. All calendar views share that bounded 100-day range. Rescheduling
  updates the same UUID. Completed history is retained.
- Training sessions own ordered activities and one optional saved log.
  Before saving, the card shows upcoming, planned rest or rescheduled.
  A draft can appear in progress. A log's completed, partial, skipped or
  recovery outcome is the authoritative saved status. Corrections replace
  the results in one transaction and retain the first save timestamp.
  Activity logs must reference the same owner and session on both sides.
  Charts use first-save dates in the profile timezone. Calendar dates use the schedule.
- Muscle group levels are optional and read-only in this phase. No automatic scoring,
  generated workouts, coach requests or free-text health notes are saved.
- [Row level security](https://supabase.com/docs/guides/database/postgres/row-level-security)
  and grants limit access, including through the Data API. Account deletion cascades
  down the ownership tree. Only Auth persists a session in the browser.

## Muscle group levels and optional observations

The five historical values in `muscle_milestones` retain their original colors.
Foundation is level 1 (gray), Developing is level 2 (blue), Consistent is level 3 (teal),
Advanced is level 4 (purple) and Achieved is level 5 (lime). Missing or unsupported values
show “Not assessed” in neutral gray. Use the text labels to distinguish them from Foundation.
Baseline observations never assign a level. The Home reminder remembers dismissal on this
device per account. It stores only a dismissal flag. Preferences always offers baseline editing.

**Phase 4 TODO** Review optional training level suggestions based on observations and training history.
Explain the limited evidence and let users decline. Never infer anatomical strength or assign
a level from repetitions alone.

## Verification

- Run `npm run check` for lint, app tests and the production build.
- Optional isolated SQL test with Node 24 and PGlite installed in a temporary
  directory outside the repository. Copy `supabase/tests/postgres.mjs` beside
  that directory's node_modules. From the app directory run
  `node <temporary-directory>/postgres.mjs`. This uses simulated Auth roles.
- To check an actual local Supabase stack, apply the migrations to a clean local
  instance and create two distinct confirmed test users with no profile rows.
  Set TEST_SUPABASE_URL to the loopback API URL, TEST_PUBLISHABLE_KEY, TEST_A_EMAIL,
  TEST_A_PASSWORD, TEST_B_EMAIL, TEST_B_PASSWORD and TEST_WRITE=local-only in an
  ignored `.env.test.local`. Run `node --env-file=.env.test.local supabase/tests/api.mjs`.
  This creates test records and checks anonymous access, cross-owner reads/writes,
  invalid links, repeat saves and logout. It refuses hosted URLs.
- In a development project, register via the app, open the real confirmation
  email and verify the callback. Skip the baseline, reload, edit preferences,
  add a session, test a failed save offline, reconnect and retry. Confirm one
  log across Home, Calendar and Progress. Correct and move it. Verify a rest day,
  sign out, then sign in as a second user and check for an empty account.

## Publishing

The [Pages workflow](../.github/workflows/pages.yml) builds `fitness-app` on pushes to
`main`. Set Pages → Source to GitHub Actions. Use repository Actions variables
with the same two public names as above. Only `fitness-app/dist` is deployed.
For configuration changes rerun the workflow. See [GitHub's Pages workflow documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

The built HTML uses Vite's `/Fitness-app/` base. The [manifest](https://dinsarai.github.io/Fitness-app/manifest.json)
resolves its start URL, scope and icon paths relative to that directory. Its [app ID](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/id)
is origin-relative, so keep it stable. Run `npm run build` and `npm run preview` to check the production path locally.
