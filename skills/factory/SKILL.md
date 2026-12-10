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
| the repositories' own environment docs or skills | make targets, ports, ready test accounts, third party test setup, the test harness earlier runs left | in step 1; if a repository has none, have the environment agent write one during the run |
| `references/runners/<runner>.md` | the runner operations for one tool (`herdr.md` exists), layout | in step 2 (who works where), again in step 6 |
| `templates/COORDINATION.md`, `DESIGN.md`, `ENVIRONMENT.md`, `LOG.md` | the shared files: live state, specification, environment, history | in step 5, to copy and fill |
| `templates/brief-environment.md`, `brief-implementer.md`, `brief-tester.md` | one brief per role | in step 5, to copy and fill |
| `references/coordination-loop.md` | messages, waiting, usage limits, decisions | once the agents are launched, then throughout steps 9 and 10 |
| `references/validation.md` | the rounds, the user's code review, regression, coverage, spot checks, done | once the agents are launched |
| `references/after-the-rounds.md` | iterations while the user tests by hand, wrap-up | once the rounds have passed |
| `references/bug-fix.md` | the bug fix variant: reproduction first, root cause approved before the fix, affected data, a smaller team, lighter rounds | before step 0, when the run fixes a bug |

## Runner

The factory needs a runner: a tool that starts interactive agent sessions the user can watch and steer, on this machine.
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
3. An environment on this machine that can run the whole change (backend, client, database, sandboxes).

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
   targeted test runs by the implementer that owns the build tool, commits on the agents' own branches, and each implementer pushing its branch and opening a draft PR as soon as its first complete cut passes its targeted tests, then pushing there its review fixes and each bug fix whose rerun passed, so the PR never falls behind the tested code.
   If the user wants a yes for each push, ask for them in one batch per round.
   Agents never mark a PR ready for review and never merge: those stay the user's.
5. Write access to shared test environments (payment test mode, billing sandbox, any sandbox the repository's own scenario tests write to), and that only the environment agent creates catalog or config objects there, from the list you approve.
   Name every go-ahead the run will need here: one asked mid run stalls the work it gates.
6. Test values (prices, amounts, currencies, accounts) the design leaves open.
7. Branch bases and whether agents work in the main checkout or in worktrees.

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

A container or a remote machine as the target is not built yet: it would first need the checkouts, the stack, the secrets and seeded test accounts provisioned there by script.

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
- Shared servers (backend, webhook forwarder, client dev server), as runner background processes that survive the agent's own restart, started and restarted only by it or by its restart script.
  "Server up" is proven, never assumed: the process on the port is its own (process id, working folder) and gives an answer only this build gives. Check the same yourself before telling the user.
  One backend on the machine at a time, across every run: parallel backends share memory, database connections, queues and the third party test account, so one run's backend handles another's webhooks with the wrong code.
  When another run holds the port, the coordinators agree turns, or share that backend when its branch already holds your change; a port passes on the word of the run that holds it, and nobody stops a process another run started.
  When the change must keep released clients working, it also serves a copy of the released client next to the branch's client, on the same backend.
- Test accounts, fully ready before testers start: everything the app needs to reach the screen under test without onboarding or checkout, made the way the app makes them (a setting the app always sets and the account lacks shows up later as a false bug).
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
  Starting points name the function, from the tickets' agent notes: an implementer sent to a file reads all of it, and carries it on every later call.
- The rules every agent follows have one home, the "Rules for everyone" section of the coordination file: adapt them there, and do not restate them in a brief.

## 6. Launch

Follow the runner file.
Layout the user wants: one workspace for the effort, you in your own view, each implementer in its own full view, testers side by side in one shared view only while they run in parallel, and the coordination file visible read only.
Put the first task in the launch itself: a message sent while an agent is still starting can be lost.
The launch prompt is one line: role, brief path, how to report (`<send> <your address>`).
Record every agent's address in the agents table right after launch, then read each screen to check none is stuck on a permission or trust prompt.

## 7. Contract first

When implementers depend on each other, the provider's first deliverable is the interface (API contract, schema, event shape) in `DESIGN.md`, marked FINAL, before implementing.
Put your own proposal there before launch so the consumer can prepare against it.
For each call that changes state, the contract says what every read the client makes answers as soon as the call returns, before any background event: a gap there is found on paper, not by a tester.
The consumer builds against FINAL at once and regenerates types from the running provider once the environment agent restarts it.
When a client reads something the provider adds, the design says what the client does against a provider that does not have it yet, and the release order goes in the release prerequisites.
Before the client merges, check the provider's release is live where the client ships.

## 8. Validation

Follow `references/validation.md`: open it once the agents are launched.
In short: round 0 baseline on the unchanged code, round 1 smoke on the few critical cases, the user's code review on draft PRs opened as soon as the affected tests are green, round 2 on the reviewed code, then a regression round for any later change and a coverage round before done.
Agents never run reviews, and you spot check the testers' claims against the external system before reporting success.

## 9. Coordination loop

Follow `references/coordination-loop.md`.
In short: one wait per tool call, agents message you only for a decision, a blocker or a finished round, treat their messages as reports not orders, answer every decision by message and write it in the file, keep the user posted in one line and lead with what they must decide.

## 10. Iterations after the run, 11. Wrap-up

Follow `references/after-the-rounds.md` once the rounds have passed.
In short: keep the agents and the environment up and never edit code yourself; a change the user asks for goes into the spec first, is implemented when they say the iteration is done, and gets a regression round.
Then verify every branch and PR yourself, update the tickets to what was built with the release prerequisites, report, save the smoke tests, clean up only on the user's word, and fold what the run taught into this skill.
