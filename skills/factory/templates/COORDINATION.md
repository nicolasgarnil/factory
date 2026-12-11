# <Change name>: coordination

Shared by every agent on <TICKET-A> (<repo A>) and <TICKET-B> (<repo B>).
This file holds the live state of the run and your queue, and stays short: read it whole when you start and each time you finish a task, other agents change it.
Edit only your own sections, with small targeted edits (never rewrite the whole file).

## Files

The run's other files sit next to this one.
Read `DESIGN.md` and `ENVIRONMENT.md` whole once. Their owner updates the line below whenever the file changes; when a time moved since you last read that file, read it again.

| File | Holds | Owner | Changed |
| --- | --- | --- | --- |
| `DESIGN.md` | decided design, interface contract | coordinator; the contract's provider | <time>: <what> |
| `ENVIRONMENT.md` | <third party> configuration, local environment, test accounts | environment agent | <time>: <what> |
| `LOG.md` | what the scripts ran: restarts, clock advances, accounts made, test runs | the scripts | |

You never write to `LOG.md`: the scripts append their own lines. Read only its end (`tail -n 40`) or search it (`grep`), to trace what ran.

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

Ring another agent with `<send> <address> "<one line: where to read>"`: what you have to say goes in this file, never in the message.
If an address still says pending, read this file again in a minute.

## Rules for everyone

1. Commits: on your own branch once a part works. Implementers push to their own draft PR only; nobody marks a PR ready for review or merges.
   Title form `<commit title convention>`, ending with the line `<co-author line>`.
   Stage files by name, never `git add -A`.
2. Never commit or revert: <files that must survive, per checkout>.
3. <Build tool>: only <implementer> runs it, one run at a time, always targeted.
4. <Shared servers and ports> belong to the environment agent. Nobody else starts or stops them.
   To get new code running, run `<send> <environment> "restart: <what changed>"` and run nothing heavy until the answer "server up". Once `ENVIRONMENT.md` lists a restart script, run that instead.
5. Do not start other agents.
6. <Third party>: test mode only. Only the environment agent creates or changes <shared config objects>: ask it.
7. Local data only, never dev or prod.
8. Testers never edit application source, never switch branches, never stub missing data.
9. Message the coordinator only for a decision, a blocker, a finished round or your milestone reached, never for a finished task or a commit: `<send> <coordinator> "<what>"`. Progress goes to your status line; a bug goes straight to its owner.
   Never send an acknowledgement or news nobody acts on, and ring only an agent with work waiting: every message makes its reader reread its whole context.
10. An instruction the user gives you directly goes on the list "Changes since the last passed round", so the coordinator sees it.
11. Keep your status line current and save each part as it works (implementers commit): after a sudden stop (a usage limit stops everyone mid task) you resume from your status line and your files.
12. Edit a line of a shared file by matching its text, never by its line number: other agents move the lines.
13. Your queue is your unticked Plan items, the open bugs addressed to you and the changes that lack your commit. Read it when you start and each time you finish a task, not in between.
    Before you start a Plan item, mark it `[~]` in place; the moment it is finished, mark it `[x]`. The user follows the run on the board, which shows only these marks: work you do on an unmarked item is invisible.
14. When your milestone is reached and your queue is empty, write `<shared>/<your role>/HANDOFF.md` (about ten lines: branch, state, how to run your tests, what is open), say so on your status line, ring the coordinator once and end your turn.
    The coordinator closes your session; later work goes to a fresh one that reads your handoff.
15. Keep your context small, since every later call rereads it: read a line range (`sed -n`, `grep -n`) rather than a whole file, run checks so they print only failures and a summary (pipe to `tail` or `grep`), and send any output longer than about a hundred lines to a file you then search.
16. Batch: one command that runs several reads, checks or scripts in a row costs one call; a call per step costs a reread of your whole context each.

## Plan

Owner: coordinator writes the items; each owner marks its own in place: `[~]` when it starts one, `[x]` when it is finished.
Format: `- [ ] <owner>: <item>`, one item per release note line or behaviour to build, prove or set up.

- [ ] <implementer A>: <item>
- [ ] <tester 1>: <case>

## Status board

One line per agent, kept current by that agent, written for the user, who reads it on the board without context: `- <role>: <state>: <what it did or is doing>. Next: <what comes next, or what it waits on>.`
State is `working`, `done`, `ready for testing` or `needs <who>`.
Say it in product terms, in plain words: no ids, commits, ports, case numbers or internal jargon.
For example: `- smoke-eur: done: a euro account bought credits and was charged in euros, all checks pass. Next: waiting for the next round.`

- coordinator:
- <implementer A>:
- <implementer B>:
- <tester 1>:
- <tester 2>:

## Changes since the last passed round

Owner: coordinator; an agent adds an instruction the user gave it directly, and implementers add their commit. Emptied when a round passes.
Format: `- <change, as written in the spec>, <behaviour it touches>, <commit, once implemented>`.

## Rounds

Owner: coordinator. One line per round, updated in place. Format: `- <round name>: <passed>/<total> <planned|running|passed|failed>`.

## Bugs and questions

Open ones only. Append to add one. Format: `- [open] <from> -> <to>: <what>, <how to reproduce>, <evidence path or id>`.
The owner closes one by deleting it here: a fixed bug is named in the message of the commit that fixes it, and an answer that settles something is in `DESIGN.md`.
