// A summarized view of a factory run, read from its coordination file (props.file).

import { View, div } from "gpui-kit";
import { v_flex, h_flex, TextView } from "gpui-base";
import { agents, terminals, theme, run, props, home, readTextFile, watchFolder, window, checking } from "herdr";
import { parseCoordination, roleKey } from "./parse.js";

const POLL_MS = 10000;
const LOG_LINES = 50;
const CARD_MIN_WIDTH = 260;
const CARD_GAP = 12;
const GROUP_PADDING = 12;
const STATUS_LINES = 4;
const BUG_CHARS = 110;
const LOG_COLLAPSED_LINES = 2;
const CHAR_WIDTH = 7.4;

const STATUS_LABEL = { working: "working", blocked: "needs you", done: "done", idle: "idle", gone: "gone", pending: "pending" };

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

    return root
      .child(this.header(t, board, cards))
      .child(v_flex().flex_1().min_h(0).p(16).gap(16)
        .child(div().id("agents").flex_none().max_h("55%").overflow_y_scrollbar()
          .child(this.agentSection(t, board, cards, colors)))
        .child((wide ? h_flex().items_stretch() : v_flex()).flex_1().min_h(0).gap(16)
          .child(this.planPanel(t, board, colors).flex_1().min_w(0).min_h(0))
          .child(v_flex().gap(16).min_h(0).when(wide, (el) => el.w("40%").flex_none()).when(!wide, (el) => el.flex_1())
            .child(this.bugsPanel(t, board, colors).flex_none().max_h(220))
            .child(this.logPanel(t, board, colors, wide).flex_1().min_h(0)))));
  }

  agentSection(t, board, cards, colors) {
    const inner = Math.max(CARD_MIN_WIDTH, this.width - 32);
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
    return h_flex().flex_wrap().gap(CARD_GAP).items_start()
      .children(cards.map((c, i) => this.card(t, board, c, colors.get(c.key), cardWidth, `${prefix}-${i}`)));
  }

  card(t, board, c, roleColor, width, id) {
    const line = board.status.find((s) => s.key === c.key) ?? board.status.find((s) => s.address && s.address === c.address);
    const blocked = c.status === "blocked";
    const dotColor = { working: t.working, blocked: t.blocked, done: t.done, idle: t.idle }[c.status] ?? t.unknown;
    const reachable = isAddress(c.address) && c.status !== "gone";
    const dot = div().size(8).rounded(4).bg(dotColor).flex_none()
      .when(c.status === "working" || blocked, (el) => el.loop("opacity", { from: 0.35, to: 1, period: 1200 }));
    return v_flex().id(`card-${id}`).w(width).h(136).p(12).gap(6).rounded(8).overflow_hidden()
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
      .child(div().text_size(12).line_height(1.35).text_color(line?.text ? t.muted : t.dim).overflow_hidden().flex_1()
        .child(line?.text ? clip(line.text, Math.floor((width - 24) / 7.4) * STATUS_LINES - 8) : "No status line yet."));
  }

  panel(t, title, count, body) {
    return v_flex().gap(8).min_h(0)
      .child(h_flex().gap(6).items_center()
        .child(div().text_size(12).font_semibold().text_color(t.muted).child(title.toUpperCase()))
        .when(count !== null, (el) => el.child(div().text_size(12).text_color(t.dim).child(String(count)))))
      .child(body.flex_1().min_h(0));
  }

  tag(t, who, color) {
    return div().px(6).rounded(4).text_size(11).font_semibold().flex_none()
      .bg(withAlpha(color ?? t.muted, "26")).text_color(color ?? t.muted).child(who || "?");
  }

  bugsPanel(t, board, colors) {
    const open = board.bugs.filter((b) => b.state === "open");
    const body = open.length === 0
      ? div().text_color(t.dim).text_size(12).child("No open bugs.")
      : div().id("bugs").overflow_y_scrollbar().child(v_flex().gap(6).children(open.map((b, i) => v_flex().id(`bug-${i}`).p(10).gap(4).rounded(6)
        .bg(t.background).border(1).border_color(t.border)
        .child(h_flex().gap(6).items_center().flex_wrap()
          .child(this.tag(t, b.from, colors.get(roleKey(b.from.split(/[ ,]/)[0]))))
          .child(div().text_size(11).text_color(t.dim).child("→"))
          .child(div().text_size(11).text_color(t.muted).child(b.to)))
        .child(div().text_size(12).line_height(1.35).child(clip(b.text, BUG_CHARS))))));
    return this.panel(t, "Open bugs", open.length, body);
  }

  planPanel(t, board, colors) {
    const plan = board.plan;
    const left = plan.filter((p) => !p.done);
    const done = plan.filter((p) => p.done);
    const row = (p, i) => h_flex().id(`plan-${p.done ? "done" : "left"}-${i}`).items_start().gap(10).px(10).py(7)
      .when(i > 0 || p.done, (el) => el.border_t(1).border_color(t.border))
      .child(div().w(14).flex_none().text_size(12).text_color(p.done ? t.done : t.dim).child(p.done ? "✓" : "○"))
      .child(div().w(96).flex_none().child(this.tag(t, p.owner, colors.get(roleKey(p.owner)))))
      .child(div().flex_1().min_w(0).text_size(12.5).line_height(1.35).text_color(p.done ? t.dim : t.foreground).child(p.text));
    const share = plan.length > 0 ? done.length / plan.length : 0;
    const body = plan.length === 0
      ? div().text_color(t.dim).text_size(12).child("No Plan section yet.")
      : v_flex().gap(8)
        .child(div().h(6).rounded(3).bg(t.border).overflow_hidden().flex_none()
          .child(div().h_full().w(`${Math.round(share * 100)}%`).rounded(3).bg(t.done)))
        .child(v_flex().id("plan").flex_1().min_h(0).overflow_y_scrollbar().rounded(6).border(1).border_color(t.border).bg(t.background)
          .children([...left.map(row), ...done.map(row)]));
    return this.panel(t, "Plan", `${done.length}/${plan.length} done, ${left.length} left`, body);
  }

  logPanel(t, board, colors, wide) {
    const entries = board.log.slice(-LOG_LINES).reverse();
    const logWidth = (this.width - 48) * (wide ? 0.4 : 1);
    const collapsedChars = Math.max(60, Math.floor((logWidth - 190) / CHAR_WIDTH) * LOG_COLLAPSED_LINES - 4);
    const toggle = (index) => { if (this.expanded.has(index)) this.expanded.delete(index); else this.expanded.add(index); };
    const body = entries.length === 0
      ? div().text_color(t.dim).text_size(12).child("No log entries yet.")
      : v_flex().id("log").overflow_y_scrollbar().rounded(6).border(1).border_color(t.border).bg(t.background)
        .children(entries.map((e, i) => h_flex().id(`entry-${e.index}`).items_start().gap(10).px(10).py(8)
          .when(i > 0, (el) => el.border_t(1).border_color(t.border))
          .when(e.text.length > collapsedChars, (el) => el.hover((s) => s.bg(t.surface))
            .on_click((_e, cx) => { toggle(e.index); cx.notify(); }))
          .child(div().w(40).flex_none().text_size(12).text_color(t.dim).child(e.time))
          .child(div().w(96).flex_none().child(this.tag(t, e.who, colors.get(roleKey(e.who)))))
          .child(div().flex_1().min_w(0).text_size(12.5)
            .child(TextView.markdown(`log-${e.index}-${this.expanded.has(e.index) ? "full" : "short"}`,
              this.expanded.has(e.index) ? e.text : clip(e.text, collapsedChars)).raw_html(false)))));
    return this.panel(t, "Log", `latest ${entries.length} of ${board.log.length}, newest first, click an entry to expand`, body);
  }
}
