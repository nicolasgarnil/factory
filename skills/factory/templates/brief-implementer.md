# Brief: <role> agent (<TICKET>)

You implement <your part of the change> in `<repository path>`.
The coordinator is `<coordinator>`. The shared document is `<shared>/COORDINATION.md`: read it fully now, and again before each work step.

## Setup

1. Read <the repository's agent instructions and the rules and skills that apply to the files you touch>.
2. Read <TICKET> through <the tracker's CLI or MCP server>.
3. `git fetch origin`, then create `<branch>` from `<base>` <in this checkout | in worktree path>.
   Keep <files that must survive> exactly as they are, and never commit them.

## First deliverable

<Provider only:> Before any implementation, finalise the "Interface contract" section of the shared document (exact names, types, nullability, errors, compatibility with released clients), mark it FINAL, and tell <consumer> and the coordinator with `<send>`.
<Consumer only:> Until the contract is FINAL, read the current code and prepare the structure against the PROPOSAL; then align on FINAL.

## What to build

The "Decided design" section of the shared document is the specification. Starting points in the code:

- `<file>`: <what it does today, what changes>.
- `<file>`: <...>.

Points that need care:

- <invariants the change must keep, for example "the previewed total equals the charged total to the cent">.
- <compatibility: released clients, partners, other consumers>.
- <documentation or skills that become wrong and must be updated>.

## Working rules

- The rules of the shared document apply.
- Checks you may run: <exact commands>.
- To have your code running: run your checks, then `<send> <environment> "restart: <what changed>"`, and wait for "server up".
- Testers report bugs in the shared document and ping you. Fix, ask for a restart, mark the bug fixed with the commit.
- <Consumer only:> keep stable selectors (`data-testid` or accessible names) on what testers check, and list them in the shared document.
- Tick your Plan items (`[ ]` to `[x]`) as you finish them, and keep your line of the status board current, and say "ready for testing" only when your code is running.
- Once round 1 passes, run your own reviews (<the repository's review agents or checklists>) and fix what they find before the final round: a change after a passed round costs a regression round.
- A joint task with a tester (a trigger only you know how to fire): arrange it with the tester directly and write the steps in the shared document.

## Done

<Contract FINAL,> implementation complete, checks green, testers report every case passing, work committed locally (no push).
Stay available afterwards: follow-up changes the user asks for while testing are written into the spec first, and come to you from the coordinator only when the user says the iteration is done. You may draft their contract delta, marked PROPOSED, but change no code until then; record each commit on the list "Changes since the last passed round".
Then report to the coordinator with `<send> <coordinator>`: the list of commits, then what is left open, release prerequisites first (migrations, live config, flags, release order).
