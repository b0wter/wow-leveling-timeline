// Draws the timeline from data.js and handles characters, each with marks (want to go / started / completed /
// blacklisted) and a level. Saved in localStorage; a character can be shared via the URL hash.

// new marks go at the end; the names appear in saved state and share links, so never rename one
const MARKS = ["done", "want", "hide", "start"];
const STORAGE_KEY = "wow-charts-v2";
const OLD_STORAGE_KEY = "wow-charts-marks-v1"; // marks only, from before characters existed
const MAX_LEVEL = 60;
const MAX_CHARS = 20;
const NAME_MAX = 40;
const SHORT = 3;      // bars narrower than this many levels put their label after the bar
const LABEL_ROOM = 8; // levels kept free after a short bar so its label doesn't run into the next bar

// Greedy interval packing (optimal for intervals): returns Map id -> lane (1-based) and the lane count.
// too narrow for a label inside, counting dashed parts: the label goes after the bar
function isShort(it) {
  return (it.hi ?? it.max) - (it.lo ?? it.min) < SHORT;
}

function pack(items) {
  // lanes use the full (dashed) range where there is one
  const sorted = [...items].sort((a, b) => (a.lo ?? a.min) - (b.lo ?? b.min) || b.max - a.max);
  const ends = [];
  const lane = new Map();
  for (const it of sorted) {
    const reserve = Math.max(it.hi ?? it.max, isShort(it) ? it.max + LABEL_ROOM : it.max);
    let i = ends.findIndex((end) => end <= (it.lo ?? it.min));
    if (i === -1) { i = ends.length; ends.push(reserve); } else ends[i] = reserve;
    lane.set(it.id, i + 1);
  }
  return { lane, count: ends.length };
}

// One character as text, e.g. "done=3,7&want=12&lvl=23". Used in share links and inside saved state.
// marks: Map of bar id (string of digits) -> one of MARKS; level: 1–60 or null.
function encode(marks, level) {
  const parts = [];
  for (const mark of MARKS) {
    const ids = [...marks].filter(([, m]) => m === mark).map(([id]) => Number(id)).sort((a, b) => a - b);
    if (ids.length) parts.push(`${mark}=${ids.join(",")}`);
  }
  if (level) parts.push(`lvl=${level}`);
  return parts.join("&");
}

// Inverse of encode. Input is untrusted (URL, storage): unknown ids and invalid levels are dropped.
function decode(text, known) {
  const marks = new Map();
  const params = new URLSearchParams(text);
  for (const mark of MARKS) {
    for (const id of (params.get(mark) || "").split(",")) {
      if (/^\d{1,4}$/.test(id) && known.has(id)) marks.set(id, mark);
    }
  }
  return { marks, level: parseLevel(params.get("lvl")) };
}

function parseLevel(v) {
  const n = Number(v);
  return v !== null && v !== "" && Number.isInteger(n) && n >= 1 && n <= MAX_LEVEL ? n : null;
}

function cleanName(s) { return String(s ?? "").trim().slice(0, NAME_MAX); }

// Saved state: { current: index, chars: [{ name, marks, level }] }. Returns null if the text is unusable.
function parseStore(json, known) {
  let obj;
  try { obj = JSON.parse(json); } catch { return null; }
  if (!obj || !Array.isArray(obj.chars)) return null;
  const chars = obj.chars.slice(0, MAX_CHARS)
    .filter((c) => c && typeof c.name === "string" && typeof c.data === "string")
    .map((c) => ({ name: cleanName(c.name) || "Character", ...decode(c.data, known) }));
  if (!chars.length) return null;
  const current = Number.isInteger(obj.current) && obj.current >= 0 && obj.current < chars.length ? obj.current : 0;
  return { current, chars };
}

function serializeStore(store) {
  return JSON.stringify({ v: 2, current: store.current, chars: store.chars.map((c) => ({ name: c.name, data: encode(c.marks, c.level) })) });
}

if (typeof module !== "undefined") module.exports = { encode, decode, parseLevel, parseStore, serializeStore, pack, MARKS };

if (typeof document !== "undefined") {
  const $ = (id) => document.getElementById(id);
  const timeline = $("timeline");
  const scroller = timeline.parentElement;
  const FACTION_CLASS = { Alliance: "", Horde: " h", Contested: " c" };

  // twoRows (dungeons): name on top, starting at the left end of the dashed part; level numbers in the row below
  function makeBar(it, row, twoRows) {
    const bar = document.createElement("div");
    bar.className = "bar" + FACTION_CLASS[it.faction] + (isShort(it) ? " short" : "") + (twoRows ? " two" : "");
    bar.dataset.id = it.id;
    bar.dataset.faction = it.faction;
    bar.dataset.max = it.max;
    bar.style.cssText = `--r:${row};--s:${it.min};--e:${it.max}`;
    // levels only some sources give: a dashed outline around the core bar
    if (it.lo < it.min) { bar.dataset.xl = it.lo; bar.style.setProperty("--xl", it.min - it.lo); }
    if (it.hi > it.max) { bar.dataset.xr = it.hi; bar.style.setProperty("--xr", it.hi - it.max); }
    const label = document.createElement("span");
    const name = document.createElement("span");
    name.className = "n";
    name.textContent = it.name;
    const short = isShort(it);
    const num = (text, cls) => {
      const el = document.createElement("small");
      el.textContent = text;
      if (cls) el.className = cls;
      if (!short) el.setAttribute("aria-hidden", "true");  // the sr text below reads the range once, in order
      return el;
    };
    const sr = document.createElement("span");
    sr.className = "sr";
    sr.textContent = (short ? "" : `, ${it.min}–${it.max}`) + `, ${it.faction}` + (it.continent ? `, ${it.continent}` : "");
    // short bars keep "name 59–60" outside the bar; others put the core's first and last level at its edges
    if (!short) (twoRows ? bar : label).append(num(it.min, "start"));
    if (it.continent) {
      const ct = document.createElement("span");
      ct.className = "ct";
      ct.setAttribute("aria-hidden", "true");
      ct.textContent = it.continent === "Kalimdor" ? "K" : "E";
      label.append(ct);
    }
    label.append(name);
    if (short) label.append(num(`${it.min}–${it.max}`)); else bar.append(num(it.max, "end"));
    label.append(sr);
    if (twoRows && !short) {
      // the name's own layer spans the dashed parts too, so the pinned name can use them while scrolling
      const full = document.createElement("div");
      full.className = "full";
      full.append(label);
      bar.prepend(full);
    } else bar.prepend(label);
    return bar;
  }

  function heading(text) {
    const h = document.createElement("h2");
    h.className = "sr";
    h.textContent = text;
    return h;
  }

  // Zones stack upward from the axis, dungeons downward.
  const z = pack(ZONES), d = pack(DUNGEONS);
  timeline.style.setProperty("--zl", z.count);
  timeline.style.setProperty("--dl", d.count);
  const byLevel = (a, b) => a.min - b.min || a.max - b.max; // DOM order = reading order for screen readers
  timeline.append(heading("Zones"), ...[...ZONES].sort(byLevel).map((it) => makeBar(it, z.count + 1 - z.lane.get(it.id))));
  timeline.append(heading("Dungeons"), ...[...DUNGEONS].sort(byLevel).map((it) => makeBar(it, z.count + 1 + d.lane.get(it.id), true)));

  // "My level" line through the whole chart, with a tag on the axis
  const levelLine = document.createElement("div");
  levelLine.className = "you";
  const levelTag = document.createElement("div");
  levelTag.className = "you-tag";
  for (const el of [levelLine, levelTag]) el.setAttribute("aria-hidden", "true");
  levelLine.hidden = true;
  // the level axis doubles as a slider: a transparent range input over the axis row, the tag is its visible handle
  const levelSlider = document.createElement("input");
  Object.assign(levelSlider, { type: "range", min: 0, max: MAX_LEVEL, step: 1, value: 0, className: "level-slider" });
  levelSlider.setAttribute("aria-label", "My level (0 = not set)");
  timeline.append(levelLine, levelSlider, levelTag);

  const bars = [...timeline.querySelectorAll(".bar[data-id]")];
  const known = new Set(bars.map((b) => b.dataset.id));
  const byId = new Map(bars.map((b) => [b.dataset.id, b]));
  const dialog = $("mark-dialog");
  const status = $("status");
  const charSelect = $("char");
  const factionButtons = { Horde: $("hide-horde"), Alliance: $("hide-alliance") };
  const editControls = [charSelect, $("char-new"), $("char-rename"), $("char-delete"), levelSlider,
    factionButtons.Horde, factionButtons.Alliance, $("reset")];

  const emptyChar = (name) => ({ name, marks: new Map(), level: null });
  function load() {
    try {
      const saved = parseStore(localStorage.getItem(STORAGE_KEY), known);
      if (saved) return saved;
      const old = localStorage.getItem(OLD_STORAGE_KEY);
      if (old) return { current: 0, chars: [{ ...emptyChar("Character 1"), marks: decode(old, known).marks }] };
    } catch { /* storage blocked */ }
    return { current: 0, chars: [emptyChar("Character 1")] };
  }
  function save() { try { localStorage.setItem(STORAGE_KEY, serializeStore(store)); } catch { /* storage blocked: lasts for this visit only */ } }

  const store = load();
  let shared = null; // { marks, level } from a shared link, shown read-only until saved or dismissed
  const me = () => store.chars[store.current];
  const view = () => shared || me();
  const idsOf = (faction) => bars.filter((b) => b.dataset.faction === faction).map((b) => b.dataset.id);
  const allHidden = (faction) => idsOf(faction).every((id) => view().marks.get(id) === "hide");

  function render() {
    const { marks, level } = view();
    for (const [id, bar] of byId) {
      const mark = marks.get(id);
      if (mark) bar.dataset.mark = mark; else delete bar.dataset.mark;
      bar.toggleAttribute("data-old", !!level && Number(bar.dataset.max) < level);
      bar.setAttribute("aria-disabled", String(!!shared));
    }
    levelLine.hidden = !level;
    for (const el of [levelLine, levelTag]) el.style.setProperty("--l", level || 0);
    levelTag.textContent = level ? `Lv ${level}` : "Lv –";
    levelTag.classList.toggle("unset", !level);
    levelSlider.value = level || 0;
    levelSlider.setAttribute("aria-valuetext", level ? `Level ${level}` : "No level set");
    charSelect.replaceChildren(...store.chars.map((c, i) => new Option(c.name, i, false, i === store.current)));
    for (const [faction, btn] of Object.entries(factionButtons)) btn.setAttribute("aria-pressed", String(allHidden(faction)));
    for (const el of editControls) el.disabled = !!shared;
    $("char-delete").disabled = !!shared || store.chars.length === 1;
    $("shared-banner").hidden = !shared;
  }

  function scrollToLevel(smooth) {
    if (levelLine.hidden) return;
    const x = levelLine.getBoundingClientRect().left - scroller.getBoundingClientRect().left + scroller.scrollLeft;
    scroller.scrollTo({ left: x - scroller.clientWidth / 3, behavior: smooth ? "smooth" : "auto" });
  }

  function clearHash() { history.replaceState(null, "", location.pathname + location.search); }
  function readHash() {
    const text = location.hash.slice(1);
    shared = text ? decode(text, known) : null;
    render();
    scrollToLevel(false);
  }

  function say(text) { status.textContent = text; setTimeout(() => { if (status.textContent === text) status.textContent = ""; }, 4000); }
  function commit() { save(); render(); }
  function askName(question, fallback) {
    const answer = prompt(question, fallback);
    return answer === null ? null : cleanName(answer) || fallback;
  }
  function addChar(char) {
    if (store.chars.length >= MAX_CHARS) { say(`At most ${MAX_CHARS} characters.`); return false; }
    store.chars.push(char);
    store.current = store.chars.length - 1;
    return true;
  }

  // marking a bar
  // Wowhead links only ever point into its /forever/ section: Classic and retail pages for the same instance differ.
  const itemById = new Map([...ZONES, ...DUNGEONS].map((it) => [String(it.id), it]));
  function wowheadLinks(it) {
    const label = (url) => (url.includes("/dungeon-journal/") ? "Bosses & loot on Wowhead" : "Open on Wowhead");
    if (typeof it.wowhead === "string") return [[label(it.wowhead), it.wowhead]];
    if (Array.isArray(it.wowhead)) return it.wowhead.map(([wing, url]) => [`${label(url)}: ${wing}`, url]);
    return [];
  }
  function fillInfo(it) {
    const info = $("mark-info");
    info.replaceChildren();
    const where = [it.continent, it.location].filter(Boolean).join(" · ");
    if (where) info.append(Object.assign(document.createElement("span"), { textContent: where }));
    if (it.lo != null) info.append(Object.assign(document.createElement("span"), { textContent: `Core levels ${it.min}–${it.max} · some sources ${it.lo}–${it.hi}` }));
    for (const [text, href] of wowheadLinks(it)) {
      info.append(Object.assign(document.createElement("a"), { textContent: text, href, target: "_blank", rel: "noopener" }));
    }
  }

  let editing = null;
  function openMenu(bar) {
    editing = bar.dataset.id;
    const it = itemById.get(editing);
    dialog.querySelector("h2").textContent = it.name;
    fillInfo(it);
    for (const b of dialog.querySelectorAll("button[value]")) {
      b.setAttribute("aria-pressed", String((view().marks.get(editing) || "none") === b.value));
      if (b.value !== "cancel") b.disabled = !!shared;  // shared view: info and links only
    }
    dialog.showModal();
  }
  dialog.addEventListener("close", () => {
    const v = dialog.returnValue;
    if (!shared && editing && (MARKS.includes(v) || v === "none")) {
      if (v === "none") me().marks.delete(editing); else me().marks.set(editing, v);
      commit();
    }
    if (editing) byId.get(editing).focus();
    editing = null;
    dialog.returnValue = "";
  });
  // a click on the backdrop targets the dialog itself but lands outside its box: treat it as Cancel
  dialog.addEventListener("click", (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close("cancel");
  });

  for (const bar of bars) {
    bar.tabIndex = 0;
    bar.setAttribute("role", "button");
    bar.addEventListener("click", () => openMenu(bar));
    bar.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openMenu(bar); }
    });
  }

  // characters
  charSelect.addEventListener("change", () => { store.current = Number(charSelect.value); commit(); scrollToLevel(true); });
  $("char-new").addEventListener("click", () => {
    const name = askName("Name of the new character:", `Character ${store.chars.length + 1}`);
    if (name !== null && addChar(emptyChar(name))) { commit(); say(`Created “${name}”.`); }
  });
  $("char-rename").addEventListener("click", () => {
    const name = askName("New name:", me().name);
    if (name !== null) { me().name = name; commit(); }
  });
  $("char-delete").addEventListener("click", () => {
    if (store.chars.length === 1 || !confirm(`Delete “${me().name}” and all its marks?`)) return;
    store.chars.splice(store.current, 1);
    store.current = Math.max(0, store.current - 1);
    commit();
    scrollToLevel(true);
  });

  // my level
  // live while dragging, saved once on release; no auto-scroll here, it would fight the drag
  levelSlider.addEventListener("input", () => { me().level = parseLevel(levelSlider.value); render(); });
  levelSlider.addEventListener("change", save);

  // Toggle: blacklist every zone and dungeon of a faction, or, if all already are, un-blacklist them.
  // Blacklisting replaces other marks on those bars.
  for (const [faction, btn] of Object.entries(factionButtons)) {
    btn.addEventListener("click", () => {
      const unhide = allHidden(faction);
      for (const id of idsOf(faction)) { if (unhide) me().marks.delete(id); else me().marks.set(id, "hide"); }
      commit();
      say(unhide ? `${faction} shown again.` : `${faction} zones and dungeons blacklisted.`);
    });
  }

  $("share").addEventListener("click", async () => {
    const url = location.origin + location.pathname + location.search + "#" + encode(view().marks, view().level);
    try { await navigator.clipboard.writeText(url); say("Link copied."); }
    catch { prompt("Copy this link:", url); }
  });

  $("reset").addEventListener("click", () => {
    if (!confirm(`Remove all marks of “${me().name}”?`)) return;
    me().marks = new Map();
    commit();
    say("All marks removed.");
  });

  $("keep").addEventListener("click", () => {
    const name = askName("Name for this character:", "Shared character");
    if (name === null || !addChar({ name, ...shared })) return;
    shared = null;
    clearHash();
    commit();
    say(`Saved as “${name}”.`);
  });
  $("back").addEventListener("click", () => { shared = null; clearHash(); render(); scrollToLevel(false); });

  window.addEventListener("hashchange", readHash);
  readHash();

  // offline support / install to home screen (GitHub Pages is https; skipped on file:// and in sandboxed previews)
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
}
