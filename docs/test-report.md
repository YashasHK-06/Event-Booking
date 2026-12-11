# AfterHours test report

**Executed:** 11 December 2026 (13:15 UTC / 18:45 IST)  
**Tested revision:** [56b0e911547c23c1985a57f92352406672eee939](https://github.com/YashasHK-06/Event-Booking/commit/56b0e911547c23c1985a57f92352406672eee939)  
**Evidence:** [GitHub Actions run 48790027465](https://github.com/YashasHK-06/Event-Booking/actions/runs/48790027465)  
**Environment:** Ubuntu runner, Node.js 22, disposable MongoDB 7.0 replica set. No production database credentials or production records used.

| Suite | Passed | Failed |
| --- | ---: | ---: |
| Node test runner | 28 | 0 |
| Vitest unit and domain tests | 41 | 0 |
| Vitest real MongoDB REST integration tests | 10 | 0 |
| **Total** | **79** | **0** |

Frontend compilation also passed (Vite build log: 4.37 seconds). The 79-test result is an observed pass count, not a statement of code coverage.

## Integration scenarios executed

Source: [assessment.integration.test.ts](../server/assessment.integration.test.ts)

| Scenario | Result |
| --- | --- |
| Unauthenticated requests rejected; customer denied admin operations | Pass |
| Duplicate event codes on creation/update; search; event deletion | Pass |
| Zero, negative, fractional and over-capacity quantity rejected; inventory unchanged | Pass |
| Quantity-only kata booking contract; historical price snapshot | Pass |
| Booking history after login; ownership checks; cancellation; double cancellation prevention | Pass |
| Concurrent requests cannot overbook; one succeeds and one receives conflict | Pass |
| Only administrators can add seats | Pass |
| Required checkout, ownership validation, simulated payment and idempotent replay | Pass |
| Demo administrator isolated from real events and booking history | Pass |
| Past event booking and cancellation rejected | Pass |

## Reproduce

Run `npm test` for domain tests. To include the real integration tests, provision a disposable MongoDB replica set and set `TEST_MONGODB_URI` to its URI before running the same command. The workflow in `.github/workflows/verify.yml` provisions and stops its own local MongoDB container, executes the tests and compiles the frontend. Never point the test URI at production. Integration tests use a uniquely named test database and delete it during teardown.

## Limits

The latest observed run verifies the REST API on a disposable database, not a production browser journey. Desktop catalogue, admin entry and mobile catalogue screenshots are genuine public website captures from December 11. Interactive browser checkout and admin dashboard walkthrough still require separate verification. No code-coverage percentage or unexecuted browser test result is claimed.
