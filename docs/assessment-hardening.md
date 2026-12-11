# Assessment hardening and reviewer notes

This is a post-implementation improvement branch, not a recreated development history.

## Genuine regression evidence

- [Red: deleted imported event still returns HTTP 200](https://github.com/YashasHK-06/Event-Booking/actions/runs/48810724940). The failing assertion expected HTTP 404; the rest of the suite passed.
- [Green: fixes and concurrent checkout test](https://github.com/YashasHK-06/Event-Booking/actions/runs/48811036507). Unit/integration tests and frontend compilation passed; see the actual run for browser status.
- [Coverage job](https://github.com/YashasHK-06/Event-Booking/actions/runs/48811168723). V8 backend/domain coverage is uploaded as an artifact. This is not a claim that all source files have 90% coverage.
- The checkout service extraction is a follow-up refactor. Its own CI result must be reviewed before merging.

## Engineering choices

- Deleted catalogue entries retain an internal tombstone. Source imports use set-on-insert, so a removed event cannot be recreated by discovery. Admin lists and mutations exclude deleted records.
- A checkout transaction chooses available seats, records a five-minute hold, supersedes earlier pending intents for the same customer/event, and inserts the new payment intent. MongoDB transaction retries resolve competing writes. Confirming a checkout verifies its owner, price, selected seats, hold and expiry before writing the booking.
- Payment is simulated. Signed QR tickets verify a persisted test booking; they are not admission credentials or proof of real payment.
- The checkout controller delegates reservation work to a service; further route and repository extraction remains possible.

## Reviewer demonstration (two minutes)

1. Open the catalogue, filter an event, and show sign-in protection.
2. Select seats, start checkout and show the countdown. Decline a payment, then retry.
3. Confirm a test payment, download the PDF and open the QR verification page.
4. Sign out and back in; confirm persistence, cancel the ticket and verify its cancelled status.
5. Open the isolated demo administrator and demonstrate event creation and seat additions.

## Interview preparation

Explain the JWT authorization boundary, transaction atomicity, seat hold expiration, integer-paise pricing, idempotent payment retries, and why cancellation updates the booking and inventory together. Explain which code was AI-assisted and how the actual tests detected a bug. Review the implementation yourself before describing it in the interview.

## Submission blockers

- Verify the final branch's CI and mobile browser walkthrough.
- Restore or import the new AfterHours repository and verify its independent production deployment.
- Provide exact original AI conversation exports/share links in prompts/; do not substitute a generated summary.
- Check the assessment's original quantity-only API contract in local assessment mode and obtain clarification on the alternative co-author email before submission.
