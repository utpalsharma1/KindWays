# KindWays

KindWays coordinates a practice winter relief delivery of 30 blankets from Udaan Centre. Two volunteers can try to take the same bundle. If the first shelter needs fewer blankets, dispatch can offer one extra stop. The driver decides whether to take the detour.

## Try a delivery in about a minute

[Open the interactive walkthrough](https://jbvodyph8g.execute-api.ap-south-1.amazonaws.com/#try) or [sign in to the team workspace](https://jbvodyph8g.execute-api.ap-south-1.amazonaws.com/).

1. Run both claims for KW-104 and see which volunteer gets the pickup.
2. Release 30 blankets. Choose how many Asha still needs after a donation.
3. Compare the original and proposed routes in Haldwani. Accept a stop at Seva or decline and return the surplus.
4. Confirm each handover, check the final count and try the other route.

The guided simulation runs in memory in one tab. It uses the delivery rules in [model.ts](design/model.ts) and the bundled street map. Riya goes first in this example. The simulation makes no delivery API calls, requests no location access and resets on reload. Use the two-phone test below to check real contention on AWS.

## Join the shared practice round

1. Choose **Create account** and **Continue to sign-up**. Verify your email with the Cognito code. If prompted, sign in with that email.
2. Choose a display name and request one role. Volunteers claim pickups. The NGO team at Udaan releases stock and counts returns. Asha and Seva each manage their own need and receipts.
3. A coordinator signs in through **Sign in → Team sign-in** as **neha**, opens **Team access**, verifies the applicant and site independently and approves or denies the request. New accounts cannot grant themselves access. Pending accounts can still try the guided walkthrough.
4. The applicant can wait on the approval screen or use **Sign in with email** later. The coordinator can remove access once a volunteer has settled the assigned pickup and outstanding goods.

Use a practice display name. It appears in the shared trip. The service stores your verified email in the practice directory and shows it to the coordinator. This exercise supports 80 applications including denied and revoked records, two fictional shelters, one centre and one active bundle. Email verification alone does not establish an NGO affiliation.

**Who presses what?** Meera at Asha or Arjun at Seva can select **Update need** before pickup or in transit. Enter the current physical shortage, including any blankets still on the road. **Ready to receive** tells the driver the site is ready. Only Imran or an approved Udaan operator can **Confirm pickup**. A reduced request can shrink or cancel an uncollected reservation. After release, if the route would deliver too many blankets, dispatch reviews it and the volunteer decides. The shelter uses **Count & confirm** after the volunteer reports a handover. Finish that count before editing the same shelter again.

## Run the two-phone test

Open the **Site** output of the Mumbai `kindways-app` CloudFormation stack on both phones. Use two separate signed-in sessions. Choose **Sign in → Team sign-in**. Use the app accounts below, never AWS console credentials. The first sign-in prompts each participant to choose their own test password. Keep the temporary credentials outside Git, the video and screenshots.

1. Sign into one phone as `riya` and the other as `rahul`. Both should see KW-104 in the same round. Select **Claim this pickup** on both before confirming.
2. Press **Confirm pickup claim** together. Look for one **Pickup reserved** and one **Pickup taken**. Refresh both screens. The winner should stay the same. The losing volunteer should have no pickup controls.
3. As `imran`, verify 30 on the shelf, 30 reserved and zero available. Count and release 30 to the named winner.
4. As `meera`, change Asha's remaining physical shortage to 10. As `neha`, send the proposed route. As the winning volunteer, accept while parked.
5. Report 20 at Seva. As `arjun`, count and confirm 20. Report 10 at Asha and confirm as `meera`. Review the completed trip and its activity. To repeat, the coordinator can start a new practice round after resolving open cases. The previous round is archived.

Use separate browser profiles for the additional roles, or sign out before switching. A visible tab refreshes every four seconds. Actual sign-ins and state changes require a network connection. Do not enter real shelter or beneficiary data.

## What runs on AWS

The public page and four protected routes share an API Gateway HTTP API and a single Node Lambda. The Lambda serves the bundled React app at the root. Cognito handles sign-in with authorization code and PKCE. API Gateway checks the JWT and scope. Lambda checks the access token type, issuer, app client and server-side role mapping. An immutable subject identifies the claimant. Separate Cognito pools isolate six team identities from public registration. The API checks community membership on each request and includes the directory version in every community delivery transaction.

The service reads six DynamoDB items together for the trip, stock, two shelters and two drivers. Each update checks their previous versions, commits a command result and audit event, and creates a reservation, receipt or case record when applicable. The client holds the request ID in session storage while the outcome is unknown. Retrying a committed command returns its original result. An altered payload with that ID is rejected. Phone and caretaker confirmations share the same handover reference.

This is one synthetic bundle per round. All six items share one revision, so concurrent edits can require a fresh review. The volunteer map uses a Haldwani street extract with fictional stops, optional device-local GPS and estimated driving times. See [the map guide](design/MAP.md) for the route model, data licence, test steps and limitations. Case deadlines and follow-up calls are illustrative. The named handoff to Dev is a demonstration record. No separate Dev login, real dispatch contact, navigation service or beneficiary registry is included. The standalone HTML in the design project is a separate offline prototype.

## Reproduce the checks

From `design`, use Node 24 and a Python virtual environment with `moto[server]>=5,<6`. Set `KW_PYTHON` to that environment's Python executable if needed.

```powershell
npm.cmd ci
npx.cmd playwright install chromium
npm.cmd run review
npm.cmd run test:tour
npm.cmd run test:service
node --experimental-strip-types checks/onboarding.mjs
npm.cmd run package:aws
```

The walkthrough test runs both routes at four viewport sizes, checks keyboard input, scans selected phone screens for accessibility issues and rejects extra network requests. With KW_SITE set to the test stack URL, run `node checks/tour.mjs --published` after packaging to check that AWS serves the same build under its content security policy.

The onboarding browser test uses simulated authentication and in-memory storage. It covers the signup redirect, role request, coordinator approval, pickup, recount and two receipts. A real verification email still requires a live signup.

The service suite uses a local emulator and test identities. It includes 20 paired attempts and an isolated browser context per role. The emulator serializes the actual storage operations. The tests cannot reproduce all AWS concurrency or authentication behavior. For a public smoke check, set `KW_SITE` to the deployed Site
URL including its trailing slash and run `npm.cmd run test:cloud`. This checks the login redirect and anonymous rejection. Use the phone test above to verify real authenticated writes.

The deployment artifact is `design/dist/kindways.zip`. The infrastructure template initially installs a placeholder. Publish the artifact with the restricted deployer identity after verifying the target account and region. Updating the stack can restore the placeholder, so check the function after infrastructure changes. Keep the test stack only as long as needed. Deleting it also removes its database and user pools.





Real-World Testing
Concurrent Pickup Claims
Tested by: Utpal Sharma and Kartik Singh

Objective: Verify that two volunteers cannot reserve the
same blanket bundle simultaneously.

Test procedure
Signed in using two separate volunteer accounts on two smartphones.
Selected the same pickup containing 30 blankets.
Attempted to confirm both pickup claims simultaneously.
Observed the reservation results on both devices.

Results
| Test case | Expected result | Actual result | Status |
|-----------|-----------------|---------------|--------|
| Simultaneous pickup claims | One successful reservation | One successful reservation | PASS |
| Duplicate reservation | Rejected | Rejected | PASS |

Why this matters
During winter relief operations, multiple volunteers may respond
to the same pickup request. Preventing duplicate reservations
helps avoid unnecessary journeys, conflicting commitments and
misallocation of limited supplies.
