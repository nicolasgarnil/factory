# factory-board

A Herdr mod that shows a factory run at a glance, in its own tab, so you do not have to visit each agent's tab.

## What it shows

- Header: the run name, the current round with a progress bar (when the file has a "Rounds" section), open bugs, pending changes, and how many agents work or need you.
- One card per agent of the Agents table: role, address, live status from Herdr (working, needs you, done, idle, gone, pending), and its status board line.
- A blocked agent's card is outlined and tinted in the theme's blocked color.
- Clicking a card focuses that agent's terminal.
- Open bugs: who filed it, for whom, and the start of the text.
- The latest 15 Log entries, newest first, with inline code rendered and long entries wrapped.

The board rereads the files when their folder changes, and every 10 seconds while the window is visible.
Agent statuses update live.

## File format

The coordination file of the factory skill (`skills/factory/templates/COORDINATION.md`).
Every section is optional, and lines the board does not understand are skipped.

- Title: `# <name>: coordination`.
- `## Agents`: a table with a Role column and an Address (or Terminal) column holding the terminal address, for example `t7y`.
- `## Status board`: bullets `- <role> (`tNN`): <text>`; indented lines continue the bullet.
- `## Bugs and questions`: bullets `- [open|fixed|answered] <from> -> <to>: <what>`; only open ones are listed.
- Log: bullets `- HH:MM <who>: <what>`, appended in order; indented lines continue the entry.
  Read from `LOG.md` in the same folder when it exists, else from the file's `## Log` section.
- `## Rounds`: bullets `- <round name>: <passed>/<total> <state>`, state one of planned, running, passed, failed.
  The running round is shown, else the last one.
- `## Changes since the last passed round`: one bullet per pending change.

"Newest first" follows the order of the Log in the file, not the times written in it.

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
