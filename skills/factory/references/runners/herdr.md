# Runner: Herdr

How to perform the runner operations of `SKILL.md` with Herdr: `hc` (herdr-core) runs terminals and agents, `herdr-app` arranges what the person sees.
Read `hc --skill` and `herdr-app --skill` first: they are the current manuals and win over this file when they differ.
Check `herdr-app commands` for the exact argument names before each new command.

## Operations

| Operation | Herdr |
| --- | --- |
| Address | a terminal id (`t7n`); yours is `$HC_TERMINAL_ID` |
| Who works where | `hc ls --table` |
| Start an agent | see "Layout and launch" |
| Message an agent | `hc send <t> "<text>"`; the agent receives it wrapped in `<hc from="tNN">` |
| Wait for messages | `hc wait <a working agent> --timeout 560`, foreground, one per tool call (`--children` sees no agent started through `herdr-app`) |
| Read an agent's screen | `hc read --lines 0 <t>` (visible screen), `--lines 100` for history |
| Background process | `hc run --bg --outlive-parent --name <name> --cwd <folder> <command>` (without `--outlive-parent` it dies with the agent that started it), then `hc wait <name> --output "<ready line>"`, `hc read <name> --lines 50` |
| Stop what you started | `hc kill <t>; hc rm <t>` |

In briefs and the shared files, `<send> <address>` becomes `hc send <t>`.

## Behaviours to plan around

- `hc send` wraps text in `<hc>` tags, so `/model` or any slash command arrives as plain text: choose the model at launch.
  Switching a running agent works only by typing keys into it (`hc keys`), and Claude Code then rewrites the user's default model in its settings: put the default back afterwards.
- A send to an agent still starting up can be lost: put the first task in the launch, never in a later send.
- A worker started with the user's whole configuration carries every connector in its context on each call: launch testers and the environment agent with `--strict-mcp-config` and only the servers the role needs.
- To shrink a long session at a milestone, start a new agent in the same folder with a one-line task that points at its brief, the old session's handoff and its queue on the board, then close the old one.
  `/compact` reaches a running agent only as typed keys (`hc keys`), while it is idle.
- Agents started through `herdr-app` are not hc children of the coordinator, so no wait tells you when one blocks or exits: read the status board and each worker's screen between waits.
- A foreground `hc wait` moves to the background when the person types: start no second wait until it reports.
- An agent whose screen shows its turn done with a shell still running has stalled on a background command that never returned: after a few minutes, message it to stop that shell and read what it left.
- `hc wait <t>` on an agent that is already idle returns at once: wait on an agent that is working, or end the turn when only the user can move things.

## Layout and launch

Target: one space with a friendly human name (never a ticket id), holding:

- the coordinator in its own tab;
- the environment agent and each implementer in their own full tab, named after the role, never split;
- the testers in one `testers` tab, split side by side only while they run in parallel (a single tester gets an unsplit tab);
- the factory board in a `board` tab: a summary of the coordination file and every agent's live status (see below).


Always create a new space for the run, at launch.
Never add the run's tabs to the space you happen to sit in, and never rename it: it is usually the user's own repository space, with tabs of theirs.

```sh
herdr-app do space.new --name "<friendly name>" --folder <shared folder> --focus false
```

The reply gives the new space id.
Then move yourself into it: a running terminal changes space without a restart, and keeps its address.

```sh
herdr-app do space.select --id <run space>
herdr-app do terminal.park --terminal $HC_TERMINAL_ID
herdr-app do terminal.keep --terminal $HC_TERMINAL_ID --place tab
herdr-app do tab.rename --id <tab from the keep reply> --name coordinator
herdr-app do tab.move --id <that tab> --index 1
```

`terminal.keep` puts the terminal in a new tab of the selected space, so select the run space first.
Wait a second between park and keep.
Close the empty shell tab `space.new` made (`tab.close` with `--confirmed true`).
The same park, select, keep moves an agent already started elsewhere.

Each implementer, in its own tab:

```sh
herdr-app do tab.new --space <run space> --name <role> --folder <repo folder> \
  --argv '["claude","--model","opus","--permission-mode","auto"]' \
  --task "<one line prompt>" --focus false
```

First tester the same way, in a tab named `testers` with `--model sonnet`.
`pane.split` takes no folder and no task, so each further tester starts through a login shell, split right from the first tester's pane id in the reply:

```sh
herdr-app do pane.split '{"direction":"right","pane":"<tester pane 1>","argv":["zsh","-lic","cd <folder> && exec claude --model sonnet --permission-mode auto '\''<one line prompt>'\''"]}'
```

Build the JSON with a short script (Python `json.dumps`) when the prompt has quotes.

Board tab: the `factory-board` mod of this plugin (`herdr/factory-board/` at the repository root) is built around the tasks: the Plan and the open bugs in three lanes (to do, in progress, done) with a filter per owner, above them task and round progress, open bugs, pending changes and a line for every agent that waits on a person, one small chip per agent with its live status (hover for its status line, click to focus it), and a switch that shows `DESIGN.md` rendered in place of the lanes.
Install it once by linking the mod folder into Herdr's mods folder, then open it on the run's file:

```sh
ln -s <plugin root>/herdr/factory-board ~/.config/herdr-app/mods/factory-board
herdr-app do tab.new '{"name":"board","space":"<run space>","mod":"factory-board","props":{"file":"<shared>/COORDINATION.md"},"focus":false}'
```

An agent table row that says it is not part of the run is left off the board.

After launch, `herdr-app ls` maps each pane to its terminal id: write the ids in the agents table, then `hc read --lines 0 <t>` on each to check it is not stuck on a trust or permission dialog.
