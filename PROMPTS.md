# AI prompts

The prompts below are in chronological order. Line breaks and Markdown escaping are normalized.
Bracketed text replaces a local username and an unrelated project name.

## Project request

```text
Build a complete, polished full-stack calculator application for the Sezzle Junior Software
Engineer technical assessment. The assessment explicitly permits AI tooling and recommends
spending approximately 2–4 hours. Deliver an outstanding submission through correctness, clean
architecture, thoughtful UX, reliable tests, and excellent documentation rather than unnecessary
complexity.

PROJECT ISOLATION
Create a new standalone Git repository at C:\Users\[username]\Desktop\sezzle-calculator. If that
directory already contains unrelated work, choose a new separate directory. Do not modify other
projects, worktrees, global configurations, databases, or running processes, especially the active
[project name] project. Use available local ports, bind development services to loopback, and keep
all project dependencies and artifacts isolated. Never stop another application's services.

TECHNOLOGY
- Frontend: React, TypeScript, Vite.
- Backend: Go REST microservice, using the standard library wherever practical.
- Testing: Go testing and httptest; Vitest and React Testing Library.
- Use a single repository with clear frontend/ and backend/ directories. Choose supported stable
  dependency versions, lock dependencies, and avoid unnecessary packages. No database,
  authentication, Next.js, or external paid services.

CALCULATION ENGINE AND API
Implement a pure, independently testable Go calculation package, separated from HTTP concerns.
Support addition, subtraction, multiplication, division, exponentiation, square root, and
percentage (A / 100). Expose a documented REST endpoint such as POST /api/v1/calculate accepting
{"operation":"add","a":5,"b":3} and returning {"result":8}. All arithmetic must be performed by
the backend. Use strict, bounded JSON validation and clear, consistent structured errors.
Distinguish missing operands from zero; reject unsupported operations, malformed requests,
division by zero, invalid square roots, non-finite inputs/results, and numerical overflow. Define
and document exponentiation, percentage and precision behavior. Test these decisions explicitly.
Never use eval or expression-string execution. Include a lightweight health endpoint.

FRONTEND AND DESIGN
Create a visually excellent, modern calculator with an immediately understandable interface, not a
generic landing page or admin dashboard. Use a restrained visual system, high-quality typography,
precise spacing, clear operation controls, prominent results, and thoughtful feedback. Make
desktop and mobile experiences equally polished. Support keyboard input, visible focus, accessible
labels and live result announcements. Handle invalid or empty inputs, zero, negatives, decimals,
loading, network failures and API validation errors. Prevent double submissions and stale network
responses from corrupting the displayed result. Keep the interaction intuitive. Do not duplicate
calculation logic in the browser. Make the API base path configurable and use a development proxy.

QUALITY AND TESTING
- Write comprehensive table-driven Go calculation tests covering normal cases and edge cases, plus
  HTTP handler tests for request validation, responses, errors and unsupported methods.
- Write meaningful React tests for input, operation selection, keyboard interaction, request
  payload, successful results, pending states, server errors and network failure. Test
  stale-response behavior if applicable.
- Run actual Go and frontend unit tests with coverage. Generate genuine coverage reports for both
  layers, explaining their scope; do not chase a meaningless percentage or claim unexecuted tests
  passed.
- Run formatting, lint, TypeScript type checks, production frontend build, backend build and a
  real browser end-to-end smoke test against the running local Go API. Inspect the desktop and
  mobile visual experience. Fix discovered issues and rerun relevant checks. Verify that a clean
  checkout can be set up from the documented instructions.
- Provide a simple Docker Compose configuration with separate frontend/backend services if it can
  be completed reliably within scope. Verify it if Docker is available. Do not install or
  reconfigure Docker globally or interfere with other containers.

DOCUMENTATION AND SUBMISSION
Write all code, comments, UI labels and documentation in professional English. The README must
describe the application, architecture, prerequisites, installation, how to run frontend/backend,
API examples including errors, test and coverage commands, design decisions, arithmetic precision
limitations and Docker usage if applicable. Include a concise architecture diagram only if it
genuinely improves understanding.

Prepare a concise REVIEW.md for the candidate explaining the repository, request lifecycle, major
architectural decisions, why Go and Vite were chosen, error handling, tests, trade-offs, and
likely technical interview questions with accurate explanations. It should help the candidate
understand and independently discuss the submitted project. Keep this separate from the
public-facing README and do not add it to the submission repository if it contains private
preparation notes.

SUBMISSION QUALITY AND AI PROMPT LOG
Treat this as a real engineering assessment, not a generated demo. Implement every mandatory
requirement and all explicitly listed optional deliverables, including advanced operations and a
verified Docker setup. Do not introduce unrelated features.

Keep README.md concise, technical, natural, and focused on the application, architecture, setup,
API examples, testing, coverage, and honest design trade-offs. Create PROMPTS.md containing the
actual AI prompts used, as requested by Sezzle. Keep it factual and avoid unnecessary authorship
narratives, marketing language, or claims of contributions that did not occur.

Apply strict engineering judgment throughout: idiomatic Go and TypeScript, straightforward module
boundaries, descriptive names, minimal abstractions, consistent error handling, useful tests,
accessible UI, and no unnecessary dependencies. Avoid repetitive boilerplate, excessive comments,
generic AI-generated copy, gratuitous visual decoration, dead code, placeholder functionality, and
unverified claims.

Before finishing, perform a rigorous final review of the entire codebase as if you were the
engineer evaluating this submission. Simplify anything unnecessarily complex; test normal and
failure paths, validate the application in a real browser, and ensure every requirement from the
assessment email is demonstrably satisfied. Report only verified results. The final repository
should feel like a carefully crafted, maintainable product.

WORKING METHOD
Take ownership of the entire project from scratch. Make a sensible implementation plan and execute
it end-to-end without repeatedly asking for obvious decisions. Keep the code small, clear and
maintainable. Focus on the requirements, finish and validate the complete workflow, and then stop.
Use local Git commits with meaningful, truthful messages. Do not publish the repository, submit
the assessment, contact Sezzle, or deploy externally before my final approval.

Keep the Git history clean and intentional. Create only a small number of meaningful, logically
grouped commits. Use concise, specific English commit messages describing what actually changed.
Avoid checkpoint spam, generic AI-generated wording, artificial commit splitting, and unnecessary
churn. Preserve truthful authorship and follow the existing Git configuration. Review each diff
before committing.

At completion, provide the local repository path, a concise description of the implementation, the
actual test and coverage results, browser verification findings, remaining limitations, and exact
commands to run and review it. The final deliverable should be ready for my own review and
submission.
```

## Calculation package task

```text
Implement only backend/internal/calculator and its table-driven Go tests. Use a pure
Calculate(operation string, a float64, b *float64) (float64, error) with clear exported sentinel
errors for missing or unexpected b, unsupported operations, non-finite inputs, division by zero,
invalid roots, invalid powers and overflow. Support add, subtract, multiply, divide, power, sqrt
and percent. Use real float64 math, 0^0 = 1 and ordinary IEEE underflow. Keep it idiomatic and
concise. I handle go.mod, HTTP, documentation and commits. Use only the new Desktop
sezzle-calculator repository, its isolated .local Go SDK and caches if available. No global
changes, no commits, no further delegation. Report your decisions.
```

## Review task

```text
Review the new calculator repository read-only. Look for actionable correctness, accessibility,
API validation, maintainability and Docker issues with specific examples. Prioritize the most
important fixes for a small technical assessment. Do not edit files, start services, commit or
delegate.
```

```text
The submission is the sezzle-calculator folder on the Desktop. Only inspect that directory.
```
