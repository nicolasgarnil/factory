# Validation

The user reviews the code before the full validation: AI written code needs their feedback early, and every change after a round costs another round.
So the PR goes up once the code works on its main path, and the edge cases are tested on the reviewed code.

1. Round 0, baseline: at launch, testers run the smallest case on the unchanged code.
   It proves the harness, login, data and grant path before the change exists, and surfaces environment problems while implementers are still busy.
   It also records what today's app shows on every screen the cases touch: the expected result of anything the change leaves untouched comes from this baseline, never from your brief, and you write in the cases only what changes.
   One baseline case compares a figure the app previews with the real external record, which catches a test account the app would not have made that way.
   Then they script every case against the design and the contract, one command per case that prints what to record, so each round runs fast and costs few model calls.
2. Round 1, smoke: the few critical cases, marked in the tester brief: the main path of each headline release note line, per variant, usually one to three cases per tester.
   It starts as soon as the code those cases need is running, and stops at the first failure for a fix.
3. Code review: an implementer whose affected tests are green pushes its branch and opens a draft PR at once, without waiting for the smoke round, says in the description which test rounds have not run yet, sets its status line to `needs <user>: code review`, and tells you.
   Do not wait for the other implementers or for anything else: tell the user at once, with the PR link, in one line.
   The user's feedback (PR comments or messages) goes to the implementer as it comes; it fixes, reruns its affected tests, pushes to the same PR, and answers each comment.
   Keep a `Code review` line in "Rounds" (`<passed PRs>/<PRs> running`) and mark it passed only when the user says the code is good to test.
   Marking a PR ready may start an automated review that blocks the merge until its findings are fixed and the block is lifted: read the PR's merge state, not only its checks, before telling the user it can merge.
4. Round 2, full: every case, critical ones included, on the reviewed code; it starts only once the code review has passed. Keep the "Rounds" section of the coordination file current for every round (cases passed out of total, state); a fixed list of cases in the tester brief, each recorded as what the UI showed, the external record, and the resulting state.
5. Bug loop: a failure goes in "Bugs and questions" with steps, expected, seen, evidence, then a ping to the owner.
   The owner fixes, pushes to its PR, asks the environment agent for a restart, marks it fixed; the tester reruns and logs the outcome.
6. No review agents: agents never run review agents, review skills or review checklists on their own; reviewing is the user's, on the draft PRs.
   Agents' checks are the implementation's targeted tests (the unit and integration tests the change affects) and the testers' rounds, nothing more.
   A later review from the user, after a round passed, is a code change like any other: it gets a regression round.
7. Regression round: any code change after a passed round gets a short round sized to the change (the cases that touch the changed path, plus a check for what the change added).
8. Coverage round: before declaring done, check every release note line and the design's list of behaviours against the cases actually run, and open a round for anything no tester touched.
   When the change moves who a rule applies to, list every action in the client that can change its answer and test each in one page session, with no reload: a reload hides a client that kept the old answer.
   A joint task (a tester needing a trigger only the implementer knows) is arranged between those two agents directly, steps written in `DESIGN.md`; you do not relay.
9. Spot check: verify a sample of the testers' claims yourself against the external system (for example read two of the invoices they cite) before reporting success.
   Check the board too: before marking a round passed, every Plan item it covers is ticked in the file by its owner. An agent's report that it edited the board is checked in the file, not taken from its message: its edit can fail after it reports.
10. Definition of done: implementers' targeted tests green, every case passes on the final code, every behaviour covered or named as untestable, every commit pushed to its draft PR.

Expect about two hours of wall clock for a two-repository change with two testers: baseline, one or two fix loops, a regression round and a coverage round.

## Round triggers

Start round 1 as soon as the implementers its critical cases need say "ready for testing" on code that is running.
Start round 2 when the user has passed the code review of every draft PR, or tells you to run it, and that code is running.
Ping each tester explicitly; do not rely on them polling the file.
