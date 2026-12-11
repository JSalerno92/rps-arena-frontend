# RPS Arena Frontend

React and TypeScript SPA for FastAPI v0.5.0. Play locally against the computer or a friend, manage players, browse match history and inspect statistics.

## Development (Windows CMD)

Use Node.js 22.12 or newer in the 22.x line and npm. Start the backend separately using its README.

```cmd
copy .env.example .env
npm ci
validate.cmd
npm run dev
```

Open http://localhost:5173. The Vite proxy forwards `/api` to the local backend. On a trusted LAN, mobile devices can use the host's IP address and port 5173.

## Validation

Run `npm run validate` for non-mutating checks, `npm audit` for dependency advisories and `npm run test:e2e` after `npx playwright install chromium`. The Windows script also formats source files. See [testing](docs/testing.md).

## Production

See [deployment](docs/deployment.md) for the Docker/Nginx setup. See [architecture](docs/architecture.md) for design decisions and limitations.

## Release status

The v0.3.0 coverage-completion baseline passed 34 Vitest tests and the global
coverage gate locally: 90.11% statements, 88.50% branches, 89.18% functions
and 91.02% lines. Earlier hardening acceptance included two Playwright tests
(one against the real backend) and Docker/Nginx validation. Two additional
critical-branch tests and strict CI enforcement are pending final verification.

Backend repository: [rps-arena-backend](https://github.com/JSalerno92/rps-arena-backend).

### Coverage quality gate

Run `npm run test:coverage` for the report and `npm run test:coverage:gate`
to enforce 85% globally for statements, branches, functions and lines.
CI enforces the same global thresholds. The separate 100% API and idempotency
coverage objective must be verified against the per-file report.

### Known limitations

- Pending POST recovery is limited to the same browser tab.
- CI uses a mocked browser smoke test; the real backend PvP test is opt-in.
- Automated PvE browser testing and a formal accessibility audit are pending.
- CSS modularization is partial; public deployment requires TLS configuration.
- ESLint 9 is retained from the validated baseline despite its support warning.
- Rollup uses its WASM distribution for Windows compatibility; UUID generation
  uses the uuid package for LAN HTTP support.

## Testing and Quality Assurance

The frontend includes 36 automated unit and integration tests using Vitest and React Testing Library, plus two Playwright end-to-end tests.

### Coverage

| Metric     | Coverage | Required threshold |
| ---------- | -------: | -----------------: |
| Statements |   90.11% |                85% |
| Branches   |   88.88% |                85% |
| Functions  |   89.18% |                85% |
| Lines      |   91.02% |                85% |

All global coverage thresholds are satisfied.

The API client achieves 100% statement, function and line coverage, with 95.23% branch coverage. The operation storage and idempotent operation hook achieve 100% coverage across all four metrics.

### Validation results

- 36/36 Vitest tests passed.
- 2/2 Playwright end-to-end tests passed.
- Live FastAPI integration validated.
- TypeScript strict mode, ESLint and Prettier checks passed.
- Production build and Docker deployment validated.
- Zero vulnerabilities reported by npm audit at release validation.

The CI workflow enforces automated validation and minimum coverage thresholds.
