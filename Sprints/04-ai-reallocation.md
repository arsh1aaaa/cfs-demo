# Sprint 4 — AI-assisted reallocation: scripted "Describe an issue"

> **Process rule:** One sprint at a time. When this sprint is done, stop and report. Sprint 5 does not start until the user explicitly says to proceed.

## Goal

Add the third reviewer action. For a single container, the reviewer types an issue in free text and gets back an AI-style suggested reallocation. They can accept it, refine the request, or fall back to manual reassign.

The responses are scripted, not a live model call, so the demo is reliable and needs no API key. Every suggestion is still computed from the real engine and the current, user-corrected space.

## In scope

### "Describe an issue" (per container only)
- A new action in the Reviewer panel, alongside Approve and Manual reassign.
- It opens a small conversation area scoped to the selected container: a free-text input plus the message history for this container.
- **Intent matching (keyword-based, forgiving of wording):**
  - "needs to be closer to the dock" (and variants) → suggests the **nearest free eligible slot to the dock on the north wall**, using the Sprint 2 `distanceToDock` and eligibility helpers. The suggested slot is highlighted on the floor-plan map, and the reply explains why, for example "CB2-01 is the closest eligible slot to the dock (≈ 18 m), with 22 / 25 CBM available."
  - "this slot is actually occupied" (and variants) → records the current slot as occupied using the **same correction mechanism as step 2**, with the reason "Reported during review". The slot shows the user-corrected marker and appears in the corrections log. It then suggests the **next eligible slot in the same zone**. If the zone has none, it says so and offers the nearest eligible slot elsewhere or manual reassign.
  - **Unrecognised phrase** → the generic fallback "I can suggest a nearby eligible slot — want me to?" with a Yes button. It never dead-ends.
- **Response actions:**
  - **Accept.** Applies the move through the same reducer action as manual reassign: status becomes `proposed`, with the reason "AI-suggested: <short reason>". Conflict rules still apply.
  - **Refine.** The reviewer types another message, and the next suggestion excludes slots already suggested.
  - **Manual.** Opens the Sprint 3 manual reassign picker for this container.
- A short simulated "thinking" delay and an "AI suggestion" label, while the panel still reads "AI recommends, reviewer decides".
- **Scope guard:** the input is visibly scoped ("Describe an issue with container X"). Whole-plan requests get a polite per-container-only reply.

## Deferred

| Item | Sprint |
|---|---|
| Plan-level approved state, "recorded in cFMS" output view with the export / import note, post-approval overwrite | 5 |
| Rules view | 5 |
| Final styling pass against the cFMS screenshots | 5 |

Permanently out of scope (brief §6): whole-plan natural-language replanning and any live LLM/API call.

## Review criteria (what you'll check)

1. "Describe an issue" appears in the Reviewer panel and is clearly tied to one container.
2. "this container needs to be closer to the dock" suggests the nearest free eligible slot to the north-wall dock, highlighted on the map with a sensible explanation. Accepting moves the container and shows the AI-suggested reason.
3. "this slot is actually occupied" records a correction (visible marker, log entry) and suggests another eligible slot in the same zone.
4. A random phrase gives the generic fallback, and "Yes" produces a valid suggestion.
5. Refine produces a different suggestion. Manual opens the manual picker.
6. Suggestions never break the rules: no wrong zone, no overfill, no blocked slots, no import/export mixing, no STAGE/KIOSK/HRS.
7. A whole-plan request is politely declined as out of scope.
8. It works with no network connection or API key.
