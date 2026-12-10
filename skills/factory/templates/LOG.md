# <Change name>: log

Written by the scripts alone: each restart, clock advance, account creation and test run appends its own line.
No agent writes here: what an agent has to say goes in its status line, its commit, its report or the design.

Line format: `- <HH:MM> <script>: <what it did, with the ids it created>`.
Read only the end (`tail -n 40 <shared>/LOG.md`) or search it (`grep -n <term> <shared>/LOG.md`).
Time is the machine's local time (<zone, for example UTC-3>), from `date +%H:%M`.
