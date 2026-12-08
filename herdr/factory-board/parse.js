// Parses a factory coordination file. Defensive: any section may be missing or loosely written.

const ROUND_STATES = ["planned", "running", "passed", "failed"];

// A role's short form: "orchestrator (Nicolas's session)" -> "orchestrator".
export const roleKey = (role) => (role ?? "").replace(/\(.*$/, "").replace(/[`*]/g, "").trim().toLowerCase();

const plain = (s) => (s ?? "").replace(/`/g, "").replace(/\*\*/g, "").trim();

function splitSections(lines) {
  const sections = new Map();
  let current = null;
  for (const line of lines) {
    const h = /^##\s+(.+?)\s*$/.exec(line);
    if (h && !line.startsWith("###")) {
      current = [];
      sections.set(h[1].toLowerCase(), current);
    } else if (current) {
      current.push(line);
    }
  }
  return sections;
}

function section(sections, ...prefixes) {
  for (const [name, lines] of sections) if (prefixes.some((p) => name.startsWith(p))) return lines;
  return [];
}

// Top-level "- " bullets; indented lines continue the previous bullet, and keep their own line.
function bullets(lines) {
  const items = [];
  let item = null;
  for (const line of lines) {
    if (/^- /.test(line)) {
      item = { first: line.slice(2).trim(), rest: [] };
      items.push(item);
    } else if (item && /^\s+\S/.test(line)) {
      item.rest.push(line);
    } else if (line.trim() !== "") {
      item = null;
    }
  }
  return items;
}

function dedent(lines) {
  const indent = Math.min(...lines.map((l) => /^\s*/.exec(l)[0].length));
  return lines.map((l) => l.slice(indent));
}

function parseAgents(lines) {
  const rows = lines.filter((l) => /^\s*\|/.test(l)).map((l) =>
    l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim()));
  if (rows.length < 2) return [];
  const header = rows[0].map((h) => h.toLowerCase());
  const col = (re, fallback) => {
    const i = header.findIndex((h) => re.test(h));
    return i >= 0 ? i : fallback;
  };
  const roleCol = col(/role|agent|name/, 0);
  const addressCol = col(/address|terminal/, 1);
  const folderCol = col(/folder|dir/, -1);
  const branchCol = col(/branch/, -1);
  return rows.slice(1)
    .filter((r) => !r.every((c) => /^:?-+:?$/.test(c) || c === ""))
    .filter((r) => !r.some((c) => OUTSIDE_RUN.test(c)))
    .map((r) => ({
      role: plain(r[roleCol]),
      key: roleKey(r[roleCol]),
      address: plain(r[addressCol]).split(/\s+/)[0] ?? "",
      folder: folderCol >= 0 ? plain(r[folderCol]) : "",
      branch: branchCol >= 0 ? plain(r[branchCol]) : "",
    }))
    .map((a) => ({ ...a, kind: agentKind(a.branch) }))
    .filter((a) => a.role);
}

// Implementers own a branch, testers are read only, the rest (coordinator, environment) is crew.
function agentKind(branch) {
  if (/read only/i.test(branch)) return "tester";
  if (branch && !/^none\b/i.test(branch)) return "implementer";
  return "crew";
}

const OUTSIDE_RUN = /not part of the|outside the run/i;

function parseStatus(lines) {
  return bullets(lines).map((b) => {
    const m = /^(.+?)(?:\s*\(\s*`?([^)`]+?)`?\s*\))?\s*:\s*(.*)$/.exec(b.first);
    if (!m) return null;
    const text = [m[3], ...b.rest.map((l) => l.trim())].filter(Boolean).join(" ");
    return { key: roleKey(m[1]), address: m[2] ?? null, text: plain(text) };
  }).filter(Boolean);
}

function parseBugs(lines) {
  return bullets(lines).map((b) => {
    const m = /^\[(\w+)\]\s*(.*)$/.exec(b.first);
    if (!m) return null;
    const route = /^(.+?)\s*->\s*([^:]+?):\s*(.*)$/.exec(m[2]);
    const text = [route ? route[3] : m[2], ...b.rest.map((l) => l.trim())].join(" ");
    return {
      state: m[1].toLowerCase(),
      from: route ? plain(route[1]) : "",
      to: route ? plain(route[2]) : "",
      text: plain(text),
    };
  }).filter(Boolean);
}

function parseLog(lines) {
  return bullets(lines).map((b, index) => {
    const rest = b.rest.length ? "\n" + dedent(b.rest).join("\n") : "";
    const m = /^(\d{1,2}:\d{2})\s+([A-Za-z0-9_.\-/]+)((?:\s*\([^)]*\))?)\s*:\s*(.*)$/.exec(b.first);
    if (!m) return { index, time: "", who: "", text: b.first + rest };
    const note = m[3].trim();
    return { index, time: m[1], who: m[2], text: (note ? `${note} ` : "") + m[4] + rest };
  });
}

function parsePlan(lines) {
  return bullets(lines).map((b) => {
    const m = /^\[([ xX~])\]\s*(?:([^:]{1,40}?):\s+)?(.*)$/.exec(b.first);
    if (!m || /^<.*>$/.test(m[3].trim())) return null;
    const text = [m[3], ...b.rest.map((l) => l.trim())].join(" ");
    return { done: /x/i.test(m[1]), running: m[1] === "~", owner: plain(m[2] ?? ""), text: plain(text) };
  }).filter(Boolean);
}

function parseRounds(lines) {
  return bullets(lines).map((b) => {
    const m = /^(.+?):\s*(\d+)\s*\/\s*(\d+)\s*(\w+)?/.exec(plain(b.first));
    if (!m) return null;
    const state = (m[4] ?? "").toLowerCase();
    return { name: m[1], passed: Number(m[2]), total: Number(m[3]), state: ROUND_STATES.includes(state) ? state : "" };
  }).filter(Boolean);
}

// logText: the run's LOG.md, when the Log lives in its own file; else the file's Log section is used.
export function parseCoordination(text, logText = null) {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const title = lines.map((l) => /^#\s+(.+?)\s*$/.exec(l)).find(Boolean)?.[1] ?? "";
  const sections = splitSections(lines);
  const rounds = parseRounds(section(sections, "rounds"));
  return {
    name: title.replace(/:\s*coordination\s*$/i, "").trim() || "Factory run",
    agents: parseAgents(section(sections, "agents")),
    status: parseStatus(section(sections, "status board", "status")),
    bugs: parseBugs(section(sections, "bugs")),
    log: parseLog(logText === null ? section(sections, "log") : logText.replace(/\r\n?/g, "\n").split("\n")),
    plan: parsePlan(section(sections, "plan")),
    rounds,
    round: [...rounds].reverse().find((r) => r.state === "running") ?? rounds[rounds.length - 1] ?? null,
    changes: bullets(section(sections, "changes since")).length,
  };
}
