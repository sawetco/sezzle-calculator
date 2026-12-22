# Calculator

A React and TypeScript keypad backed by a stateless Go API. Enter a number, choose an operator, enter the second number and press **=**. Square root and percent act immediately on the current number. The **Shortcuts** button lists keyboard controls.

## Run with Docker

From the repository root, with Docker and the Compose plugin installed, run

```sh
docker compose up --build --wait
```

Open [127.0.0.1:9173](http://127.0.0.1:9173). Nginx serves the production build and forwards `/api/` and `/health` to Go on the private Compose network. Set `CALCULATOR_PORT` to change the published loopback port. Run `docker compose down` to stop both services.

## Run locally

Use an up-to-date Go 1.27 toolchain (the current Go 1.26 patch release is also supported) and Node.js 24 LTS with npm. Node.js 26 LTS is supported by the frontend tooling. See the official [Go downloads](https://go.dev/dl/) and [Node.js releases](https://nodejs.org/en/about/previous-releases) for current patch releases. Start each terminal in the repository root.

**Terminal 1 — API**

```sh
cd backend
go run .
```

**Terminal 2 — web app**

```sh
cd frontend
npm ci
npm run dev
```

Open [127.0.0.1:6173](http://127.0.0.1:6173). Vite proxies `/api` to `http://127.0.0.1:8173`. To move the API, change `LISTEN_ADDR` in the Go process and `API_PROXY_TARGET` in the Vite process to match. The client reads `VITE_API_BASE` at dev startup or build time (default `/api/v1`) and appends `/calculate`. Both bundled setups use same-origin requests.

## HTTP API

`GET /health` returns `{"status":"ok"}`. Send calculations to `POST /api/v1/calculate` as `application/json`. These examples use the local Go port. With Compose, use port 9173.

```sh
curl -sS http://127.0.0.1:8173/api/v1/calculate -H 'Content-Type: application/json' -d '{"operation":"add","a":5,"b":3}'
# 200 {"result":8}

curl -sS http://127.0.0.1:8173/api/v1/calculate -H 'Content-Type: application/json' -d '{"operation":"sqrt","a":81}'
# 200 {"result":9}

curl -sS http://127.0.0.1:8173/api/v1/calculate -H 'Content-Type: application/json' -d '{"operation":"divide","a":7,"b":0}'
# 422 {"error":{"code":"division_by_zero","message":"cannot divide by zero"}}
```

| Operation | Required numbers | Meaning |
| --- | --- | --- |
| `add`, `subtract`, `multiply`, `divide` | `a`, `b` | Apply the operator in that order. Division by zero is invalid. |
| `power` | `a`, `b` | Raise `a` to `b`. Zero to zero is 1. Zero cannot have a negative exponent. Negative bases require integer exponents. |
| `sqrt` | `a` only | Nonnegative square root. Negative inputs are invalid. |
| `percent` | `a` only | Divide `a` by 100. For example, 25 becomes 0.25. |

The body must be one UTF-8 JSON object of at most 1,024 bytes. Names are case-sensitive. Duplicate and unknown fields, numeric strings, nulls and numbers that overflow `float64` are rejected. Zero is a valid operand.

Errors use `error.code` and `error.message`. Invalid JSON, invalid field types or a missing `operation` or `a` return 400, unknown routes 404, wrong methods 405, oversized bodies 413 and incorrect media types 415. Unsupported operations, a missing or unexpected `b` and arithmetic failures return 422.

## Design decisions

- React keeps unfinished input such as `-0.` as text. The keypad accepts up to 15 digits per entry. Operators chain left to right, so `2 + 3 × 4` yields 20. Each step waits for the API. **AC** or **Esc** cancels a pending request. A late response cannot replace a newer calculation.
- Vite provides the development proxy and builds static assets. Go's standard library handles HTTP, JSON and math. `backend/internal/api` validates the request before calling the pure `backend/internal/calculator` package. No expression parser or persistent state is needed.
- Go uses IEEE 754 `float64`. The client preserves the returned number for chaining. Binary rounding is visible, e.g. `0.1 + 0.2` returns `0.30000000000000004`. Underflow can round to zero. Overflow and non-finite results are rejected. Exact decimal or financial calculations would require a different numeric model.

## Checks and coverage

In `backend/` run

```sh
gofmt -l .
go vet ./...
go test -coverprofile coverage.out ./...
go tool cover -func coverage.out
go tool cover -html coverage.out -o coverage.html
go build .
```

In `frontend/` after `npm ci` run

```sh
npm run lint
npm run build
npm run coverage
```

Biome checks formatting and lint rules. The build runs TypeScript before Vite. `npm test` runs Vitest without coverage. See the [coverage report](COVERAGE.md) for measured results and scope, and [PROMPTS.md](PROMPTS.md) for the AI prompts.
