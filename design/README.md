# KindWays • Design decisions and field test

**18 December 2026 · Phase 2.5 · Interactive prototype**

Open [KindWays.html](preview/KindWays.html) in a browser. It runs from the file, including fonts, icons and the illustrated map. The avatar changes roles. **Demo** loads a scenario and resets the previous one. Reloading starts over. All sites, counts, times and people are fictional examples.

## What changed after the design review

[Route-demo.mp4](preview/Route-demo.mp4) shows the phone interaction. Switch from **Original** to **Proposed**, then tap the Asha pin or its row. The main screen answers “Can I do this?” The detail sheet answers “Which gate, who is receiving and how much time is left?” The list still works when the map is unavailable.

| Question | Decision and rationale | Test on a phone |
| --- | --- | --- |
| What should move? | A short trace follows the proposed line once, in stop order. The current position stays fixed. Stop pins respond in sequence. [Carbon motion guidance](https://www.carbondesignsystem.com/building-blocks/foundations/motion/overview) informed the short feedback. [W3C reduced motion](https://www.w3.org/WAI/WCAG22/Techniques/css/C39) informed the static fallback. | Ask what moved and where the driver is. If people think a delivery happened or GPS is active, reduce the effect. Repeat with reduced motion enabled. |
| What deserves space? | Show the action and its consequence. Keep logs behind **Activity**. For dispatch, put urgent or earlier cases first, open one case and hide the extra evidence until requested. The second case stays reachable from the shelter selector. This draws on [GOV.UK question pages](https://design-system.service.gov.uk/patterns/question-pages/) and [Nielsen Norman Group on progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/). | Have a new coordinator locate the second case and identify who owns it. Check that they notice unresolved work after allowing a replacement. |
| Which font should ship? | Rendered the actual stop names, 30/10/20 quantities, references and times in four combinations. Plus Jakarta Sans with Inter kept a distinctive heading and compact instructions. Manrope with Inter looked similar at this size. Inter alone reduced visual contrast between headings and copy. Atkinson Hyperlegible Next clearly differentiated 0 and O, but its marked zero was prominent in count-heavy copy. Keep the existing pair and use aligned Inter digits with a distinctive 1. See [Inter features](https://rsms.me/inter/) and [Braille Institute](https://www.brailleinstitute.org/freefont/). | This was a visual comparison, not a reading-speed study. Test numbers read aloud, enlarged text and low-vision accessibility before locking down the type system. |

### How to test a recovery

1. Choose **Demo → A disputed handover**. Confirm 25 of 30, switch to coordinator and open **Review replacement**. Approve only after the stated checks. Five remain under investigation.
2. Choose **Resolve discrepancy → Found with Riya**. Confirm and switch to the centre. Stock is still zero. Count the five back in and check **Activity**. Only the counted return increases centre stock. The outstanding shelter shortage remains independent.
3. On a fresh case before replacement approval, try a verified correction of the original receipt. After approval that option is unavailable. If evidence is missing, flag the case for urgent review. No actual message is sent.
4. In **Shift change**, hand Seva to Dev, then have Neha approve a replacement. Check who performed the action in **Activity**. Dev remains assigned. Asha retains its own owner and evidence.

Times come from a simulated event clock. Relative deadlines advance with actions. The demo supports complete recovery of a case. A different return count blocks confirmation until the discrepancy is reconciled. In production, derive each actor, timestamp and site permission from the authenticated service. The projection must keep ordinary uncovered demand separate from the remaining authorized replacements as new drivers commit.

## The decision that should be easy

Riya has 30 blankets in her vehicle. Asha has counted again and needs only 10. She is parked. Can she give the other 20 to Seva without missing Asha’s receiving window?

In the proposed trip, Seva receives 20 at 7:02 pm and Asha receives 10 at 7:21 pm, nine minutes later than the original arrival. Asha closes at 7:30 pm. **Nine minutes is both the extra travel time and the remaining margin in this example.** The revised badge says **9 min extra** to distinguish the detour from the time left before closing. Ask testers what the badge means without providing a hint.

The first screen shows a proposal. Accepting changes the trip. Reporting a handover asks someone else to count. Only confirmation changes the received total. A decline keeps the remaining Asha delivery and takes the surplus back to Udaan for a counted return.

## Why this layout

I compared three approaches by asking what a person could safely decide with the map hidden, the previous phone call forgotten or a second person acting at the same time. This was a design review. No field participants have been interviewed yet.

| Approach | Works well for | Likely mistake | Decision |
| --- | --- | --- | --- |
| Dispatch table on every screen | Comparing several incidents | A volunteer reads the request total as their assigned quantity | Keep detailed cases in dispatch |
| Map with pins as the main controls | Recognising where the extra stop fits | A failed map or overlapping pins hides an instruction | Keep an independent numbered list with quantities and deadlines |
| One decision beside the route | Seeing the effect of accepting or declining | A suggested delivery might look committed | Explicit proposal, comparison, parked review and acknowledgement by the shelter |

On a phone the map sits above the decision. On a wide screen the list and map share the same numbered stops. Once a count or coordinator decision is pending, the activity record takes priority over navigation. The labelled bundle and custody history connect the roles.

## Evidence that changed the interface

| Evidence | Product decision | How to challenge it |
| --- | --- | --- |
| [WeMakeDevs Blanket Run and judging criteria](https://www.wemakedevs.org/aws/winter) and [organiser’s project guide](https://www.wemakedevs.org/blogs/how-to-plan-a-cloud-project) focus attention on actual use and a working demonstration. The brief includes jackets as well as blankets. | Show the competing pickup and changed request in one continuous story. The prototype deliberately follows one blanket bundle. | Can someone explain the benefit after 20 seconds without hearing the words AWS or transaction? For jackets, test sizes and condition as separate stock lines. |
| [Delhi shelter board donation procedure](https://delhishelterboard.in/main/wp-content/uploads/2023/11/SOP-for-donation.pdf) describes a caretaker, slips and stock registers. [Logistics Cluster](https://log.logcluster.org/en/warehousing-documentation) distinguishes release, receipt and inventory records. | Display the bundle ID during release, one handover reference during receipt and a history of counts. Support confirmation through a verified call. | Have a caretaker reconcile a paper slip with the handover. Measure duplicate typing. This demo does not replace official records. |
| [412 Food Rescue volunteer guidance](https://412foodrescue.org/volunteering-best-practices/) describes collections divided across volunteers. [Food Rescue US](https://foodrescue.us/our-app/) shows volunteer claims and completion. | Put assigned person, physical quantity and bundle label together. Keep reserved stock on the shelf until pickup. | Give the centre 28 of an expected 30. Ask what remains on the shelf and what the shelter still needs. |
| [Uber India’s driver walkthrough](https://www.uber.com/in/en/drive/basics/how-to-take-trips/) separates an offer from the trip. [WHO’s road safety guidance](https://www.who.int/en/news-room/fact-sheets/detail/road-traffic-injuries) highlights phone distraction. | Show the cost of a detour, allow a decline and ask for a parked review. Avoid a countdown. | Inspect while stationary only. A checkbox cannot establish that a driver is stopped. A live release needs a safe notification policy. |
| [ODK Collect](https://docs.getodk.org/collect-filling-forms/) distinguishes local work from submitted records. [GOV.UK check answers](https://design-system.service.gov.uk/patterns/check-answers/) gives people a chance to inspect consequential actions. | Block shared changes during simulated disconnection. Review the route and quantities before committing. | Disable the map, then separately simulate disconnection. Directions should survive the first. Claims must pause in the second. |
| [HSE shift handover](https://www.hse.gov.uk/Humanfactors/topics/shift-handover.htm) stresses cross-checking and continuity. [ICRC humanitarian data handbook](https://www.icrc.org/en/data-protection-humanitarian-action-handbook) grounds the privacy review. | Record unresolved quantities in separate cases with evidence, owner, next action and review time. No beneficiary profiles, photos or real coordinates. | Pass the device to another person without narration. Ask who owes the next action on each case. Before a pilot, require receiving-owner acknowledgement and restrict site visibility. |
| [Nielsen’s usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/), [Krug’s overview](https://sensible.com/dont-make-me-think/) and [Norman’s book description](https://mitpress.mit.edu/9780262525671/the-design-of-everyday-things/) informed the inspection. | Number the same stops in the same order, name the next action and keep the consequence visible. | Cover the map and ask the driver to narrate the next two actions. Observe hesitation before offering help. |

The sources support the underlying practices. They do not establish how often Delhi volunteers encounter these problems, how much time KindWays saves or whether anyone will adopt it.

## Four roles, four questions

| Person | Decision | What success looks like |
| --- | --- | --- |
| Riya, volunteer | What do I take where, and can I decline? | Reads the next stop and count, compares the old trip, chooses a route while stopped and waits for confirmation. |
| Meera or Arjun, caretaker | What is missing and what has arrived? | Gives an absolute shortage before subtracting incoming deliveries. Confirms only the quantity seen. |
| Imran, collection centre | What may I release? | Matches KW-104 to Riya. Thirty reserved on a shelf of 30 leaves zero available. A counted release of 28 leaves two available. |
| Neha, coordinator | What needs intervention before the next shift? | Protects the original delivery, checks the surplus and can open replacement demand without returning missing goods to inventory. |

### Copy and visual rules

- **Needed now** is the physical shortage. **Coming** counts committed deliveries. **To arrange** excludes incoming and amounts still protected during review. A proposal alone contributes zero to its new destination.
- **Reported** means the volunteer spoke. **Confirmed** records a physical count. **Cleared for replacement** allows another delivery. The missing goods stay under investigation.
- Use Plus Jakarta Sans for headings and Inter for scanning quantities. Dark ink `#252139` carries instructions, purple `#5934CA` marks the next action, peach `#FFF0DF` highlights changes and green `#176643` on mint `#E8F7EE` confirms a check. Pair colour with a label, icon or number. Keep orange hearts in the identity and illustrations.
- Preserve keyboard focus, Escape dismissal, readable status text and a usable list when the map fails. Keep critical actions large. Before release, check secondary map controls on a physical phone, target 48 dp for frequent touch actions and test 200% text scaling. Review [Android accessibility](https://developer.android.com/develop/ui/compose/accessibility/api-defaults), W3C [target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), [contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html).
- The interface is English only. Test Hindi terminology with a local caretaker before adding translations. In particular, check how they describe blankets still missing versus blankets that have already been promised.

## Try to break the design

Choose a fresh scenario under **Demo** for each test. Change perspectives using the avatar or the inline prompts.

| Scenario | Try this | Required outcome |
| --- | --- | --- |
| A new stop | Compare Original and Proposed, accept, report and confirm 20 then 10. Repeat and decline. | Both receipts close the trip. Declining instead requires 10 delivered and 20 counted back at the centre. |
| One bundle, two drivers | Let Rahul claim first, then restart and claim as Riya. | Losing screen offers no pickup confirmation. Winning reservation leaves 30 on shelf and zero available. |
| A smaller request | Enter 10 at Asha, switch to dispatch, send the alternative. Check Seva before acceptance. | Only 10 remain protected for Asha. Seva’s 20 are proposed until Riya agrees. |
| A disputed handover | Enter 25 against 30. Review as coordinator. Authorize replacement only after a fresh count and closure of the handover. | Initially five are under review and zero can be replaced. Afterwards five can be replaced, five are still missing and zero return to stock. |
| Shift change | Hand off the first case to Dev. Read the other case. | Five and two remain traceable separately. Transferring responsibility for one leaves the other with Neha. |
| An outdated offer | Review as coordinator, cancel the other driver’s 15 and switch back to Riya. | The old offer stays expired even though 20 are free again. Dispatch must issue a new proposal. |

## Next usability session with Kartik

Recruit five people unfamiliar with the design, ideally including a centre worker and a caretaker. This is a proposed formative test. Use fictional details, no real deliveries, and stationary phones. Give the goal without naming a control. Record first action, time, wrong quantities, prompts and a short quote.

1. Show the opening screen for five seconds. Hide it. Ask “What changed, and is Riya committed yet?”
2. Ask “You cannot take the extra stop. Where will all 30 end up?” Then let the person use the screen.
3. Give a participant 25 counters against a reported 30. Ask them to record what they received.
4. Pass the result to another participant without a spoken explanation. Ask “What can be sent now? Who still needs to find something? What changes after a fresh count?”
5. Repeat a comparable incident using a prepared spreadsheet. Alternate which tool comes first. Keep quantities different and difficulty comparable.

**Proposed release gates.** At least four of five should identify both destinations and quantities without help within 15 seconds. Any false receipt, incorrect stock release, replacement before clearance or acceptance of a stale route stops sign-off. If someone misreads the extra time, retest explicit wording. If the spreadsheet wins on accuracy and speed, simplify the case view before adding features. Five participants will expose confusion, not measure population impact.

## Demo cut after backend integration

- **0–20 seconds** — Two authenticated phones claim KW-104. Show one actual winner and the unchanged losing account.
- **20–45 seconds** — Show the saved reservation and where AWS enforces it. Match the bundle and count at Udaan.
- **45–95 seconds** — Meera enters 10. Dispatch proposes Seva. Riya compares routes while parked, sees the extra time and accepts.
- **95–125 seconds** — Confirm both counted receipts. Show that the total is still 30.
- **125–160 seconds** — Introduce a separate disputed delivery. Explain why five can be replaced while the original five remain missing.
- **160–170 seconds** — Show verified test results and the people served. Leave ten seconds of headroom under the video limit.

## Engineering handoff

This is a React and TypeScript interaction model in one browser tab. Demo role switches, IDs, travel times, routing, other volunteers, phone calls and connection states are simulated. It uses no AWS credentials. It has no persistent writes, live navigation, production authorization or cross-device synchronization. The initial state resets on refresh.

Before connecting real accounts, replace the demo switcher with authenticated site membership. Load a consistent server snapshot. Protect inventory, demand and volunteer availability together. Bind both receipt channels to the same server-issued attempt. Preserve independent cases and durable command results. Recheck the version and receiving window on acceptance. If a request times out, show a pending state and recover the original result before inviting a retry. Route manually when timing is uncertain. Add a recovery workflow for partial returns and receipts above the expected count before field use.

### Reproduce the review

From the design folder, use a current Node.js 22.13+ or 24 installation.

```powershell
npm.cmd ci
npx.cmd playwright install chromium
npm.cmd run review
npm.cmd run dev
```

The build embeds its assets and dependency notices in `preview/KindWays.html`. The review runs 13 state tests, including 1,860 bounded quantity combinations, renders seven viewport sizes from 320 to 1440 pixels wide, exercises the browser journeys and runs automated accessibility scans on nine states. To generate the optional phone recording, run `node checks/record.mjs` with FFmpeg installed after building. Captures default to `captures/`. Automated results cannot certify accessibility, operational safety or real concurrency.
