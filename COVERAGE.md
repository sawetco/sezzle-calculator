# Test coverage

Measured with Go 1.27.5 and Vitest 5.1.2 using V8 on Node.js 24.16.0. The [commands in the README](README.md#checks-and-coverage) regenerate the reports.

## Go

Seven top-level tests passed, including 28 named calculation cases and 31 named request and domain error cases. The HTTP suite also exercises successful requests, body limits, read failures, routing, allowed methods and health checks with `httptest`.

| Package | Statements executed | Coverage |
| --- | ---: | ---: |
| `internal/calculator` | 27 / 27 | 100.0% |
| `internal/api` | 78 / 78 | 100.0% |
| `main` | 0 / 6 | 0.0% |
| **Total** | **105 / 111** | **94.6%** |

The Go profile includes the server entry point. The unit suite calls the handler directly, so startup and socket binding are outside its execution. Inspect `backend/coverage.out` or open `backend/coverage.html`.

## React

All 26 Vitest tests passed. React Testing Library drives the component in jsdom. A mocked Fetch API exercises request payloads, errors, retry, cancellation and out-of-order completion.

| Metric | Executed | Coverage |
| --- | ---: | ---: |
| Statements | 119 / 122 | 97.54% |
| Branches | 143 / 147 | 97.27% |
| Functions | 20 / 21 | 95.23% |
| Lines | 105 / 106 | 99.05% |

The profile includes `Calculator.tsx`, `useCalculator.ts` and `api.ts`. It excludes test files, test setup, the DOM mount in `main.tsx` and styles. See `frontend/coverage/index.html` or `frontend/coverage/coverage-summary.json`.

## Browser verification

Separate Chrome runs used the real Go API through Vite and through Docker Compose. Checks covered all seven operations, domain errors, keyboard focus, touch emulation, long values and eight viewport sizes from 320 × 568 to 1920 × 1080. Browser request interception simulated a failed connection and a delayed response. These checks do not contribute to the coverage percentages.
