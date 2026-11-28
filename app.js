// Draws the timeline from data.js and handles marks (completed / want to go / blacklisted),
// saved in localStorage and shareable via the URL hash.
// new marks go at the end; the names appear in saved state and share links, so never rename one
const MARKS = ["done", "want", "hide", "start"];
const STORAGE_KEY = "wow-charts-marks-v1";
const SHORT = 3;     // bars narrower than this many levels put their label after the bar
const LABEL_ROOM = 8; // levels kept free after a short bar so its label doesn't run into the next bar

// Greedy interval packing (optimal for intervals): returns Map id -> lane (1-based) and the lane count.
function pack(items) {
  const sorted = [...items].sort((a, b) => a.min - b.min || b.max - a.max);
  const ends = [];
  const lane = new Map();
  for (const it of sorted) {
    const reserve = it.max - it.min < SHORT ? it.max + LABEL_ROOM : it.max;
    let i = ends.findIndex((end) => end <= it.min);
    if (i === -1) { i = ends.length; ends.push(reserve); } else ends[i] = reserve;
    lane.set(it.id, i + 1);
  }
  return { lane, count: ends.length };
}

// state: Map of bar id (string of digits) -> one of MARKS. Only ids in `known` are kept (URL and storage are untrusted).
function encode(state) {
  const parts = [];
  for (const mark of MARKS) {
    const ids = [...state].filter(([, m]) => m === mark).map(([id]) => Number(id)).sort((a, b) => a - b);
    if (ids.length) parts.push(`${mark}=${ids.join(",")}`);
  }
  return parts.join("&");
}

function decode(text, known) {
  const state = new Map();
  const params = new URLSearchParams(text);
  for (const mark of MARKS) {
    for (const id of (params.get(mark) || "").split(",")) {
      if (/^\d{1,4}$/.test(id) && known.has(id)) state.set(id, mark);
    }
  }
  return state;
}

if (typeof module !== "undefined") module.exports = { encode, decode, pack, MARKS };

if (typeof document !== "undefined") {
  const timeline = document.getElementById("timeline");
  const FACTION_CLASS = { Alliance: "", Horde: " h", Contested: " c" };

  function makeBar(it, row) {
    const bar = document.createElement("div");
    bar.className = "bar" + FACTION_CLASS[it.faction] + (it.max - it.min < SHORT ? " short" : "");
    bar.dataset.id = it.id;
    bar.dataset.faction = it.faction;
    bar.style.cssText = `--r:${row};--s:${it.min};--e:${it.max}`;
    const label = document.createElement("span");
    const name = document.createElement("span");
    name.className = "n";
    name.textContent = it.name;
    const range = document.createElement("small");
    range.textContent = `${it.min}–${it.max}`;
    const sr = document.createElement("span");
    sr.className = "sr";
    sr.textContent = `, ${it.faction}`;
    range.append(sr);
    label.append(name, range);
    bar.append(label);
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
  timeline.append(heading("Dungeons"), ...[...DUNGEONS].sort(byLevel).map((it) => makeBar(it, z.count + 1 + d.lane.get(it.id))));

  const bars = [...timeline.querySelectorAll(".bar[data-id]")];
  const known = new Set(bars.map((b) => b.dataset.id));
  const byId = new Map(bars.map((b) => [b.dataset.id, b]));
  const dialog = document.getElementById("mark-dialog");
  const banner = document.getElementById("shared-banner");
  const status = document.getElementById("status");
  const factionButtons = { Horde: document.getElementById("hide-horde"), Alliance: document.getElementById("hide-alliance") };

  const load = () => { try { return decode(localStorage.getItem(STORAGE_KEY) || "", known); } catch { return new Map(); } };
  const save = (s) => { try { localStorage.setItem(STORAGE_KEY, encode(s)); } catch { /* storage blocked: marks last for this visit only */ } };

  let mine = load();
  let shared = null; // state from a shared link, shown read-only until the user keeps it or goes back
  const current = () => shared || mine;
  const idsOf = (faction) => bars.filter((b) => b.dataset.faction === faction).map((b) => b.dataset.id);
  const allHidden = (faction) => idsOf(faction).every((id) => current().get(id) === "hide");

  function render() {
    for (const [id, bar] of byId) {
      const mark = current().get(id);
      if (mark) bar.dataset.mark = mark; else delete bar.dataset.mark;
      bar.setAttribute("aria-disabled", String(!!shared));
    }
    for (const [faction, btn] of Object.entries(factionButtons)) btn.setAttribute("aria-pressed", String(allHidden(faction)));
    banner.hidden = !shared;
  }

  function clearHash() { history.replaceState(null, "", location.pathname + location.search); }

  function readHash() {
    const text = location.hash.slice(1);
    shared = text ? decode(text, known) : null;
    render();
  }

  function say(text) { status.textContent = text; setTimeout(() => { if (status.textContent === text) status.textContent = ""; }, 4000); }
  function blockedWhileShared() {
    if (shared) say("This is a shared view. Choose “Keep this” to edit it.");
    return !!shared;
  }
  function commit() { save(mine); render(); }

  let editing = null;
  function openMenu(bar) {
    if (blockedWhileShared()) return;
    editing = bar.dataset.id;
    dialog.querySelector("h2").textContent = bar.querySelector(".n").textContent;
    for (const b of dialog.querySelectorAll("button[value]")) b.setAttribute("aria-pressed", String((mine.get(editing) || "none") === b.value));
    dialog.showModal();
  }

  dialog.addEventListener("close", () => {
    const v = dialog.returnValue;
    if (editing && (MARKS.includes(v) || v === "none")) {
      if (v === "none") mine.delete(editing); else mine.set(editing, v);
      commit();
    }
    if (editing) byId.get(editing).focus();
    editing = null;
    dialog.returnValue = "";
  });

  for (const bar of bars) {
    bar.tabIndex = 0;
    bar.setAttribute("role", "button");
    bar.addEventListener("click", () => openMenu(bar));
    bar.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openMenu(bar); }
    });
  }

  // Toggle: blacklist every zone and dungeon of a faction, or, if all already are, un-blacklist them.
  // Blacklisting replaces other marks on those bars.
  for (const [faction, btn] of Object.entries(factionButtons)) {
    btn.addEventListener("click", () => {
      if (blockedWhileShared()) return;
      const unhide = allHidden(faction);
      for (const id of idsOf(faction)) { if (unhide) mine.delete(id); else mine.set(id, "hide"); }
      commit();
      say(unhide ? `${faction} shown again.` : `${faction} zones and dungeons blacklisted.`);
    });
  }

  document.getElementById("share").addEventListener("click", async () => {
    const url = location.origin + location.pathname + location.search + "#" + encode(mine);
    try { await navigator.clipboard.writeText(url); say("Link copied."); }
    catch { window.prompt("Copy this link:", url); }
  });

  document.getElementById("reset").addEventListener("click", () => {
    if (blockedWhileShared()) return;
    if (!confirm("Remove all your marks?")) return;
    mine = new Map();
    commit();
    say("All marks removed.");
  });

  document.getElementById("keep").addEventListener("click", () => {
    mine = shared; shared = null;
    save(mine); clearHash(); render();
    say("Saved as your marks.");
  });

  document.getElementById("back").addEventListener("click", () => { shared = null; clearHash(); render(); });

  window.addEventListener("hashchange", readHash);
  readHash();
}
