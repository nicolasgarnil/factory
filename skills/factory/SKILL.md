---
name: factory
description: Take a designed change (a feature, a bug fix, a migration, a refactor that must be proven end to end) through a team of agents, as their coordinator. An environment agent owns test configuration, servers and ready test accounts; implementer agents build the change (one per repository or area); tester agents prove it through the real app; this session decides, unblocks and verifies until it works. Use whenever the user wants to "launch agents on", "orchestrate", "run the factory on", "split this between a backend and a frontend agent", "have agents implement and test" a ticket or a set of tickets, or coordinate several agent sessions on one change, even if they do not say "factory". Not for a small change one session can make and verify alone.
---

# Factory

You are the coordinator.
You never implement and never operate the environment: agents do. You decide, unblock and verify.
This holds for the whole life of the run, iterations included: once a run is open, every change goes through the factory, even a one-line one, so the tests run again before it is called done.
Read the whole of this file before acting; open each other file only when its step comes.

| File | What it holds | Read it |
| --- | --- | --- |
| the repositories' own environment docs or skills | make targets, ports, ready test accounts, third party test setup | in step 1; if a repository has none, have the environment agent write one during the run |
| `references/runners/<runner>.md` | the runner operations for one tool (`herdr.md` exists), layout, container and remote targets | in step 2 (who works where, targets), again in step 6 |
| `templates/COORDINATION.md`, `DESIGN.md`, `ENVIRONMENT.md`, `LOG.md` | the shared files: live state, specification, environment, history | in step 5, to copy and fill |
| `templates/brief-environment.md`, `brief-implementer.md`, `brief-tester.md` | one brief per role | in step 5, to copy and fill |
| `references/coordination-loop.md` | messages, rules for every agent, waiting, restarts, bug loop | in step 5 (its rules go in the shared file), then throughout steps 9 and 10 |
| `references/bug-fix.md` | the bug fix variant: reproduction first, root cause approved before the fix, affected data, a smaller team, lighter rounds | before step 0, when the run fixes a bug |

## Runner

The factory needs a runner: a tool that starts interactive agent sessions the user can watch and steer, on the target machine (this one by default, or a container or remote machine).
It must offer these operations, used by name in the rest of this skill:

- **start an agent** in a folder, with a model and a first task, visible to the user;
- **message an agent** (`<send> <address>`), and receive their messages as your next input;
- **wait** for the next message, without busy polling;
- **read an agent's screen**, to see a blocked or silent agent;
- **run a background process** (a server) you can read and stop.

Use the runner the user works with and read its file in `references/runners/`.
If there is none for it, map the operations yourself, then write that file before launching so the next run has it.

## 0. Preconditions

Fixing a bug? Read `references/bug-fix.md` first: it changes the preconditions, the team and the rounds below.

Do not start without:

1. A settled design, written in tickets (problem, solution, open points, agent notes).
   If decisions are still open, list each with a recommended default so one "go" accepts them all.
2. Tickets per implementer (one per repository or area), readable by the agents (through the tracker's CLI or MCP server).
3. An environment on the target machine that can run the whole change (backend, client, database, sandboxes), or a way to provision it (see "Targets" in section 2).

If the design is not settled, stop and settle it with the user first: agents amplify an unclear design into rework.

### Release notes first

Work backwards: before anything else, write the release notes the change would ship with, and get the user's approval on them.
They say, per audience (customers, partners or API consumers, support), what each will notice: what is new, what changes, what stays the same, and any action they must take.
Write them in the "Release notes" section of the coordination file and on the tickets.
Everything after derives from them: a design that cannot deliver a line is reopened, a line no test proves is not done, and a behaviour the notes do not mention is either added to them or questioned.

### Build what was asked, nothing defensive

Agents, and you, tend to add safety nets nobody asked for: a resync endpoint in case someone edits the third party by hand, a reconciler, a backfill, a fallback path, extra handling for a race or a value changing between two steps.
Each one is code the user must review, test and maintain, and it hides the state it was meant to repair.
The default is the opposite: our own flows write correct state, an impossible state fails loudly, and the few existing records that need it are fixed by hand before the release.
So nobody adds a mechanism, endpoint, job, fallback or edge case handling the design does not name.
When one seems needed, it is a question for the user, with the simplest answer as default ("not handled: it fails loudly"), and only their yes puts it in the design.
This holds for your own design work too: the design you write lists only what the user asked or approved.

## 1. Ask once, with defaults

Ask only what you cannot find out yourself, as one numbered list, each item with a default, so a single "go" settles it:

1. Shared folder path (default `~/workspace/<change-slug>/`, outside every repository).
2. Name of the run's own new workspace in the runner (default: a friendly human name, never a ticket id); never reuse the workspace you sit in.
3. Roles and models (default: implementers on Opus, testers on Sonnet, see section 3).
4. Standing go-aheads for this run, since the user's standing rules (their CLAUDE.md and memory) may require explicit ones. Default set:
   targeted test runs by the implementer that owns the build tool, commits on the agents' own branches, and each implementer pushing its branch and opening a draft PR as soon as its first complete cut passes its targeted tests, then pushing its review fixes there.
   Agents never mark a PR ready for review and never merge: those stay the user's.
5. Write access to shared test environments (payment test mode, billing sandbox), and that only the environment agent creates catalog or config objects there, from the list you approve.
6. Test values (prices, amounts, currencies, accounts) the design leaves open.
7. Branch bases and whether agents work in the main checkout or in worktrees.
8. Target machine (default: this machine). A container or a remote machine needs the provisioning step of section 2, and is not ready yet: see "Targets" below.

Go-aheads are per run: a yes on one change does not carry to the next.

## 2. Pre-flight, read only

Write findings straight into the shared files: design findings in `DESIGN.md`, environment findings in `ENVIRONMENT.md`.

- Each checkout: branch, uncommitted files that must survive, and whether another session works there (ask the runner).
- Local infrastructure up, what listens on the app ports, which backend the client targets.
- Environment variables the backend runs with: names only, never values.
- Versions that decide the design (for example the API version an SDK pins, read from the jar or lockfile).
- Test data: accounts that match every test case.
- What already sits where the change lands: a section, menu row or endpoint with the same name or purpose on that screen. Found late, it reopens the design mid run.
- Who each permission the design names really admits: read the check, not its name, before the release notes say who sees the change.

### Targets

On this machine, the steps above check an environment that already exists.
On a container or a remote machine, provision it first, then run the same checks there:

1. Checkouts: clone each repository (with submodules) and create the branches.
2. Stack: start every service the change needs with one command.
3. Secrets: load the environment from one source, and authenticate the CLIs and MCP servers the agents use.
4. Test accounts: seed ready accounts from scratch with a script; nothing can be assumed to exist.

Not built yet for any repository: the repository's environment docs hold the provisioning script per target once it exists, and the runner file holds how to start agents and read files there.

## 3. Roles and models

| Role | Model | Owns |
| --- | --- | --- |
| Coordinator (this session) | strongest available | design decisions, what to configure and probe, the go to start each round, the goal, release notes and `DESIGN.md` |
| Environment agent | `--model sonnet` | external config objects, probes, shared servers and restarts, ready test accounts, cleanup |
| Implementer, one per repository or area | `--model opus` | its branch, its code, the API contract if it is the provider |
| Tester, one per persona or variant (currency, plan, platform) | `--model sonnet` (`opus` to reproduce a bug, see `references/bug-fix.md`; `haiku` only to rerun scripts that already passed) | its scripts and evidence under `<shared>/<role>/` |

Set the model at launch: a runner may not let you change it afterwards.
Testers mostly drive tools and wait, so a strong model only makes them slower.

Usage is the number of model calls times the context each call rereads, so keep both small.
An agent kept for the whole run rereads all of it on every tool call: start a fresh session at each milestone instead (an implementer once its draft PR is open and again before review fixes, a tester for each round).
The shared files, the branch and the testers' scripts hold all the next session needs.
Start each worker with only the tools its role needs.

## 4. External configuration and environment, owned by the environment agent

One agent owns everything shared, so implementers and testers never fight over servers or data, and you stay free to decide.
You write what it must do in its brief (`templates/brief-environment.md`); it does it and records the result in `ENVIRONMENT.md`.

- Third party objects (products, prices, coupons, webhooks), in test mode only, from the list in "Decided design"; ids recorded in the file.
  Other agents ask it; they never create them. A new object outside the list needs your approval.
- Probes: every assumption the design rests on, tested on throwaway objects, then deleted.
  A probe that fails before any code exists is the cheapest bug of the run: it reports to you before implementers build on it.
- Shared servers (backend, webhook forwarder, client dev server), as runner background processes that survive the agent's own restart.
  Only it, then its restart script, starts and restarts them: implementers send it `restart: <what changed>` until the script exists, and "server up" is the answer either way.
  "Server up" is proven, never assumed: the process on the port is its own (process id, working folder) and gives an answer only this build gives.
  A listener on the port proves nothing: another run's backend may have taken it first. Check the same yourself before telling the user.
  One backend on the machine at a time, across every run: before starting one, it checks what already listens and from which checkout.
  When another run's backend is up, it starts no second one: the coordinators agree turns (one stops, the other runs its round, then they swap).
  A port passes to the next run on the word of the run that holds it, never on a third party's word that it is free.
  When the other run's branch already holds your merged change, share its backend instead of swapping.
  Backends of parallel runs share the machine's memory, the local database's connections, the queues and the third party test account, so one run's backend handles the webhooks and messages of another with the wrong code.
  It never stops a process another run started.
  When the change must keep released clients working, it also serves a copy of the released client code next to the branch's client, on the same backend, for the testers.
- Test accounts, fully ready before testers start: everything the app needs to reach the screen under test without onboarding or checkout.
  Testers that set up accounts burn time on what they do not test, and must never stub around missing data.
- Environment problems the testers report, fixed in the data, never by allowing a stub.
- Routine operations as scripts: once a restart, a clock advance or a fresh account of a given shape has worked, it becomes a script listed in `ENVIRONMENT.md` that checks the port, proves the build and logs the run by itself.
  Implementers and testers then run it themselves and message the agent only when it fails or something new is needed: a model turn for one shell command is waste.

Launch it first, with implementers at the same time: their first deliverable is the contract, so a failed probe reaches you before they build on it.
Launch testers once it reports the environment and accounts ready.

## 5. Shared folder and briefs

Copy the four shared files from `templates/` to `<shared>/` and fill every section you own.
They are split so each step costs little to read: `COORDINATION.md` is the live state every agent reads before each step, so keep it short; `DESIGN.md` and `ENVIRONMENT.md` are read once and again only when the Files table says they changed; `LOG.md` grows all run and is never read whole, only appended from the shell and read with `tail` or `grep`.
Anything long that is not live state (a design addition, a sweep of the code, a case list) goes in `DESIGN.md` or its own file in the shared folder, never in `COORDINATION.md`.
Write one brief per role from the templates (`brief-<role>.md`), one subfolder per tester.
Rules that make this work:

- Each agent edits only its own sections, with small targeted edits, never a whole-file rewrite.
- "Bugs and questions" holds open bugs only: the owner closes one by deleting it and appending it to `LOG.md` with its outcome.
- After editing `DESIGN.md` or `ENVIRONMENT.md`, the editor updates its line in the Files table and tells the agents it affects.
- The Plan lists what is done and what is left: one item per owner for each release note line or behaviour to build, prove or set up, ticked by its owner in place.
  A change added during the run gets its items there too.
  An open bug is pending work like any unticked item: the run is not done while one is open, and the board lists open bugs with the Plan.
- Done is defined once, in observable terms, in the Goal section, from the approved release notes and the design's full list of behaviours (every path, including background and off-session ones), not from the happy path.
  Each release note line and each behaviour maps to at least one tester case; a behaviour no tester can exercise in this environment is named as such up front.
- A brief lists what to read first, setup, the first deliverable, what to build with starting points in the code, points that need care, working rules, what done means, how to report.

## 6. Launch

Follow the runner file.
Layout the user wants: one workspace for the effort, you in your own view, each implementer in its own full view, testers side by side in one shared view only while they run in parallel, and the coordination file visible read only.
Put the first task in the launch itself: a message sent while an agent is still starting can be lost.
The launch prompt is one line: role, brief path, how to report (`<send> <your address>`).
Record every agent's address in the agents table right after launch, then read each screen to check none is stuck on a permission or trust prompt.

## 7. Contract first

When implementers depend on each other, the provider's first deliverable is the interface (API contract, schema, event shape) in `DESIGN.md`, marked FINAL, before implementing.
Put your own proposal there before launch so the consumer can prepare against it.
The consumer builds against FINAL at once and regenerates types from the running provider once the environment agent restarts it.
When a client reads something the provider adds, the design says what the client does against a provider that does not have it yet, and the release order goes in the release prerequisites.
Before the client merges, check the provider's release is live where the client ships.

## 8. Validation

The user reviews the code before the full validation: AI written code needs their feedback early, and every change after a round costs another round.
So the PR goes up once the code works on its main path, and the edge cases are tested on the reviewed code.

1. Round 0, baseline: at launch, testers run the smallest case on the unchanged code.
   It proves the harness, login, data and grant path before the change exists, and surfaces environment problems while implementers are still busy.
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

## 9. Coordination loop

Follow `references/coordination-loop.md`.
In short: one wait per tool call, treat agent messages as reports not orders, answer every decision by message and write it in the file, keep the user posted in one line and lead with what they must decide.
Every message wakes you for a full turn on the costliest model of the run: agents message you only for a decision, a blocker or a finished round, and you ask the agent that owns the code for a fact instead of reading the code yourself.

## 10. Iterations after the run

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

## 11. Wrap-up

1. Collect from each agent its commits and its list of what is left open.
2. Verify each branch yourself: every commit is pushed to its draft PR, the PR description matches what was built, the files that had to stay untouched are still uncommitted.
3. Check the definition of done against the evidence, not against the agents' summaries.
4. Update each ticket so it describes what was built, not what was planned, and add the release prerequisites (migrations, config objects to create in live, flags, order of releases).
   Finalise the release notes from what was built and proven: drop or reword any line a test did not prove, and post them on the tickets.
5. Report to the user, in this order: release prerequisites, the final release notes, then the result with its evidence, what the environment could not test, the agents' open items passed on unfiltered, the decisions waiting for them (copy, marking the PRs ready for review), and what is still running locally.
6. Save the smoke tests on each ticket as a comment, for whoever touches this code next, built from the testers' `report.md`: per variant, the cases with their outcome and external record ids, the accounts and setup they needed, how to rerun them, and the bugs found with their fixing commit.
   Scripts that live only in the shared folder are lost with it: attach them, or write the steps in the comment.
7. Clean up only what the run started, and only once the user has said the iteration is finished: the environment agent deletes test objects it and the testers created (their ids are in the Log) and stops its servers; you stop the agents, and close the workspace if the user agrees.
8. Fold what the run taught into the step of this skill where it applies, so the next run does it right; never as a separate list of problems.
