#!/usr/bin/env python3
"""Usage and timing of one factory run, read from the Claude Code transcripts.

Workers are the sessions whose first prompt names `<shared>/brief-<role>.md`.
The coordinator session is passed with --coordinator and counted from its first
message naming the shared folder. Phases come from `<shared>/metrics/phases.tsv`
(`<ISO time>\t<phase name>`, one line per phase start), when it exists.

Weighted tokens, in units of one uncached input token:
input 1, cache write 5 min 1.25, cache write 1 h 2, cache read 0.1, output 5.

Usage: run_usage.py <shared folder> [--coordinator <jsonl>]... [--json out.json]
"""

import argparse
import glob
import json
import os
import re
from collections import defaultdict
from datetime import datetime

PROJECTS = os.path.expanduser('~/.claude/projects')
WEIGHTS = {'input': 1, 'cw5m': 1.25, 'cw1h': 2, 'cache_read': 0.1, 'output': 5}
IDLE_GAP_S = 3600


def ts(s):
    return datetime.fromisoformat(s.replace('Z', '+00:00'))


def first_user_text(path):
    with open(path) as f:
        for line in f:
            d = json.loads(line)
            if d.get('type') != 'user':
                continue
            c = d['message'].get('content')
            if isinstance(c, list):
                c = ' '.join(x.get('text', '') for x in c if isinstance(x, dict))
            return c or ''
    return ''


def calls(path, since_marker=None):
    """One record per API call (deduplicated by message id), optionally from the first line naming since_marker."""
    by_id = {}
    started = since_marker is None
    with open(path) as f:
        for line in f:
            if not started:
                if since_marker in line:
                    started = True
                else:
                    continue
            d = json.loads(line)
            if d.get('type') != 'assistant':
                continue
            m = d['message']
            u = m.get('usage')
            if not u:
                continue
            cc = u.get('cache_creation') or {}
            cw1h = cc.get('ephemeral_1h_input_tokens', 0)
            cw5m = cc.get('ephemeral_5m_input_tokens', u.get('cache_creation_input_tokens', 0) - cw1h)
            by_id[m.get('id') or d['uuid']] = {
                't': ts(d['timestamp']),
                'model': m.get('model', '?'),
                'input': u.get('input_tokens', 0),
                'cw5m': cw5m,
                'cw1h': cw1h,
                'cache_read': u.get('cache_read_input_tokens', 0),
                'output': u.get('output_tokens', 0),
            }
    out = sorted(by_id.values(), key=lambda c: c['t'])
    for c in out:
        c['context'] = c['input'] + c['cw5m'] + c['cw1h'] + c['cache_read']
        c['weighted'] = sum(c[k] * w for k, w in WEIGHTS.items())
    return out


def subagent_files(path):
    return glob.glob(os.path.join(path[: -len('.jsonl')], 'subagents', '*.jsonl'))


def discover(shared):
    marker = re.compile(re.escape(shared.rstrip('/')) + r'/brief-([a-z0-9-]+)\.md')
    found = []
    for path in glob.glob(os.path.join(PROJECTS, '*', '*.jsonl')):
        m = marker.search(first_user_text(path))
        if m:
            found.append((m.group(1), path))
    return found


def phases(shared):
    p = os.path.join(shared, 'metrics', 'phases.tsv')
    if not os.path.exists(p):
        return []
    rows = [line.rstrip('\n').split('\t', 1) for line in open(p) if line.strip() and not line.startswith('#')]
    return sorted((ts(t), name) for t, name in rows)


def phase_of(t, ph):
    name = 'before first phase'
    for start, n in ph:
        if t >= start:
            name = n
    return name


def summarize(cs):
    s = defaultdict(float)
    for c in cs:
        for k in ('input', 'cw5m', 'cw1h', 'cache_read', 'output', 'weighted'):
            s[k] += c[k]
    n = len(cs)
    s['calls'] = n
    s['mean_context'] = sum(c['context'] for c in cs) / n if n else 0
    s['peak_context'] = max((c['context'] for c in cs), default=0)
    idle = [b for a, b in zip(cs, cs[1:]) if (b['t'] - a['t']).total_seconds() > IDLE_GAP_S]
    s['idle_rewrites'] = len(idle)
    s['idle_rewrite_weighted'] = sum(c['cw5m'] * 1.25 + c['cw1h'] * 2 for c in idle)
    if n:
        s['first'], s['last'] = cs[0]['t'], cs[-1]['t']
    return s


def fmt(x):
    return f'{x / 1e6:.2f}M' if x >= 1e5 else f'{x / 1e3:.0f}k'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('shared')
    ap.add_argument('--coordinator', action='append', default=[])
    ap.add_argument('--json')
    a = ap.parse_args()
    shared = os.path.abspath(os.path.expanduser(a.shared))

    sessions = [(role, p, None) for role, p in discover(shared)]
    sessions += [('coordinator', os.path.expanduser(p), shared) for p in a.coordinator]
    ph = phases(shared)

    rows, by_role, by_phase, all_calls = [], defaultdict(list), defaultdict(lambda: defaultdict(float)), []
    for role, path, since in sessions:
        cs = calls(path, since)
        for sub in subagent_files(path):
            cs += calls(sub, since)
        cs.sort(key=lambda c: c['t'])
        if not cs:
            continue
        for c in cs:
            c['role'] = role
            by_phase[phase_of(c['t'], ph)][role] += c['weighted']
        by_role[role] += cs
        all_calls += cs
        s = summarize(cs)
        rows.append((role, os.path.basename(path)[:8], cs[0]['model'], s))

    total = summarize(sorted(all_calls, key=lambda c: c['t']))
    print(f'# Usage: {os.path.basename(shared)}\n')
    if total['calls']:
        print(f"Wall clock {total['first']:%m-%d %H:%M} to {total['last']:%m-%d %H:%M} UTC "
              f"({(total['last'] - total['first']).total_seconds() / 3600:.1f} h), "
              f"{int(total['calls'])} calls, {fmt(total['weighted'])} weighted.\n")
    print('| Role | Session | Model | Calls | Weighted | Share | Mean ctx | Peak ctx | Output | Idle rewrites | Active span |')
    print('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |')
    for role, sid, model, s in sorted(rows, key=lambda r: -r[3]['weighted']):
        span = (s['last'] - s['first']).total_seconds() / 3600
        print(f"| {role} | {sid} | {model.replace('claude-', '')} | {int(s['calls'])} | {fmt(s['weighted'])} | "
              f"{s['weighted'] / total['weighted']:.0%} | {fmt(s['mean_context'])} | {fmt(s['peak_context'])} | "
              f"{fmt(s['output'])} | {int(s['idle_rewrites'])} ({fmt(s['idle_rewrite_weighted'])}) | {span:.1f} h |")
    if ph:
        print('\n| Phase | Start (UTC) | ' + ' | '.join(sorted(by_role)) + ' | Total |')
        print('| --- | --- | ' + ' | '.join('---' for _ in by_role) + ' | --- |')
        for start, name in ph:
            v = by_phase.get(name, {})
            print(f"| {name} | {start:%m-%d %H:%M} | " + ' | '.join(fmt(v.get(r, 0)) for r in sorted(by_role))
                  + f" | {fmt(sum(v.values()))} |")
    if a.json:
        with open(a.json, 'w') as f:
            json.dump({
                'roles': {r: {k: (v.isoformat() if hasattr(v, 'isoformat') else v)
                              for k, v in summarize(cs).items()} for r, cs in by_role.items()},
                'phases': {n: dict(v) for n, v in by_phase.items()},
                'total': {k: (v.isoformat() if hasattr(v, 'isoformat') else v) for k, v in total.items()},
            }, f, indent=1)


if __name__ == '__main__':
    main()
