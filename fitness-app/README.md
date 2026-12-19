# Kinetix

Kinetix is a mobile-first, 100-day activity and recovery demo built with React, TypeScript, Vite and plain CSS.

## Run locally

Use Node.js 24 and npm. Run commands in this directory, alongside `package.json`. On Windows, use `npm.cmd` if PowerShell blocks `npm.ps1`.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install the locked dependencies on a new machine |
| `npm run dev` | Start the Vite development server |
| `npm run check` | Run ESLint, the Node test suite, TypeScript and the production build |
| `npm test` | Run the tests alone |
| `npm run preview` | Serve the most recent build locally |

## Try the demo

- **Enter demo** opens a sample challenge on Day 18. **Start fresh** opens setup for Day 1 with an empty history. The profile menu lets you revisit preferences.
- Open a session from Home, Training or Calendar. Start a draft, record optional results, and review before saving. The timer keeps its state across pages. You can reopen a draft from Training.
- Progress shows history grouped by the day a log was saved. Calendar shows the scheduled day. The muscle map uses illustrative milestone data.
- **Reset demo data** on Progress restores the sample challenge. Changes live in memory for this tab. Refreshing clears changes.
- Login and registration only validate made-up examples. There is no account service, backend or live coach. Keep real credentials and personal details out of the demo.

## Project layout

- `src/routes.ts` parses hash routes and session links.
- `src/data/` contains sample schedules, date helpers, validation and activity summaries.
- `src/state/` manages demo records, the session draft and local day changes.
- `src/pages/`, `src/components/` and `src/styles/` contain the interface.
- `tests/` covers date handling, draft transitions, validation and route rendering.

For a quick layout check, open `/width-check.html#/home` on the development server. Change the hash to check another route. Each frame has an independent in-memory demo.
