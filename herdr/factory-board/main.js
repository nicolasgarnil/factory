// A summarized view of a factory run, read from its coordination file (props.file).

import { View, div } from "gpui-kit";
import { v_flex, h_flex, TextView, h_resizable, v_resizable, resizable_panel } from "gpui-base";
import { agents, terminals, theme, run, props, home, readTextFile, watchFolder, window, checking } from "herdr";
import { parseCoordination, roleKey } from "./parse.js";

const POLL_MS = 10000;
const LOG_LINES = 50;
const CARD_MIN_WIDTH = 260;
const CARD_GAP = 12;
const GROUP_PADDING = 12;
const STATUS_CHARS = 90;
const LOG_COLLAPSED_LINES = 2;
const CHAR_WIDTH = 7.4;

const PLAN_FILTERS = [["left", "Open"], ["done", "Done"], ["all", "All"]];
const STATUS_LABEL = { working: "working", blocked: "needs you", done: "done", idle: "idle", gone: "gone", pending: "pending" };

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

// "<state>: <what>. Next: <next>." from the template; older free-form lines fall back to their gist.
function statusParts(text) {
  const m = /^(working|done|ready for testing|needs [^:]{1,30}):\s*(.*)$/i.exec(text.trim());
  if (!m) return { state: null, what: gist(text), next: null };
  const [what, next] = m[2].split(/\s*\bNext:\s*/i);
  return { state: m[1].toLowerCase(), what: clip(what.trim(), 140), next: next ? clip(next.trim(), 90) : null };
}

const clip = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
const withAlpha = (color, alpha) => (/^#[0-9a-f]{6}$/i.test(color) ? color + alpha : color);
const expandHome = (path) => (path?.startsWith("~/") ? home() + path.slice(1) : path);
const folderOf = (path) => path.slice(0, path.lastIndexOf("/")) || "/";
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
    this.expanded = new Set();
    this.planFilter = "left";
    this.logFilter = "all";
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
        if (text === this.text && !this.error) return;
        this.text = text;
        this.board = parseCoordination(text);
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
        if (!paths.some((p) => p === this.file || p === dir)) continue;
        if (!window() || window().visible) this.load(cx);
      }
    });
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
    const cards = board.agents.map((a) => ({ ...a, status: liveStatus(a.address, agentList, terminalList) }));
    const wide = this.width >= 760;
    const inner = this.width - 32;
    const pane = (el) => v_flex().size_full().min_h(0).min_w(0).p(12).child(el.flex_1().min_h(0));
    const plan = this.planPanel(t, board, colors);
    const log = this.logPanel(t, board, colors);
    const work = wide
      ? h_resizable("factory-board-work-3").size_full().on_resize((sizes, cx) => { this.logWidth = sizes[1]; cx.notify(); })
        .child(resizable_panel().size(Math.floor(inner * 0.55)).size_range(240).child(pane(plan)))
        .child(resizable_panel().size(inner - Math.floor(inner * 0.55)).size_range(240).child(pane(log)))
      : v_resizable("factory-board-stack-2").size_full()
        .child(resizable_panel().size_range(100).child(pane(plan)))
        .child(resizable_panel().size_range(120).child(pane(log)));

    return root
      .child(this.header(t, board, cards))
      .child(v_flex().flex_1().min_h(0).p(8).child(v_resizable("factory-board-body").flex_1().min_h(0)
        .rounded(8).border(1).border_color(t.border).overflow_hidden()
        .child(resizable_panel().size(400).size_range(100)
          .child(pane(div().id("agents").overflow_y_scrollbar().child(this.agentSection(t, board, cards, colors)))))
        .child(resizable_panel().size_range(200).child(work))));
  }

  agentSection(t, board, cards, colors) {
    const inner = Math.max(CARD_MIN_WIDTH, this.width - 42);
    const crew = cards.filter((c) => c.kind === "crew");
    const groups = [["Implementation", "implementer"], ["Testing", "tester"]]
      .map(([title, kind]) => [title, cards.filter((c) => c.kind === kind)])
      .filter(([, list]) => list.length > 0);
    const sideBySide = groups.length > 1 && inner >= 2 * (CARD_MIN_WIDTH + 2 * GROUP_PADDING) + CARD_GAP;
    const groupWidth = sideBySide ? Math.floor((inner - CARD_GAP) / 2) : inner;
    return v_flex().gap(CARD_GAP)
      .when(crew.length > 0, (el) => el.child(this.cardGrid(t, board, crew, colors, inner, "crew")))
      .child(h_flex().flex_wrap().gap(CARD_GAP).items_start()
        .children(groups.map(([title, list]) => this.group(t, board, title, list, colors, groupWidth))));
  }

  group(t, board, title, list, colors, width) {
    return v_flex().w(width).p(GROUP_PADDING).gap(10).rounded(10).border(1).border_color(t.border).bg(t.surface)
      .child(h_flex().gap(6).items_center()
        .child(div().text_size(12).font_semibold().text_color(t.muted).child(title.toUpperCase()))
        .child(div().text_size(12).text_color(t.dim).child(String(list.length))))
      .child(this.cardGrid(t, board, list, colors, width - 2 * GROUP_PADDING - 2, title));
  }

  notice(t, text) {
    return div().p(12).rounded(6).border(1).border_color(t.border).bg(t.surface).text_color(t.muted).child(text);
  }

  header(t, board, cards) {
    const open = board.bugs.filter((b) => b.state === "open").length;
    const blocked = cards.filter((c) => c.status === "blocked").length;
    const working = cards.filter((c) => c.status === "working").length;
    const chip = (text, color, loud) => div().px(8).py(2).rounded(10).text_size(12)
      .bg(loud ? withAlpha(color, "26") : t.surface).border(1).border_color(loud ? color : t.border)
      .text_color(loud ? color : t.muted).child(text);
    const round = board.round;
    return v_flex().px(16).pt(14).pb(12).gap(8).bg(t.chrome).border_b(1).border_color(t.border)
      .child(h_flex().gap(12).items_center()
        .child(div().text_size(18).font_semibold().truncate().child(board.name))
        .child(div().flex_1())
        .child(div().text_size(11).text_color(t.dim).truncate().child(this.file.replace(home(), "~"))))
      .child(h_flex().gap(8).items_center().flex_wrap()
        .when(Boolean(round), (el) => el.child(this.roundBar(t, round)))
        .child(chip(`${open} open ${open === 1 ? "bug" : "bugs"}`, t.blocked, open > 0))
        .child(chip(`${board.changes} pending ${board.changes === 1 ? "change" : "changes"}`, t.working, board.changes > 0))
        .when(blocked > 0, (el) => el.child(chip(`${blocked} ${blocked === 1 ? "needs" : "need"} you`, t.blocked, true)))
        .when(working > 0, (el) => el.child(chip(`${working} working`, t.working, true))));
  }

  roundBar(t, round) {
    const share = round.total > 0 ? Math.min(1, round.passed / round.total) : 0;
    const color = round.state === "failed" ? t.blocked : round.state === "passed" ? t.done : t.working;
    return h_flex().gap(8).items_center().mr(8)
      .child(div().text_size(12).font_semibold().child(round.name))
      .child(div().w(140).h(6).rounded(3).bg(t.border).overflow_hidden()
        .child(div().h_full().w(`${Math.round(share * 100)}%`).rounded(3).bg(color)))
      .child(div().text_size(12).text_color(t.muted).child(`${round.passed}/${round.total}${round.state ? ` ${round.state}` : ""}`));
  }

  cardGrid(t, board, cards, colors, inner, prefix) {
    const columns = Math.max(1, Math.floor((inner + CARD_GAP) / (CARD_MIN_WIDTH + CARD_GAP)));
    const cardWidth = Math.floor((inner - CARD_GAP * (columns - 1)) / columns);
    return h_flex().flex_wrap().gap(CARD_GAP).items_stretch()
      .children(cards.map((c, i) => this.card(t, board, c, colors.get(c.key), cardWidth, `${prefix}-${i}`)));
  }

  card(t, board, c, roleColor, width, id) {
    const line = board.status.find((s) => s.key === c.key) ?? board.status.find((s) => s.address && s.address === c.address);
    const blocked = c.status === "blocked";
    const dotColor = { working: t.working, blocked: t.blocked, done: t.done, idle: t.idle }[c.status] ?? t.unknown;
    const reachable = isAddress(c.address) && c.status !== "gone";
    const dot = div().size(8).rounded(4).bg(dotColor).flex_none()
      .when(c.status === "working" || blocked, (el) => el.loop("opacity", { from: 0.35, to: 1, period: 1200 }));
    return v_flex().id(`card-${id}`).w(width).min_h(110).p(12).gap(6).rounded(8).overflow_hidden()
      .bg(blocked ? withAlpha(t.blocked, "1f") : t.background)
      .border(blocked ? 2 : 1).border_color(blocked ? t.blocked : t.border)
      .when(reachable, (el) => el.hover((s) => s.border_color(blocked ? t.blocked : t.input))
        .on_click(() => run("agent.focus", { terminal: c.address })))
      .child(h_flex().gap(8).items_center()
        .child(div().w(3).h(14).rounded(2).bg(roleColor).flex_none())
        .child(div().font_semibold().truncate().child(c.key || c.role))
        .child(div().text_size(11).text_color(t.dim).flex_none().child(c.address))
        .child(div().flex_1())
        .child(h_flex().gap(5).items_center().flex_none()
          .child(dot)
          .child(div().text_size(11).text_color(blocked ? t.blocked : t.muted).when(blocked, (el) => el.font_semibold())
            .child(STATUS_LABEL[c.status] ?? c.status))))
      .child(this.statusText(t, line?.text));
  }

  statusText(t, text) {
    if (!text) return div().text_size(12.5).text_color(t.dim).child("No status line yet.");
    const { state, what, next } = statusParts(text);
    const needs = state?.startsWith("needs");
    return v_flex().gap(3).flex_1().overflow_hidden()
      .child(div().text_size(12.5).line_height(1.35)
        .when(Boolean(state), (el) => el.child(div().text_color(needs ? t.blocked : t.muted).font_semibold().child(`${state}: `)))
        .child(what))
      .when(Boolean(next), (el) => el.child(div().text_size(12).line_height(1.35).text_color(t.muted).child(`Next: ${next}`)));
  }

  panel(t, title, count, body) {
    return v_flex().gap(8).min_h(0)
      .child(h_flex().gap(6).items_center()
        .child(div().text_size(12).font_semibold().text_color(t.muted).child(title.toUpperCase()))
        .when(count !== null, (el) => el.child(typeof count === "object" ? count : div().text_size(12).text_color(t.dim).child(String(count)))))
      .child(body.flex_1().min_h(0));
  }

  tag(t, who, color) {
    return div().px(6).rounded(4).text_size(11).font_semibold().flex_none()
      .bg(withAlpha(color ?? t.muted, "26")).text_color(color ?? t.muted).child(who || "?");
  }

  planPanel(t, board, colors) {
    const bugs = board.bugs.map((b) => ({ done: b.state !== "open", owner: b.to, from: b.from, text: b.text, bug: true }));
    const items = [...board.plan, ...bugs];
    const left = [...bugs.filter((p) => !p.done), ...board.plan.filter((p) => p.running), ...board.plan.filter((p) => !p.done && !p.running)];
    const done = [...board.plan.filter((p) => p.done), ...bugs.filter((p) => p.done)];
    const openBugs = bugs.filter((p) => !p.done).length;
    const running = board.plan.filter((p) => p.running).length;
    const mark = (p) => p.done ? ["✓", t.ansi2] : p.bug ? ["!", t.blocked] : ["○", t.ansi3];
    const row = (p, i) => h_flex().id(`plan-${p.done ? "done" : "left"}-${i}`).items_start().gap(10).px(10).py(7)
      .when(i > 0 || p.done, (el) => el.border_t(1).border_color(t.border))
      .child(p.running
        ? div().w(16).flex_none().text_size(14).text_color(t.working).frames(["◐", "◓", "◑", "◒"], 120).child("◐")
        : div().w(16).flex_none().text_size(14).font_semibold().text_color(mark(p)[1]).child(mark(p)[0]))
      .child(div().w(96).flex_none().child(this.tag(t, p.owner, colors.get(roleKey(p.owner)))))
      .child(div().flex_1().min_w(0).text_size(12.5).line_height(1.35).text_color(p.done ? t.dim : t.foreground)
        .child(p.bug ? `Bug from ${p.from || "?"}: ${p.text}` : p.text));
    const shown = { left, done, all: [...left, ...done] }[this.planFilter];
    const body = items.length === 0
      ? div().text_color(t.dim).text_size(12).child("No Plan section yet.")
      : v_flex().gap(10)
        .child(h_flex().gap(4).flex_none().children(PLAN_FILTERS.map(([key, label]) => this.filterChip(t, `plan-filter-${key}`, this.planFilter === key,
          `${label} ${{ left: left.length, done: done.length, all: items.length }[key]}`, () => { this.planFilter = key; }))))
        .child(shown.length === 0
          ? div().text_color(t.dim).text_size(12).child(this.planFilter === "left" ? "Nothing left to do." : "Nothing done yet.")
          : v_flex().id("plan").flex_1().min_h(0).overflow_y_scrollbar().children(shown.map(row)));
    const bugNote = openBugs > 0 ? ` (${openBugs} ${openBugs === 1 ? "bug" : "bugs"})` : "";
    const count = left.length === 0 && items.length > 0
      ? h_flex().gap(6).items_center()
        .child(div().text_size(12).text_color(t.dim).child(`${done.length}/${items.length} done`))
        .child(div().text_size(14).font_semibold().text_color(t.ansi2).child("✓"))
      : `${done.length}/${items.length} done, ${left.length} left${running ? `, ${running} running` : ""}${bugNote}`;
    return this.panel(t, "Plan", count, body);
  }

  filterChip(t, id, active, label, onPick) {
    return div().id(id).px(8).py(2).rounded(10).text_size(12)
      .bg(active ? withAlpha(t.accent, "26") : t.surface).border(1).border_color(active ? t.accent : t.border)
      .text_color(active ? t.accent : t.muted).hover((s) => s.border_color(t.input))
      .on_click((_e, cx) => { onPick(); cx.notify(); })
      .child(label);
  }

  logPanel(t, board, colors) {
    const authors = [...new Set(board.log.map((e) => roleKey(e.who)).filter(Boolean))];
    if (this.logFilter !== "all" && !authors.includes(this.logFilter)) this.logFilter = "all";
    const matching = board.log.filter((e) => this.logFilter === "all" || roleKey(e.who) === this.logFilter);
    const entries = matching.slice(-LOG_LINES).reverse();
    const logWidth = (this.logWidth ?? (this.width - 32) * (this.width >= 760 ? 0.4 : 1)) - 26;
    const collapsedChars = Math.max(60, Math.floor((logWidth - 190) / CHAR_WIDTH) * LOG_COLLAPSED_LINES - 4);
    const toggle = (index) => { if (this.expanded.has(index)) this.expanded.delete(index); else this.expanded.add(index); };
    const filters = h_flex().gap(4).flex_wrap().flex_none().children(["all", ...authors].map((key) =>
      this.filterChip(t, `log-filter-${key}`, this.logFilter === key,
        key === "all" ? `All ${board.log.length}` : `${key} ${board.log.filter((e) => roleKey(e.who) === key).length}`,
        () => { this.logFilter = key; })));
    const list = entries.length === 0
      ? div().text_color(t.dim).text_size(12).child("No log entries yet.")
      : v_flex().id("log").flex_1().min_h(0).overflow_y_scrollbar()
        .children(entries.map((e, i) => h_flex().id(`entry-${e.index}`).items_start().gap(10).px(10).py(8)
          .when(i > 0, (el) => el.border_t(1).border_color(t.border))
          .when(e.text.length > collapsedChars, (el) => el.hover((s) => s.bg(t.surface))
            .on_click((_e, cx) => { toggle(e.index); cx.notify(); }))
          .child(div().w(40).flex_none().text_size(12).text_color(t.dim).child(e.time))
          .child(div().w(96).flex_none().child(this.tag(t, e.who, colors.get(roleKey(e.who)))))
          .child(div().flex_1().min_w(0).text_size(12.5)
            .child(TextView.markdown(`log-${e.index}-${this.expanded.has(e.index) ? "full" : "short"}`,
              this.expanded.has(e.index) ? e.text : clip(e.text, collapsedChars)).raw_html(false)))));
    const body = v_flex().gap(10).child(filters).child(list);
    return this.panel(t, "Log", `latest ${entries.length} of ${matching.length}, newest first, click an entry to expand`, body);
  }
}
