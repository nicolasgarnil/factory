# factory

A Claude Code skill that turns one session into the coordinator of a small team of agents, and takes a designed change (a feature, a bug fix, a migration) through them until it works end to end.

- An environment agent owns third party test configuration, shared servers and ready test accounts.
- Implementer agents, one per repository or area, build the change against a contract written first.
- Tester agents prove it through the real app: a baseline round, the change round, a bug loop, regression and coverage rounds.
- Everyone works from one shared coordination file; the coordinator decides, unblocks and verifies.

It pays off when a change spans several repositories or needs proof through the real app; a small change one session can make and verify alone does not need it.

## Install

```
/plugin marketplace add nicolasgarnil/factory
/plugin install factory@nicolasgarnil
```

## Use

Start a session on your strongest model and give it a ticket with a settled design:

```
/factory TECH-1234
```

or say "run the factory on TECH-1234". It asks its questions once, with defaults, then launches and coordinates the agents.

## Runner

The skill needs a tool that starts interactive agent sessions you can watch and steer.
`skills/factory/references/runners/herdr.md` covers Herdr; for another tool, the coordinator maps the operations listed in `SKILL.md` and writes a runner file.

## Layout

- `skills/factory/SKILL.md`: the procedure.
- `skills/factory/references/`: the coordination loop, validation, what follows the rounds, what past runs cost, the bug fix variant and the runner files.
- `skills/factory/templates/`: the coordination file and one brief per role.
