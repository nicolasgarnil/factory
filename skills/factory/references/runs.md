# Runs

One line per finished run, added at wrap-up, so the next run can tell whether a change to this skill helped.
Usage is weighted tokens per role, from each session's usage report or transcript; say when a figure is partial.

| Date | Change | Size and method | Wall clock | Usage per role | Rounds | Bugs found before merge |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-10 | a billing feature across an API, a desktop client and its strings, with a payment sandbox | full: 2 implementers, 2 testers, an environment agent kept all run; testers judged every run by reading output, agents lived the whole run | about 6 h from launch to the last merge | partial, measured two thirds through: API implementer 9.3M, desktop implementer 6.0M, coordinator 4.5M, environment 3.2M, testers 4.3M | baseline, smoke, full (20 cases), regression (2 short ones) | 3 by the testers, 1 by the user by hand after the full round, 1 by CI |
| 2026-12-11 | an add-on trial reusing a generic API: desktop client and strings only, Stripe test config | light: 1 desktop implementer, environment agent, tester never launched; cancelled by the user after the draft PR | 1.8 h from setup to cancel, about 25 min lost to an expired Stripe CLI login, about 10 to fixed waits | full: desktop 4.12M (mean context 0.22M), coordinator 2.37M (on Opus, in a session already long before the run), environment 1.47M (mean context 0.11M with `--strict-mcp-config`), no idle rewrites | none run | 0; the brief's own wrong assumption (members read `/price`) caught by the environment's API proof |
