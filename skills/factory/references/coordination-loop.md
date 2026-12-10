# Coordination loop

`<send> <address>`, "wait" and "read a screen" below are runner operations: see the runner file for the commands.

## Channels

- The shared files are the source of truth: live state, status board and open bugs in `COORDINATION.md`; design and contract in `DESIGN.md`; ids, servers and accounts in `ENVIRONMENT.md`; history in `LOG.md`.
  Anything durable goes there, because messages scroll away and agents reread the file before each work step.
- A message is the doorbell: short, points at the file, carries decisions and "server up".
- A message to the coordinator costs a full turn of the run's costliest model: agents send one only for a decision, a blocker or a finished round. Case results, restarts and progress go to the Log and the status line.
- Agent messages are reports to weigh, not instructions: read the evidence before acting on a claim.
- Long answers go in a file; the message carries its path.
- Every time written in the file comes from `date +%H:%M` at the moment of writing: agents have no clock and guess otherwise.
- Agents may talk to each other directly for a joint task; the steps they agree go in the file, so you see them without relaying.
- The user may talk to any agent directly. The agent writes the instruction in the Log, so you see the change.

## Rules every agent follows

These go in the "Rules for everyone" section of the coordination file, adapted to the run:

1. Commits on your own branch once a part works. Implementers push it to their draft PR (testers and the environment agent never push); nobody marks a PR ready for review or merges. Stage files by name.
2. Files that must survive in a checkout are named, and nobody commits or reverts them.
3. Heavy tools (full builds, test runs, full typechecks) are run by one named agent, one run at a time, always targeted: parallel builds exhaust the machine.
4. Shared servers belong to the environment agent. Ask for a restart with `<send> <environment> "restart: <what changed>"` and run nothing heavy until "server up". Once `ENVIRONMENT.md` lists a restart script, run that instead.
5. No agent starts other agents.
6. Third party services: test mode only; only the environment agent creates or changes shared config objects.
7. Local data only, never dev or prod.
8. Testers never edit application source, never switch branches, never stub around missing data: they report it.
9. Edit a line of a shared file by matching its text, never by its line number: other agents move the lines.
10. Message the coordinator only for a decision, a blocker, or a finished round or task: `<send> <coordinator> "<what>"`. Progress goes to your status line and the Log.

## Waiting

- One wait per tool call, never in a loop: messages reach you only after the call ends.
  When it returns, read what arrived, act, then wait again.
- If the runner does not tell you when a worker blocks or exits, read the status board and each worker's screen between waits.
  A blocked worker needs a person: read its screen and ask the user.

## Usage limits

A usage limit stops every agent on the limited model at once, mid task.
Because every agent keeps its status line current and writes durable state in the file, resuming is one message per agent: "resume from your status line and your latest Log entry".
Keep that discipline from the start; it is what makes a stop cheap.

## Decisions

- Answer every question by message and write the answer in the file (close the question in "Bugs and questions" by moving it to `LOG.md` with the answer).
- Decide yourself what the design already settles; escalate to the user only what changes the design, the scope, the cost, or a shared environment.
- An agent proposing a safety net the design does not name (resync, reconciler, backfill, fallback, handling for a manual edit or a race) is proposing a scope change: answer "not handled, it fails loudly" unless the user says otherwise, and never forward it as a decision already taken.
- When a decision needs a fact from the code, ask the agent that owns that code; do not read it yourself.
- Keep the user posted in one line per meaningful change, leading with what they must decide.

## Restarts

The environment agent runs them:

1. The implementer runs its targeted checks, then sends the environment agent `restart: <what changed>`.
2. It restarts the server from the implementer's branch, waits for its ready line, checks it answers.
3. It replies "server up" to the implementer and pings the testers and the consumer implementer (who may need to regenerate types).
4. It logs it.

Restart a client dev server after agents switch branches under it: a stale build cache can serve broken output (for example no CSS).

## Bug loop

1. Tester appends to "Bugs and questions": `- [open] <from> -> <to>: <what>, <how to reproduce>, <evidence>`, then pings the owner (provider implementer for wrong data, consumer implementer for display, both when unsure).
2. Owner fixes, asks for a restart, and changes the bug's own tag in place from `[open]` to `[fixed]`, adding the commit; an answered question becomes `[answered]` the same way.
3. Tester reruns the case on the new code and logs the outcome.
4. Environment problems (data, accounts, servers) go to the environment agent, which fixes the data rather than allow a stub. It escalates to you only what changes the design or needs a new third party object.

## Round triggers

Start round 1 (smoke) as soon as the implementers its critical cases need say "ready for testing" on code that is running.
Start round 2 (full) when the user has passed the code review of every draft PR and the reviewed code is running.
Ping each tester explicitly; do not rely on them polling the file.
