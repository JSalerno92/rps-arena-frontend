# Testing

Vitest covers API requests, operation storage, shared UI controls and routed feature screens. Playwright currently exercises navigation, theme and a mobile empty-player state using a mocked API. It does not establish real backend integration. Run the existing manual PvE, PvP, rematch, history and statistics acceptance checklist against FastAPI v0.5.0, including reload during an uncertain POST and retry with the same key.

Run `npm run test:coverage:gate` to enforce 85% global coverage in all four metrics. The coverage-completion baseline passed 34 tests and all four thresholds locally. The two final critical-branch tests require revalidation. CI runs format, lint, tests, build, strict coverage, audit, browser smoke test and Docker build. CI execution is pending publication.

## Live backend browser test

With a disposable backend database running on port 8000 and Vite stopped, set
`PLAYWRIGHT_LIVE=1` and run `npm run test:e2e`. The live test creates two players
and a match, plays two deterministic PvP rounds and checks reload recovery.
It leaves test records in the database. The default CI run skips this test.
On Windows, set `PLAYWRIGHT_CHANNEL=msedge` if bundled Chromium cannot launch.
