# <Change name>: design

After editing this file, update its line in the Files table of `COORDINATION.md` and tell the agents it affects with `<send>`.

## Decided design

Owner: coordinator. The specification; numbered so agents can cite points.
A point that differs from its ticket ends with `(differs from <TICKET>)`: closing patches the tickets from these marks.

1. <decision>
2. <decision>

## Release prerequisites

Owner: coordinator. Kept current from the day the design names one: migrations, config objects to create in live, flags, order of releases.

- <prerequisite>

## Interface contract

Owner: <provider implementer>. Status: **PROPOSAL** (coordinator). The owner marks it **FINAL** before implementing.
<Endpoints, fields, types, nullability, errors, compatibility with released clients.>
<For each call that changes state: what every read the client makes answers as soon as the call returns, before any background event.>
