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

## Browser verification — subsequent passing run

**Run:** [48791249277](https://github.com/YashasHK-06/Event-Booking/actions/runs/48791249277), 11 December 2026, 13:22 UTC. Revision [81d40166a6e47827f991beeac99ee7073a8d49de](https://github.com/YashasHK-06/Event-Booking/commit/81d40166a6e47827f991beeac99ee7073a8d49de).

This run repeated all 79 tests successfully, compiled the frontend, and passed the Chromium browser walkthrough. The walkthrough verified guest ticket access guard, customer registration, failed payment with no ticket or inventory change, successful checkout, PDF download, booking persistence across sign-out/sign-in, cancellation and inventory restoration, recruiter dashboard access, and mobile catalogue without horizontal overflow. The walkthrough used a separate disposable database and local servers, not production data.

[Browser evidence artifact (six captured screenshots)](https://github.com/YashasHK-06/Event-Booking/actions/runs/48791249277/artifacts/16526555303) — artifact expires March 11, 2027. The three public deployment screenshots in this repository remain available independently of artifact retention.

Browser testing on Chromium does not establish compatibility with every browser or device. Live production health was separately verified; the browser walkthrough did not mutate production data.

## Latest hardening verification (11 December 2026)

[Passing CI run 48811483946](https://github.com/YashasHK-06/Event-Booking/actions/runs/48811483946), tested revision 36528e87db526e38b0326c62ade65e176e282dcf. **83 distinct automated tests passed** (28 Node, 55 Vitest); zero failures. Coverage reruns the same Vitest tests and is not counted twice. The Chromium browser walkthrough and frontend compilation passed. [Browser evidence](https://github.com/YashasHK-06/Event-Booking/actions/runs/48811483946/artifacts/16536737099).

Measured V8 coverage: 45.27% statements, 74.64% branches, 64.93% functions, 45.27% lines across the configured backend/domain scope. Backend app.ts: 93.78% lines; checkout service: 100% lines, 83.33% branches. Overall coverage remains below the 90% aspiration. The scope includes files exercised outside Vitest, so it is not combined coverage of both runners.

[Recorded red regression run](https://github.com/YashasHK-06/Event-Booking/actions/runs/48810724940) failed because deleted imported events returned 200 rather than 404; the later passing run covers the fix, checkout locking and expiry. See [hardening notes](assessment-hardening.md). Physical-device QR scanning is not verified.
