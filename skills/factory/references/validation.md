# Validation

The user sees the change early, twice: the code on a draft PR, and the app by hand once the main path works.
AI written code needs their feedback early, and every change after a round costs another round and another wait for CI.

## Tests check themselves

The tester's rules are in `templates/brief-tester.md`. What they rest on:

- A case is written once as a test that checks its own result and ends in pass or fail: what the app shows, the external record, the resulting state.
  Nobody reads a printed page or a screenshot to decide, so running a case again costs no model call.
- What a case must find true comes from the design, the contract and the baseline, and is written before the change runs: a check written after looking at the app accepts whatever the app does, bugs included.
- Each case makes its own fresh account with the environment's script, so no case depends on another and they run in parallel.
- One command runs every case and prints a table of pass and fail with the external ids. A round is that command, and a model reads only the failures.
- A test waits for a condition (the text is there, the record exists), never for a fixed time.
- A test finds only what it was told to look for. So on its first round the tester also walks the main path itself and notes anything odd nobody asked about, and how a screen reads stays with the user, in their hand test.
- The cases worth keeping go to the implementer, who adds them to the repository's own end to end or scenario suite in its PR. A suite the repository already has is run in the rounds, not only extended.

## The rounds

1. Round 0, baseline: at launch, the tester runs the smallest case on the unchanged code.
   It proves the harness, login, data and grant path before the change exists, and surfaces environment problems while implementers are still busy.
   It also records what today's app shows on every screen the cases touch: the expected result of anything the change leaves untouched comes from this baseline, never from your brief, and you write in the cases only what changes.
   One baseline case compares a figure the app previews with the real external record, which catches a test account the app would not have made that way.
   Then, while the change is built, the tester writes every case as a test, and the command that runs them all.
2. Round 1, smoke: the few critical cases, marked in the tester brief: the main path of each headline release note line, per variant, usually one to three.
   It starts as soon as the code those cases need is running, and stops at the first failure for a fix.
3. Code review: an implementer whose affected tests are green pushes its branch and opens a draft PR at once, without waiting for the smoke round, says in the description which test rounds have not run yet, sets its status line to `needs <user>: code review`, and tells you.
   Do not wait for the other implementers or for anything else: tell the user at once, with the PR link, in one line.
   The user's feedback (PR comments or messages) goes to the implementer as it comes; it fixes, reruns its affected tests, pushes to the same PR, and answers each comment.
   Keep a `Code review` line in "Rounds" (`<passed PRs>/<PRs> running`) and mark it passed only when the user says the code is good to test.
   Marking a PR ready may start an automated review that blocks the merge until its findings are fixed and the block is lifted: read the PR's merge state, not only its checks, before telling the user it can merge.
4. Hand test: as soon as the smoke round passes, give the user an account that can do the main path, say what state it is in, and ask them to try it for ten minutes.
   Wording and feel are theirs to judge, and a change asked now costs only its build: asked after the full round, it costs the suite again and another wait for CI.
   Their changes go into the spec and the tests first, then the code.
5. Round 2, full: every case on the reviewed code, once the code review has passed and the hand test's changes are in.
   Keep the "Rounds" section of the coordination file current for every round (cases passed out of total, state).
6. Bug loop: a failure goes in "Bugs and questions" with steps, expected, seen, evidence, then one ring to the owner.
   The owner fixes, pushes to its PR, restarts with the environment's script and marks it fixed; the failed case runs again and must pass.
7. No review agents: agents never run review agents, review skills or review checklists on their own; reviewing is the user's, on the draft PRs.
   Agents' checks are the implementation's targeted tests (the unit and integration tests the change affects) and the tester's cases, nothing more.
   A later review from the user, after a round passed, is a code change like any other: the suite runs again.
8. Regression: any code change after a passed round runs the whole suite again on the final code, with a new case for what the change added. It is one command, so nothing justifies running a sample.
9. Coverage: before declaring done, check every release note line and the design's list of behaviours against the cases the suite holds, and add a case for anything none touches.
   When the change moves who a rule applies to, list every action in the client that can change its answer and test each in one page session, with no reload: a reload hides a client that kept the old answer.
   A joint task (a tester needing a trigger only the implementer knows) is arranged between those two agents directly, steps written in `DESIGN.md`; you do not relay.
10. Spot check: verify a sample of the tests' claims yourself against the external system (for example read two of the invoices they cite) before reporting success.
   Check the board too: before marking a round passed, every Plan item it covers is ticked in the file by its owner. An agent's report that it edited the board is checked in the file, not taken from its message: its edit can fail after it reports.
11. Definition of done: implementers' targeted tests green, every case passes on the final code, every behaviour covered or named as untestable, every commit pushed to its draft PR.

What a run cost is recorded at wrap-up in `references/runs.md`.

## Round triggers

Start round 1 as soon as the implementers its critical cases need say "ready for testing" on code that is running.
Start round 2 when the user has passed the code review of every draft PR and their hand test's changes are built, or when they tell you to run it, and that code is running.
A round is run by the tester session that wrote the tests if it is still warm, otherwise by a fresh one that runs the command and looks only at the failures.
Ring it to open the round: it does not watch the file.
