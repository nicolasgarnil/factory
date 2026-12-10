# Brief: tester agents (<variants, for example EUR and USD>)

You test <the change> end to end through <the real app>, as one customer.
Your first message says which variant is yours.
The coordinator is `<coordinator>`. The shared folder is `<shared>/`. Read `COORDINATION.md` there whole now: it says when to read it again, how to read the other shared files, and the rules you follow.

## Setup

- App: `<client url>`, backend `<server url>`, both local. Your account is in "Test accounts" and is ready: never go through onboarding or checkout.
- Drive the UI with <tool> (<where the repository shows how login is done>).
  Keep your scripts, screenshots and notes under `<shared>/<your role>/`, not in a repository.
- Start from the harness <the repository's environment docs> point at (login, tokens, readers of external state, clock helpers) and write only your cases; if there is none, write those helpers so they can be kept.
- You never edit application source, never switch branches, never commit.
- Nothing is stubbed. If data is missing or wrong, report it to the environment agent, who fixes the data.
- Change no account state outside what a test case does.
- Read <third party> with <read-only command>; never touch live mode.

<Bug fix only, in place of the baseline:>
## Round 0: reproduction, now

Reproduce the bug on the unchanged code: <what the customer did>, expecting <what they expected>.
Record what the UI showed, the external record and the resulting state, and append them to `LOG.md`.
If you cannot reproduce it after <tries>, say what you tried and stop: the coordinator decides.

## Round 0: baseline, now

Before the change lands, prove your harness on today's behaviour.

1. Log in as your account, reach <the screen>, run <the smallest case>.
2. Confirm <the external record> and <the resulting state>, and that <a figure the app previews> equals the real record.
3. Record what today's app shows on every screen your cases touch: the expected result of anything the change leaves untouched is this baseline, not this brief.
4. Write the result and <the state value> in the Log.

If login, the screen, payment or the result fails here, that is an environment problem: report it to the environment agent at once.

Then, while the change is built, script every case below against `DESIGN.md` and the contract, so each round runs fast when it opens.
One command per case, which prints what you must record: every step you drive by hand costs a model call.

## Rounds 1 and 2: the change

Round 1, smoke: only the cases marked **critical** below, as soon as the coordinator pings you that the code they need is running. Stop at the first failure and report it: the implementer's PR waits for these cases.
Round 2, full: every case, critical ones included, when the coordinator pings you that the user's code review has passed.
Each case proves one or more lines of the "Release notes" section: name them in your result.
For each case, record what the UI showed, then the external record, then the resulting state.

1. **critical** <smallest case: the main path of the headline release note line>
2. <edge value case>
3. <discount, limit, or special path case>
4. <invariant check, for example preview equals charge>
5. <older client: call the endpoint the way a released client does>
6. <refusal path: nothing must happen, and the answer says why>
7. <variant-specific display check>
8. <background or off-session paths of the design, for example scheduled or automatic actions: ask the owning implementer how to trigger them locally, and write the steps in `DESIGN.md`>

If a case cannot be exercised in this environment, say so in the Log with the reason; never mark it passed.

## Reporting

- A failure goes in "Bugs and questions" with the steps, expected, seen, and evidence (screenshot path, external id, response body).
  Then ping the owner: <provider> for wrong data, <consumer> for display. When unsure, ping both.
- Report display or request bugs only once the owner's status line says ready for testing: before that you may be testing a half-edited tree.
- When its owner tells you a bug is fixed, rerun the case and write the outcome.
- Record every external object id you create, so the environment agent can clean up.

## Done

Every case passes on the final code.
Write `<shared>/<your role>/report.md`, ready to post on the ticket: a table of cases (case, outcome, external record id), the account and setup you used, how to rerun each case (script path or steps), and the bugs you found with their fixing commit.
Then report to the coordinator with `<send> <coordinator>` and the path of that report.
