# Runs

One line per finished run, added at wrap-up, so the next run can tell whether a change to this skill helped.
Usage is weighted tokens per role, from each session's usage report or transcript; say when a figure is partial.

| Date | Change | Size and method | Wall clock | Usage per role | Rounds | Bugs found before merge |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-10 | a billing feature across an API, a desktop client and its strings, with a payment sandbox | full: 2 implementers, 2 testers, an environment agent kept all run; testers judged every run by reading output, agents lived the whole run | about 6 h from launch to the last merge | partial, measured two thirds through: API implementer 9.3M, desktop implementer 6.0M, coordinator 4.5M, environment 3.2M, testers 4.3M | baseline, smoke, full (20 cases), regression (2 short ones) | 3 by the testers, 1 by the user by hand after the full round, 1 by CI |
