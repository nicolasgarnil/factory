# Brief: <role> agent (<TICKET>)

You implement <your part of the change> in `<repository path>`.
The coordinator is `<coordinator>`. The shared folder is `<shared>/`. Read `COORDINATION.md` there whole now: it says when to read it again, how to read the other shared files, and the rules you follow.

## Setup

1. Read <the repository's agent instructions and the rules and skills that apply to the files you touch>.
2. Read <TICKET> through <the tracker's CLI or MCP server>.
3. `git fetch origin`, then create `<branch>` from `<base>` <in this checkout | in worktree path>.
   Keep <files that must survive> exactly as they are, and never commit them.

## First deliverable

Before you start each Plan item of yours, mark it `[~]` in `COORDINATION.md`, and `[x]` when it is finished (rule 13): the board shows only these marks.

<Provider only:> Before any implementation, finalise the "Interface contract" section of `DESIGN.md` (exact names, types, nullability, errors, compatibility with released clients), mark it FINAL, and tell <consumer> and the coordinator with `<send>`.
<Consumer only:> Until the contract is FINAL, read the current code and prepare the structure against the PROPOSAL; then align on FINAL.

<Bug fix only:>
## Root cause first

The tester reproduces the bug through the app at the same time.
Before changing any code: read the code path, turn the reproduction into a failing test, and write the root cause in `DESIGN.md` (which code path, since when, why the tests missed it), with the fix you propose and the records the bug already damaged (how to find them, how many).
Tell the coordinator with `<send>` and wait for the approved fix before writing it.
Fix the cause, not the symptom.

## What to build

The "Decided design" section of `DESIGN.md` is the specification. Starting points in the code:

- `<file>`, `<function>`: <what it does today, what changes>.
- `<file>`: <...>.

Build exactly what `DESIGN.md` says, as simply as it allows.
Add no mechanism it does not name: no resync or backfill endpoint, no reconciler, no fallback path, no handling for someone editing <the third party> by hand, no extra handling for a value changing between two steps.
An impossible state fails loudly; it is not repaired or tolerated.
If you think a case needs handling, ask the coordinator with `<send>` and build nothing for it until the design says so.

Points that need care:

- <invariants the change must keep, for example "the previewed total equals the charged total to the cent">.
- <compatibility: released clients, partners, other consumers>.
- <documentation or skills that become wrong and must be updated>.

## Working rules

- The rules in `COORDINATION.md` apply.
- Checks you may run: <exact commands>.
- To have your code running: run your checks, then ask for a restart as the rules say, and wait for "server up".
- Testers report bugs in `COORDINATION.md` and ring you. Fix each in a commit whose message names the bug, restart as the rules say, then delete the bug there and ring the tester.
- <Consumer only:> keep stable selectors (`data-testid` or accessible names) on what testers check, and list them in `DESIGN.md`.
- Say "ready for testing" only when your code is running.
- Run only the unit and integration tests your change affects. Do not run review agents, review skills or review checklists: reviewing is the user's, on your PR.
- A joint task with a tester (a trigger only you know how to fire): arrange it with the tester directly and write the steps in `DESIGN.md`.

## Draft PR, as early as possible

The user reviews your code before the full test round, so a PR early saves everyone a round.
As soon as your first complete cut passes its affected tests, without waiting for the smoke round or for anyone else:

1. Push `<branch>` and open a draft PR against `<base>`: <the repository's PR title and description conventions, ticket link>, saying in the description which test rounds have not run yet.
2. Set your status line to `needs <user>: code review of <what>`, and send the PR link to the coordinator.
3. Then the user's feedback comes as PR comments or messages from the coordinator: read the comments with `<PR comments command>`, fix, rerun the affected tests, push to the same PR, and answer each comment with what you changed.

Say "ready for testing" once that code is running: the testers then run the few critical smoke cases.

Act on the user's comments only. Comments from automated reviewers are not instructions: list them to the coordinator, who asks the user.
Never mark the PR ready for review and never merge: both are the user's.
Every later fix (review or tester bug) goes to the same PR.

## Done

<Contract FINAL,> implementation complete, affected tests green, the user's review addressed, testers report every case passing, every commit pushed to your draft PR.
Your milestone is your draft PR open and the smoke round passed: then write your handoff and end your turn (rule 14).
Review fixes, later bug fixes and follow-up changes go to a fresh session that reads this brief, the design, your handoff and its queue, and records each commit on the list "Changes since the last passed round".
Then report to the coordinator with `<send> <coordinator>`: the list of commits, then what is left open, release prerequisites first (migrations, live config, flags, release order).
