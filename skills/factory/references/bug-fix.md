# Bug fix variant

A run for a bug follows `SKILL.md` with the changes below.
Use the factory only for a bug that needs the real app, several systems or a tester to prove; a bug one session can reproduce and fix alone does not need it.

## What changes

1. Preconditions: the ticket says what the customer saw, where (account, team, record ids, time), and what they expected.
   There is no design to settle yet: the root cause comes first, from the run.
2. Release notes: usually one line per audience, "X no longer happens", plus what support tells the customers who were affected.
   Approve them with the user as for any run.
3. Team: one implementer and one tester, each in two short sessions.
   Reproducing: launch the tester on Opus only when the report is vague (turning it into steps that show the bug takes exploration and judgement); when the ticket already holds a reproduction, launch it on Sonnet.
   The reproducing session exits once round 0 is reported; a fresh tester on Sonnet writes the cases and runs the rounds, starting from that report and its scripts.
   The implementer's first session reads the code path, writes the failing tests and the root cause, and exits; once the user approves the fix, a fresh implementer builds it from `DESIGN.md`.
   The new tester's brief names the Plan items it takes over, so it ticks them: a replacement does not know its predecessor's items are now its own.
   An environment agent only when the setup is heavy (third party config, several servers, test clocks); otherwise the tester prepares its own account and the implementer runs the server, and the briefs say so.
4. Round 0 is the reproduction: the tester reproduces the bug through the real app on the unchanged code, with evidence (what the UI showed, the external record, the resulting state).
   In parallel, the implementer reads the code path and turns the reproduction into a failing test, before changing any code.
   If neither reproduces it, stop and report to the user what was tried: never fix a bug nobody reproduced.
5. Root cause, approved before the fix: the implementer writes it in `DESIGN.md` ("Root cause": which code path, since when, why the tests missed it) and proposes the fix there; you check it against the reproduction and get the user's yes.
   Fix the cause, not the symptom: no tolerant read, no fallback, no retry, no resync around it (see "Build what was asked, nothing defensive").
6. Affected data: `DESIGN.md` lists the records the bug already damaged (how they are found, how many) and how each gets repaired: by default by hand, before or right after the release, from a list the environment agent or the implementer produces with read-only queries on local or approved sources.
   No backfill job unless the user asks for one.
7. Validation, lighter:
   - round 1, smoke: the reproduction case now passes, and the failing test is green;
   - draft PR and the user's code review, as in `references/validation.md`;
   - round 2: the cases next to the changed path (the same flow with other inputs, and what the fix could break), usually three to five, on the reviewed code.
   There is no coverage round beyond the release note and these cases.
8. Wrap-up adds the repair list for the affected data to the release prerequisites, and the root cause to the ticket.

## What stays

The shared files, the board, the space layout, the draft PR flow, "nothing defensive", "no review agents", and the iteration and wrap-up steps.
