// Marks (completed / want to go / blacklisted) for timeline bars, saved in localStorage and shareable via the URL hash.
const MARKS = ["done", "want", "hide"];
const STORAGE_KEY = "wow-charts-marks-v1";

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

if (typeof module !== "undefined") module.exports = { encode, decode, MARKS };

if (typeof document !== "undefined") {
  const bars = [...document.querySelectorAll(".bar[data-id]")];
  const known = new Set(bars.map((b) => b.dataset.id));
  const byId = new Map(bars.map((b) => [b.dataset.id, b]));
  const dialog = document.getElementById("mark-dialog");
  const banner = document.getElementById("shared-banner");
  const status = document.getElementById("status");

  const load = () => { try { return decode(localStorage.getItem(STORAGE_KEY) || "", known); } catch { return new Map(); } };
  const save = (s) => { try { localStorage.setItem(STORAGE_KEY, encode(s)); } catch { /* storage blocked: marks last for this visit only */ } };

  let mine = load();
  let shared = null; // state from a shared link, shown read-only until the user keeps it or goes back
  const current = () => shared || mine;

  function render() {
    for (const [id, bar] of byId) {
      const mark = current().get(id);
      if (mark) bar.dataset.mark = mark; else delete bar.dataset.mark;
      bar.setAttribute("aria-disabled", String(!!shared));
    }
    banner.hidden = !shared;
  }

  function clearHash() { history.replaceState(null, "", location.pathname + location.search); }

  function readHash() {
    const text = location.hash.slice(1);
    shared = text ? decode(text, known) : null;
    render();
  }

  function say(text) { status.textContent = text; setTimeout(() => { if (status.textContent === text) status.textContent = ""; }, 4000); }

  let editing = null;
  function openMenu(bar) {
    if (shared) { say("This is a shared view. Choose “Keep this” to edit it."); return; }
    editing = bar.dataset.id;
    dialog.querySelector("h2").textContent = bar.querySelector(".n").textContent;
    for (const b of dialog.querySelectorAll("button[value]")) b.setAttribute("aria-pressed", String((mine.get(editing) || "none") === b.value));
    dialog.showModal();
  }

  dialog.addEventListener("close", () => {
    const v = dialog.returnValue;
    if (editing && (MARKS.includes(v) || v === "none")) {
      if (v === "none") mine.delete(editing); else mine.set(editing, v);
      save(mine);
      render();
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

  document.getElementById("share").addEventListener("click", async () => {
    const url = location.origin + location.pathname + location.search + "#" + encode(mine);
    try { await navigator.clipboard.writeText(url); say("Link copied."); }
    catch { window.prompt("Copy this link:", url); }
  });

  document.getElementById("reset").addEventListener("click", () => {
    if (!confirm("Remove all your marks?")) return;
    mine = new Map();
    save(mine);
    render();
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
