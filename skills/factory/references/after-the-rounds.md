# After the rounds

## Iterations after the run

The user tried the main path before the full round (see `references/validation.md`); they often test again after the rounds pass and ask for follow-up changes.
Before naming an account for them to test on, check it can do what they will try, and say what state it is in.
Keep the environment up until the user says the iteration is done, and never edit code yourself, however small the change.
The agents have exited at their milestone: each batch of changes goes to a fresh session.
Changes are specified during the iteration and implemented only at its end: the spec stays the source of truth, and code changes mid iteration would restart the servers under the user while they test.

1. The user asks for a change while testing.
2. Write it into the spec first: the release notes when the change is visible, the tickets, and "Decided design" in `DESIGN.md`, and add it to the list "Changes since the last passed round".
   Ring nobody yet: an agent that is not rung does nothing, and needs no message to hold.
   When the spec needs an agent's knowledge (for example a contract delta), ask that one agent for it, marked PROPOSED; nobody changes code yet.
3. When the user says done, or a change blocks their testing, start a fresh implementer per repository on the collected changes; each records its commit on the list.
4. Then the whole suite runs again on the final code, with a case for each change on the list, and only then go to wrap-up.

The user may instead steer an implementer directly, change after change, in that agent's own session.
Then that session stays open while they steer, the implementer adds each instruction with its commit to the change list, and you write each one into `DESIGN.md` and the cases as it comes, without ringing anyone.
One round on the final code runs when the user says they are done or marks the PR ready, and you tell the user what is untested until it reports.
If the user changes a branch through a session of their own, its implementer reads the new head first and reruns its affected unit and integration tests before anything else: a review session rarely runs them all.

## Wrap-up

Closing takes minutes, because nothing is left for it that could be written when it happened:

- A design point that differs from its ticket is marked as such in `DESIGN.md` when it is written, and `DESIGN.md` keeps a "Release prerequisites" section from the day the design names one.
- Each tester's `report.md` is ready to post on its ticket when its tests have run.
- The environment's scripts include one that stops every server the run started, and nothing else.

You do not close the run in your own session: its context is the longest of the run, and closing is mechanical work.
On the user's word that the iteration is finished, do two things at once.
Tell the user what is left for them, from what you already hold: the release prerequisites, the decisions that wait, what the environment could not test.
Start a fresh session of the environment role, on its usual model, with the "Closing" section of its brief as its task and access to the tracker and the code host.

It closes the run and reports once, in ten lines at most:

1. It verifies each branch and PR: every commit is pushed, the PR description matches what was built, the files that had to stay untouched are still uncommitted.
2. It brings each ticket to what was built, from the marked points of `DESIGN.md`, with the release prerequisites and the release notes, and posts each tester's `report.md` on its ticket as a comment, for whoever touches this code next.
   Scripts that live only in the shared folder are lost with it: the comment carries the steps.
3. It stops what the run started: the servers through the stop script, then the agents still open.
   It starts nothing to close: a server of the run that is already down stays down.
   Closing deletes no data: test accounts, third party test objects and the local database stay, since the user or another run may still use them.
   It deletes them only when the user asks for it, by the ids the scripts recorded in `LOG.md`, and never the config objects the change needs in that test account (prices, offers): those are its setup, listed in the release prerequisites.
4. It records what the run cost as one line in `references/runs.md`: size, wall clock, usage per role, rounds, and the bugs found and by whom.

Your own part is what needs judgement, and it is short:

1. Before the closing starts: the release notes hold only lines a test proved (the coverage round mapped them), and the definition of done holds against the evidence, not against the agents' summaries.
2. After its report: read two of its claims yourself (a ticket, a PR), then tell the user the result with its evidence, the agents' open items unfiltered, and what still runs locally.
3. Close the workspace if the user agrees.
4. Fold what the run taught into the step of this skill where it applies, so the next run does it right; never as a separate list of problems.
   Helpers any next run would reuse (login, tokens, readers of external state, clock advances, account creation) go into the repository's environment docs or skill, through a change of their own.
