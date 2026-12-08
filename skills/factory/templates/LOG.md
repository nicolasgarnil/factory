# <Change name>: log

Append only, from the shell, never through an editor: other agents append at the same time, and reading the whole file wastes your context.

```sh
echo "- $(date +%H:%M) <role>: <what happened>" >> <shared>/LOG.md
```

For an entry with quotes or several lines, use a quoted heredoc (`cat >> <shared>/LOG.md <<'EOF'`); indent continuation lines by two spaces.
Read only the end (`tail -n 40 <shared>/LOG.md`) or search it (`grep -n <term> <shared>/LOG.md`).
Time is the machine's local time (<zone, for example UTC-3>), from `date +%H:%M`, never estimated.

