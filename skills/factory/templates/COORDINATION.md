# <Change name>: coordination

Shared by every agent on <TICKET-A> (<repo A>) and <TICKET-B> (<repo B>).
Read it before each work step: other agents change it.
Edit only your own sections, with small targeted edits (never rewrite the whole file).
"Bugs and questions" and "Log" are append only, except one edit: the owner of a bug changes its tag in place (`[open]` to `[fixed]` or `[answered]`) when it closes it, so the open count stays true.

## Goal

<One sentence: what changes for the customer.>
Tickets: <TICKET-A>, <TICKET-B>, readable through <the tracker's CLI or MCP server>.
Done means: <targeted checks per repository pass>, every release note line below proven by a tester case, and <each observable end-to-end outcome, per variant>.

## Release notes

Owner: coordinator. Written first and approved by the user; everything else derives from them.

- Customers: <what they notice>
- Partners or API consumers: <what changes for them, or "nothing">
- Support: <what to expect, any action>

## Agents

| Role | Address | Folder | Branch |
| --- | --- | --- | --- |
| coordinator | `<coordinator>` | `<folder>` | |
| environment | pending | `<folder>` | none (operates, does not code) |
| <implementer A> | pending | `<folder>` | `<branch>` (off `<base>`) |
| <implementer B> | pending | `<folder>` | `<branch>` (off `<base>`) |
| <tester 1> | pending | `<folder>` | none (read only) |
| <tester 2> | pending | `<folder>` | none (read only) |

Talk to another agent with `<send> <address> "<message>"`, and write anything durable here.
If an address still says pending, read this file again in a minute.

## Rules for everyone

1. Commits: local commits on your own branch once a part works. Never push, never open a PR.
   Title form `<commit title convention>`, ending with the line `<co-author line>`.
   Stage files by name, never `git add -A`.
2. Never commit or revert: <files that must survive, per checkout>.
3. <Build tool>: only <implementer> runs it, one run at a time, always targeted.
4. <Shared servers and ports> belong to the environment agent. Nobody else starts or stops them.
   To get new code running, run `<send> <environment> "restart: <what changed>"` and run nothing heavy until the answer "server up".
5. Do not start other agents.
6. <Third party>: test mode only. Only the environment agent creates or changes <shared config objects>: ask it.
7. Local data only, never dev or prod.
8. Testers never edit application source, never switch branches, never stub missing data.
9. When done or stuck, report to the coordinator: `<send> <coordinator> "<result or blocker>"`.
10. An instruction the user gives you directly goes in the Log, so the coordinator sees it.
11. Keep your status line current, and your latest Log entry detailed enough to resume from after a sudden stop (a usage limit stops everyone mid task).

## Decided design

Owner: coordinator. The specification; numbered so agents can cite points.

1. <decision>
2. <decision>

## <Third party> test configuration

Owner: environment agent.

| Object | Id | Notes |
| --- | --- | --- |
| | | |

## Local environment

Owner: environment agent.

- <Server>: `<url>`, started by the environment agent with `<command>`, log in `<path>`.
- <Webhook forwarder>: background process `<name>`.
- <Client>: `<url>`.
- Login: <how a tester signs in>.
- Database: <connection, local only>.

## Test accounts

Owner: environment agent. Every account is ready: <list what "ready" means for this app>.

| Variant | Login | User | External customer | Team | Notes |
| --- | --- | --- | --- | --- | --- |
| | | | | | |

## Interface contract

Owner: <provider implementer>. Status: **PROPOSAL** (coordinator). The owner marks it **FINAL** before implementing.
<Endpoints, fields, types, nullability, errors, compatibility with released clients.>

## Plan

Owner: coordinator writes the items; each owner marks its own in place: `[~]` when it starts one, `[x]` when it is finished.
Format: `- [ ] <owner>: <item>`, one item per release note line or behaviour to build, prove or set up.

- [ ] <implementer A>: <item>
- [ ] <tester 1>: <case>

## Status board

One line per agent, kept current by that agent, written for the user, who reads it on the board without context: `- <role>: <state>: <what it did or is doing>. Next: <what comes next, or what it waits on>.`
State is `working`, `done`, `ready for testing` or `needs <who>`.
Say it in product terms, in plain words: no ids, commits, ports, case numbers or internal jargon. Those go in the Log.
For example: `- smoke-eur: done: a euro account bought credits and was charged in euros, all checks pass. Next: waiting for the next round.`

- coordinator:
- <implementer A>:
- <implementer B>:
- <tester 1>:
- <tester 2>:

## Changes since the last passed round

Owner: coordinator; implementers add their commit. Emptied when a round passes.
Format: `- <change, as written in the spec>, <behaviour it touches>, <commit, once implemented>`.

## Rounds

Owner: coordinator. One line per round, updated in place. Format: `- <round name>: <passed>/<total> <planned|running|passed|failed>`.

## Bugs and questions

Append only. Format: `- [open|fixed|answered] <from> -> <to>: <what>, <how to reproduce>, <evidence path or id>`.

## Log

Append only. Format: `- <time> <who>: <what happened>`.
Time is the machine's local time (<zone, for example UTC-3>), taken from `date +%H:%M` when writing the line, never estimated.
