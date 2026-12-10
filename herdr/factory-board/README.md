# factory-board

A Herdr mod that shows a factory run at a glance, in its own tab, so you do not have to visit each agent's tab.

## What it shows

The tasks are the board; the agents are a detail.

- Header: the run name and one chip per agent of the Agents table, with its live status from Herdr (working, needs you, done, idle, gone, pending).
  Hovering a chip shows the agent's status board line; clicking it focuses that agent's terminal.
- Next to the name, when the folder holds a `DESIGN.md`: a switch between the tasks and the design, which the board renders as Markdown in place of the lanes.
- Under the name: task progress (Plan items done out of all), the current round with a progress bar (when the file has a "Rounds" section), open bugs and pending changes.
- A red line for every agent that waits on a person: its status board line says `needs <who>`, or its terminal is blocked on a prompt. Clicking it focuses that agent.
- The tasks in three lanes: to do (open bugs first), in progress, done. Each task is one row with its owner and its text; clicking it focuses the owner's terminal.
  "To do" keeps the Plan's order; "In progress" and "Done" show the latest change first.
  The board notes the time it sees a task change lane (kept per coordination file) and shows it on the row; a task whose change it did not see has no time and keeps the Plan's order.
  The lanes share the width equally, and one chip per owner filters them and says how many of its tasks are left.

The board rereads the file when its folder changes, and every 10 seconds while the window is visible.
Agent statuses update live.

## File format

The coordination file of the factory skill (`skills/factory/templates/COORDINATION.md`).
Every section is optional, and lines the board does not understand are skipped.

- Title: `# <name>: coordination`.
- `## Agents`: a table with a Role column and an Address (or Terminal) column holding the terminal address, for example `t7y`.
- `## Status board`: bullets `- <role> (`tNN`): <text>`; indented lines continue the bullet.
- `## Bugs and questions`: bullets `- [open|fixed|answered] <from> -> <to>: <what>`; only open ones are listed.
- `## Rounds`: bullets `- <round name>: <passed>/<total> <state>`, state one of planned, running, passed, failed.
  The running round is shown, else the last one.
- `## Changes since the last passed round`: one bullet per pending change.

## Install

```sh
ln -s ~/workspace/factory/herdr/factory-board ~/.config/herdr-app/mods/factory-board
herdr-app check ~/.config/herdr-app/mods/factory-board
```

## Open

Find the space id with `herdr-app ls`, then:

```sh
herdr-app do tab.new '{"name":"board","space":"<space id>","mod":"factory-board","props":{"file":"/absolute/path/COORDINATION.md"},"focus":false}'
```

A path starting with `~/` also works.
