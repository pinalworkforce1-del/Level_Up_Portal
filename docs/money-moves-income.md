# Money Moves shared income scenario

Classic media review uses `public/money-moves/money-moves-income-v1.js` (global `MoneyMovesIncome`); the refreshed Immersive module should load the same script and bind its own UI to these functions, not maintain a second wage or savings formula.

- `newScenario(mode, geography)` creates an editable scenario (`own`, `occupation`, or `example`).
- `preferredGeography(storage)` reuses an explicitly selected Career Tree geography, when available; there is no IP/location inference or implicit default county.
- `loadLmi()` reads the existing deployment-validated Career Tree employee Lightcast data. `entryWage(data, geography, roleId)` resolves the 25th-percentile wage for the SOC, using the corresponding statewide employee figure only if the local figure is unavailable. A missing wage remains missing. Baristas use the broader Fast Food and Counter Workers occupational wage group, not a separate barista wage.
- `normalizeScenario(draft)` validates editable wage and hours and returns a small serializable scenario; `calculate(wage, hours)` returns gross monthly income, illustrative take-home (85% of gross), and a 10% take-home savings example. Neither 85% nor 10% is an individualized prediction or requirement.
- `calculatorDefaults(incomeScenario, incomeRevision, lastSavings)` restores the last completed estimate for the same revision; otherwise it carries forward the starting paycheck. The UI is responsible for saving/awarding only once.

## Progress contract

The independent review keeps its existing local storage key and 1,100-point total. Saving a valid income scenario awards the existing `start` key (50 points) only once. Existing `startingPoint` and `pick:*` flags remain intact for previous character-era progression; new wage scenarios live in `incomeScenario` rather than creating incompatible avatar flags. Increment `incomeRevision` only when the normalized scenario changes. Persist that revision alongside the final `lastSavings` estimate. If it changes after completion, preserve the earned completion and previous estimate until the learner recalculates.

No new live participant records or backend writes are introduced in the review. When the Immersive refresh is integrated, both presentations should bind to the same progress record and tested award mapping with appropriate user scoping; review-only local storage is not the live shared progress record.

## Nova scene 3 (suggested replacement narration)

We all start our financial journeys in different circumstances. Maybe you're already working, exploring your first job, or still figuring out what's next. Let's connect the money you could earn to a monthly paycheck you can plan around. If you're working, use your own hourly wage and typical hours, or choose a fictional example. If you're exploring employment, look at local wage estimates for a job that interests you. Remember, actual job offers vary, and a wage estimate is only a starting point. See how your hours and wage affect your monthly income. We'll carry these numbers into the final savings activity, where you can adjust them and see what saving over time could look like. You never have to share your actual paycheck to practice.

The current scene 3 video and matching VTT/transcript remain intact until the new recording is provided. Scene 16's existing narration already describes the editable calculator and its assumptions.

## QA

Run `node scripts/test-money-moves-income.cjs`. The test uses synthetic wage fixtures and mock DOM/storage to verify data fallback, role options, input modes, estimation, legacy points, save/reload semantics, and calculator carry-forward. The deployed Career Tree build separately validates its real employee data.

## Live Classic + Immersive integration

The live entry is `public/money-moves/index.html`; `mm-classic-host-v1.js` uses the existing City style preference and same-origin, nonce-checked messages to mount `classic-course-v1.html`. The independent review remains untouched. Only the live host writes the `money-moves` module row. It uses the existing authenticated account, merges activity IDs without duplicating points, preserves existing historical totals and completion time, and writes an account-scoped local cache and offline mirror. Unowned legacy local data and independent preview data are not imported into participant accounts. Older cloud progress is normalized in place, with prior `pick:*` points retained. Classic completion calls the existing native summary/certificate PDF functions only once the shared state is complete.

The Immersive scene 3 activity and scene 16 calculator now use the same wage/savings calculation and saved scenario as Classic; original Immersive scene art and audio remain pending the separate visual/narration refresh.

Deployment expands only the assets from the older source packages; maintained HTML/JS remain tracked. Tests: `node scripts/test-money-moves-shared.cjs` and `node scripts/test-money-moves-bridge.cjs`, alongside the existing income tests. The bridge test executes the host and Classic runtime in a mocked DOM and checks actual PDF bytes and shared completion.
