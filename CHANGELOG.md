# Changelog

## 0.1.0 — candidate

- Add player registration, editing and avatar catalog.
- Add local PvP and PvE arena, match recovery, round history and rematches.
- Add typed API client, retry handling and initial API test.
- Validation and lockfile generation pending.

## 0.2.0

- Add filtered match history, match details and individual player statistics.
- Add responsive metric cards, move distribution and round reveal feedback.
- Preserve the validated dependency lockfile and LAN proxy configuration.
- Add API tests for history filters and statistics mode.
- Prevent retry buttons from submitting enclosing forms.

## 0.3.0 — Release candidate

- Persist pending POST operations in per-tab session storage.
- Add shared UI and operation storage tests, plus a browser smoke test.
- Add Docker/Nginx deployment and GitHub Actions validation.
- Improve keyboard navigation and document deployment and limitations.

### Final hardening candidate

- Add hook tests for remount recovery, definitive rejection and concurrent submission.
- Isolate player creation recovery from player editing.
- Prevent rematch while round reconciliation is pending.
- Add opt-in live backend PvP browser test.

### Quality gate candidate

- Expand API contract, error, pagination and mutation tests.
- Add routed component tests for player creation, history, statistics and arena.
- Add coverage reporting to CI and an explicit strict coverage command.
- Coverage thresholds and new tests require execution before release approval.

### Coverage completion and release preparation

- Expand routed feature tests and operation recovery scenarios.
- Validate the 34-test baseline at 90.11% statements, 88.50% branches,
  89.18% functions and 91.02% lines.
- Add two tests for the configured API URL and non-Error rejection recovery.
- Enforce global coverage thresholds in CI and document known limitations.
- Final 36-test execution and CI verification are pending.
