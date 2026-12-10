// A summarized view of a factory run, read from its coordination file (props.file).

import { View, div } from "gpui-kit";
import { v_flex, h_flex, TextView } from "gpui-base";
import { agents, terminals, theme, run, props, home, readTextFile, watchFolder, window, checking } from "herdr";
import { parseCoordination, roleKey, taskKey, stampTasks } from "./parse.js";

const POLL_MS = 10000;
const STATUS_CHARS = 90;
const WIDE = 900;

// The status line's gist: parentheticals dropped, whole sentences up to a short line.
function gist(text) {
  const plainText = text.replace(/\s*\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
  const sentences = plainText.split(/(?<=[.;])\s+/);
  let out = "";
  for (const sentence of sentences) {
    if (out && (out + " " + sentence).length > STATUS_CHARS) break;
    out = out ? `${out} ${sentence}` : sentence;
    if (out.length >= 30) break;
  }
  return clip(out, STATUS_CHARS);
}

// "<state>: <what>. Next: <next>." from the template, with an optional "(time)" after the state; free-form lines fall back to their gist.
function statusParts(text) {
  const m = /^(working|waiting|done|ready for testing|needs [^:(]{1,30}?)\s*(?:\([^)]*\))?\s*:\s*(.*)$/i.exec(text.trim());
  if (!m) return { state: null, what: gist(text), next: null };
  const [what, next] = m[2].split(/\s*\bNext:\s*/i);
  return { state: m[1].toLowerCase(), what: what.trim(), next: next ? next.trim() : null };
}

const clip = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
const withAlpha = (color, alpha) => (/^#[0-9a-f]{6}$/i.test(color) ? color + alpha : color);
const expandHome = (path) => (path?.startsWith("~/") ? home() + path.slice(1) : path);
const folderOf = (path) => path.slice(0, path.lastIndexOf("/")) || "/";
const stampLabel = (at) => {
  if (!at) return "";
  const then = new Date(at);
  return then.toDateString() === new Date().toDateString()
    ? then.toTimeString().slice(0, 5)
    : then.toLocaleDateString("en", { month: "short", day: "numeric" });
};
const isAddress = (s) => /^([\w.-]+\/)?t[0-9a-z]+$/i.test(s);

function liveStatus(address, agentList, terminalList) {
  if (!isAddress(address)) return "pending";
  const agent = agentList.find((a) => a.address === address);
  if (agent) return agent.status;
  const terminal = terminalList.find((t) => t.address === address);
  if (!terminal || terminal.state !== "live") return "gone";
  return terminal.status === "error" || terminal.status === "blocked" ? "blocked" : terminal.status === "working" ? "working" : "idle";
}

function roleColors(t, list) {
  const palette = [t.ansi4, t.ansi5, t.ansi6, t.ansi2, t.ansi3, t.ansi12, t.ansi13, t.ansi14, t.ansi10, t.ansi11, t.ansi1];
  return new Map(list.map((a, i) => [a.key, palette[i % palette.length] ?? t.accent]));
}

export default class FactoryBoard extends View {
  init(_props, cx) {
    this.file = expandHome(props()?.file ?? "");
    this.text = null;
    this.board = null;
    this.error = null;
    this.closed = false;
    this.width = 1000;
    this.ownerFilter = "all";
    this.view = "tasks";
    this.designFile = this.file ? `${folderOf(this.file)}/DESIGN.md` : "";
    this.design = null;
    this.designVersion = 0;
    this.stamps = {};
    if (!this.file) return;
    this.load(cx);
    if (checking()) return;
    this.watchLoop(cx);
    cx.timer.every(POLL_MS, (cx) => {
      if (window() && !window().visible) return;
      this.load(cx);
    });
  }

  async close() {
    this.closed = true;
    this.watch?.cancel();
  }

  load(cx) {
    cx.spawn(async (cx) => {
      try {
        const text = await readTextFile(this.file);
        if (text === null) throw new Error(`No file at ${this.file}`);
        const design = await readTextFile(this.designFile).catch(() => null);
        if (text === this.text && design === this.design && !this.error) return;
        if (design !== this.design) this.designVersion += 1;
        this.text = text;
        this.design = design;
        this.board = parseCoordination(text);
        this.stamps = this.track(this.board.plan);
        this.error = null;
      } catch (e) {
        this.error = String(e?.message ?? e);
      }
      cx.notify();
    });
  }

  watchLoop(cx) {
    const dir = folderOf(this.file);
    cx.spawn(async (cx) => {
      while (!this.closed) {
        this.watch = watchFolder(dir);
        let paths;
        try {
          paths = await this.watch;
        } catch {
          return; // the poll timer keeps the board current
        }
        if (this.closed) return;
        if (!paths.some((p) => p === this.file || p === this.designFile || p === dir)) continue;
        if (!window() || window().visible) this.load(cx);
      }
    });
  }

  // Kept per coordination file across reloads, so a task keeps the time the board saw it change lane.
  track(plan) {
    const storeKey = `factory-board:${this.file}`;
    let seen = null;
    try {
      seen = JSON.parse(localStorage.getItem(storeKey) ?? "null");
    } catch {
      seen = null;
    }
    const stamps = stampTasks(seen, plan, Date.now());
    if (!checking()) localStorage.setItem(storeKey, JSON.stringify(stamps));
    return stamps;
  }

  render(cx) {
    const t = theme();
    const root = v_flex().id("root").size_full().bg(t.canvas).text_color(t.foreground).text_size(13)
      .on_size_change((size, cx) => { this.width = size.width; cx.notify(); });
    if (!this.file) return root.p(20).child(this.notice(t, "No coordination file. Open with props { file: \"/path/COORDINATION.md\" }."));
    if (this.error) return root.p(20).child(this.notice(t, this.error));
    if (!this.board) return root.p(20).child(div().text_color(t.muted).child("Loading…"));

    const board = this.board;
    const agentList = agents();
    const terminalList = terminals();
    const colors = roleColors(t, board.agents);
    const crew = board.agents.map((a) => ({
      ...a,
      status: liveStatus(a.address, agentList, terminalList),
      line: (board.status.find((s) => s.key === a.key) ?? board.status.find((s) => s.address && s.address === a.address))?.text ?? "",
    }));
    const waiting = crew.filter((c) => c.status === "blocked" || statusParts(c.line).state?.startsWith("needs"));

    const showDesign = this.view === "design" && this.design !== null;
    return root
      .child(this.header(t, board, crew, colors))
      .when(showDesign, (el) => el.child(this.designView()))
      .when(!showDesign && waiting.length > 0, (el) => el.child(this.needsYou(t, waiting, colors)))
      .when(!showDesign, (el) => el.child(this.tasks(t, board, crew, colors)));
  }

  // The run's DESIGN.md, rendered on the board so the spec is one click from the tasks.
  designView() {
    return div().id("design").flex_1().min_h(0).overflow_y_scrollbar().px(24).py(16)
      .child(TextView.markdown(`design-${this.designVersion}`, this.design).raw_html(false).selectable(true));
  }

  notice(t, text) {
    return div().p(12).rounded(6).border(1).border_color(t.border).bg(t.surface).text_color(t.muted).child(text);
  }

  header(t, board, crew, colors) {
    const open = board.bugs.filter((b) => b.state === "open").length;
    const done = board.plan.filter((p) => p.done).length;
    const total = board.plan.length;
    const chip = (text, color, loud) => div().px(8).py(2).rounded(10).text_size(12)
      .bg(loud ? withAlpha(color, "26") : t.surface).border(1).border_color(loud ? color : t.border)
      .text_color(loud ? color : t.muted).child(text);
    const round = board.round;
    const roundColor = round?.state === "failed" ? t.blocked : round?.state === "passed" ? t.done : t.working;
    return v_flex().px(16).pt(14).pb(12).gap(8).bg(t.chrome).border_b(1).border_color(t.border)
      .child(h_flex().gap(12).items_center()
        .child(div().text_size(18).font_semibold().truncate().child(board.name))
        .when(this.design !== null, (el) => el.child(h_flex().gap(4).flex_none().children([["tasks", "Tasks"], ["design", "Design"]]
          .map(([key, label]) => this.filterChip(t, `view-${key}`, this.view === key, label, () => { this.view = key; })))))
        .child(div().flex_1())
        .child(h_flex().gap(6).items_center().flex_wrap().children(crew.map((c, i) => this.agentChip(t, c, colors.get(c.key), i)))))
      .child(h_flex().gap(8).items_center().flex_wrap()
        .when(total > 0, (el) => el.child(this.bar(t, "Tasks", done, total, done === total ? t.done : t.working, "done")))
        .when(Boolean(round), (el) => el.child(this.bar(t, round.name, round.passed, round.total, roundColor, round.state)))
        .child(chip(`${open} open ${open === 1 ? "bug" : "bugs"}`, t.blocked, open > 0))
        .child(chip(`${board.changes} pending ${board.changes === 1 ? "change" : "changes"}`, t.working, board.changes > 0))
        .child(div().flex_1())
        .child(div().text_size(11).text_color(t.dim).truncate().child(this.file.replace(home(), "~"))));
  }

  bar(t, label, passed, total, color, suffix) {
    const share = total > 0 ? Math.min(1, passed / total) : 0;
    return h_flex().gap(8).items_center().mr(8)
      .child(div().text_size(12).font_semibold().child(label))
      .child(div().w(140).h(6).rounded(3).bg(t.border).overflow_hidden()
        .child(div().h_full().w(`${Math.round(share * 100)}%`).rounded(3).bg(color)))
      .child(div().text_size(12).text_color(t.muted).child(`${passed}/${total}${suffix ? ` ${suffix}` : ""}`));
  }

  statusIcon(t, status) {
    const glyph = div().w(14).flex_none().font_semibold();
    return status === "working"
      ? glyph.text_color(t.working).frames(["◐", "◓", "◑", "◒"], 120)
      : glyph.text_color(status === "done" ? t.ansi2 : t[status] ?? t.dim).child({ blocked: "×", done: "✓", idle: "○" }[status] ?? "·");
  }

  // One small chip per agent: live status, role, its status line on hover, click to focus its terminal.
  agentChip(t, c, color, i) {
    const blocked = c.status === "blocked";
    const reachable = isAddress(c.address) && c.status !== "gone";
    return h_flex().id(`agent-${i}`).gap(4).items_center().px(8).py(2).rounded(10).text_size(12)
      .bg(blocked ? withAlpha(t.blocked, "26") : t.surface).border(1).border_color(blocked ? t.blocked : t.border)
      .when(reachable, (el) => el.hover((s) => s.border_color(blocked ? t.blocked : t.input))
        .on_click(() => run("agent.focus", { terminal: c.address })))
      .when(Boolean(c.line), (el) => el.tooltip(clip(c.line, 200)))
      .child(this.statusIcon(t, c.status))
      .child(div().font_semibold().text_color(color ?? t.foreground).child(c.key || c.role));
  }

  // The agents waiting on a person: a status line that says "needs <who>", or a terminal blocked on a prompt.
  needsYou(t, waiting, colors) {
    const row = (c, i) => {
      const { state, what, next } = statusParts(c.line);
      const reachable = isAddress(c.address) && c.status !== "gone";
      return h_flex().id(`needs-${i}`).items_start().gap(10).px(12).py(8).rounded(8)
        .bg(withAlpha(t.blocked, "1f")).border(1).border_color(t.blocked)
        .when(reachable, (el) => el.hover((s) => s.bg(withAlpha(t.blocked, "33")))
          .on_click(() => run("agent.focus", { terminal: c.address })))
        .child(div().flex_none().child(this.tag(t, c.key || c.role, colors.get(c.key))))
        .child(v_flex().flex_1().min_w(0).gap(2)
          .child(div().text_size(11).font_semibold().text_color(t.blocked)
            .child((state?.startsWith("needs") ? state : "blocked in its terminal").toUpperCase()))
          .child(div().text_size(12.5).line_height(1.4).child(what))
          .when(Boolean(next), (el) => el.child(div().text_size(12).text_color(t.muted).child(`Next: ${next}`))));
    };
    return v_flex().px(16).pt(12).gap(8).children(waiting.map(row));
  }

  // The Plan and the open bugs as three lanes: to do, in progress, done.
  tasks(t, board, crew, colors) {
    const bugs = board.bugs.filter((b) => b.state === "open").map((b) => ({ bug: true, owner: b.to, from: b.from, text: b.text }));
    const all = [...bugs, ...board.plan];
    const body = v_flex().flex_1().min_h(0).p(16).gap(12);
    if (all.length === 0) return body.child(this.notice(t, "No Plan section yet."));
    const owners = [...new Set(all.map((p) => roleKey(p.owner)).filter(Boolean))];
    if (this.ownerFilter !== "all" && !owners.includes(this.ownerFilter)) this.ownerFilter = "all";
    const left = (key) => all.filter((p) => !p.done && (key === "all" || roleKey(p.owner) === key)).length;
    const shown = all.filter((p) => this.ownerFilter === "all" || roleKey(p.owner) === this.ownerFilter);
    const changedAt = (p) => this.stamps[taskKey(p)]?.at ?? 0;
    const latestFirst = (list) => [...list].sort((a, b) => changedAt(b) - changedAt(a));
    const lanes = [
      ["To do", shown.filter((p) => p.bug || (!p.done && !p.running)), "Nothing waiting."],
      ["In progress", latestFirst(shown.filter((p) => p.running)), "Nothing running."],
      ["Done", latestFirst(shown.filter((p) => p.done)), "Nothing done yet."],
    ];
    const filters = h_flex().gap(4).flex_wrap().flex_none().children(["all", ...owners].map((key) =>
      this.filterChip(t, `owner-${key}`, this.ownerFilter === key,
        `${key === "all" ? "All" : key} ${left(key) > 0 ? `· ${left(key)} left` : "✓"}`, () => { this.ownerFilter = key; })));
    const wide = this.width >= WIDE;
    const columns = lanes.map(([title, items, empty], i) => this.lane(t, title, items, empty, i, crew, colors, wide));
    return body.child(filters).child(wide
      ? h_flex().flex_1().min_h(0).gap(12).items_stretch().children(columns)
      : div().id("lanes").flex_1().min_h(0).overflow_y_scrollbar().child(v_flex().gap(12).children(columns)));
  }

  lane(t, title, items, empty, index, crew, colors, wide) {
    const list = items.length === 0
      ? div().text_size(12).text_color(t.dim).child(empty)
      : v_flex().children(items.map((p, i) => this.taskRow(t, p, crew, colors, `${index}-${i}`, i === 0)));
    return v_flex().gap(10).p(12).min_w(0).rounded(10).border(1).border_color(t.border).bg(t.surface)
      .when(wide, (el) => el.flex_1().min_h(0))
      .child(h_flex().gap(6).items_center().flex_none()
        .child(div().text_size(12).font_semibold().text_color(t.muted).child(title.toUpperCase()))
        .child(div().text_size(12).text_color(t.dim).child(String(items.length))))
      .child(wide ? div().id(`lane-${index}`).flex_1().min_h(0).overflow_y_scrollbar().child(list) : list);
  }

  // One task on one row: its state, its owner, its text. Clicking it focuses the owner's terminal.
  taskRow(t, p, crew, colors, id, first) {
    const owner = crew.find((c) => c.key === roleKey(p.owner));
    const reachable = Boolean(owner) && isAddress(owner.address) && owner.status !== "gone";
    const mark = p.running
      ? this.statusIcon(t, "working")
      : div().w(14).flex_none().font_semibold().text_color(p.done ? t.ansi2 : p.bug ? t.blocked : t.ansi3)
        .child(p.done ? "✓" : p.bug ? "!" : "○");
    return h_flex().id(`task-${id}`).items_start().gap(10).px(8).py(6).min_w(0)
      .when(!first, (el) => el.border_t(1).border_color(t.border))
      .when(Boolean(p.bug), (el) => el.bg(withAlpha(t.blocked, "1f")))
      .when(reachable, (el) => el.hover((st) => st.bg(t.background))
        .on_click(() => run("agent.focus", { terminal: owner.address })))
      .child(mark)
      .child(div().w(96).flex_none().child(this.tag(t, p.owner, colors.get(roleKey(p.owner)))))
      .child(div().flex_1().min_w(0).text_size(12.5).line_height(1.4).text_color(p.done ? t.dim : t.foreground)
        .child(p.bug ? `Bug from ${p.from || "?"}: ${p.text}` : p.text))
      .when(!p.bug && Boolean(this.stamps[taskKey(p)]?.at), (el) => el.child(
        div().flex_none().text_size(11).text_color(t.dim).child(stampLabel(this.stamps[taskKey(p)]?.at))));
  }

  tag(t, who, color) {
    return div().px(6).rounded(4).text_size(11).font_semibold().flex_none()
      .bg(withAlpha(color ?? t.muted, "26")).text_color(color ?? t.muted).child(who || "?");
  }

  filterChip(t, id, active, label, onPick) {
    return div().id(id).px(8).py(2).rounded(10).text_size(12)
      .bg(active ? withAlpha(t.accent, "26") : t.surface).border(1).border_color(active ? t.accent : t.border)
      .text_color(active ? t.accent : t.muted).hover((s) => s.border_color(t.input))
      .on_click((_e, cx) => { onPick(); cx.notify(); })
      .child(label);
  }
}
