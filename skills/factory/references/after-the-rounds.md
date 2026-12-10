# After the rounds

## Iterations after the run

The user often tests by hand after the rounds pass and asks for follow-up changes.
Before naming an account for them to test on, check it can do what they will try, and say what state it is in.
Keep the agents and the environment up until the user says the iteration is done, and never edit code yourself, however small the change.
Changes are specified during the iteration and implemented only at its end: the spec stays the source of truth, and code changes mid iteration would restart the servers under the user while they test.

1. The user asks for a change while testing.
2. Write it into the spec first: the release notes when the change is visible, the tickets, and "Decided design" in `DESIGN.md`, and add it to the list "Changes since the last passed round".
   Agents may complete the spec part (for example a contract delta marked PROPOSED), but nobody changes code yet.
3. When the user says done, send the collected changes to the implementers that own the repositories; each records its commit on the list.
4. Then the testers run a regression round sized to everything on the list, and only then go to wrap-up.

The user may instead steer an implementer directly, change after change, in that agent's own session.
Then the implementer forwards each instruction with its commit, you write each one into `DESIGN.md`, the tester brief and the change list as it comes, and the testers hold and re-script instead of running a round per change.
One round on the final code runs when the user says they are done or marks the PR ready, and you tell the user what is untested until it reports.
If the user changes a branch through a session of their own, its implementer reads the new head first and reruns its affected unit and integration tests before anything else: a review session rarely runs them all.

## Wrap-up

1. Collect from each agent its commits and its list of what is left open.
2. Verify each branch yourself: every commit is pushed to its draft PR, the PR description matches what was built, the files that had to stay untouched are still uncommitted.
3. Check the definition of done against the evidence, not against the agents' summaries.
4. Update each ticket so it describes what was built, not what was planned, and add the release prerequisites (migrations, config objects to create in live, flags, order of releases).
   Finalise the release notes from what was built and proven: drop or reword any line a test did not prove, and post them on the tickets.
5. Report to the user, in this order: release prerequisites, the final release notes, then the result with its evidence, what the environment could not test, the agents' open items passed on unfiltered, the decisions waiting for them (copy, marking the PRs ready for review), and what is still running locally.
6. Save the smoke tests on each ticket as a comment, for whoever touches this code next, built from the testers' `report.md`: per variant, the cases with their outcome and external record ids, the accounts and setup they needed, how to rerun them, and the bugs found with their fixing commit.
   Scripts that live only in the shared folder are lost with it: attach them, or write the steps in the comment.
   Helpers any next run would reuse (login, tokens, readers of external state, clock advances, account creation) go into the repository's environment docs or skill, so the next run's testers write only their cases.
7. Clean up only what the run started, and only once the user has said the iteration is finished: the environment agent deletes test objects it and the testers created (their ids are in the Log) and stops its servers; you stop the agents, and close the workspace if the user agrees.
8. Fold what the run taught into the step of this skill where it applies, so the next run does it right; never as a separate list of problems.
