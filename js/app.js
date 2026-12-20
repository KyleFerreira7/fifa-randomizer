/*
  VERSUS: the FIFA team randomizer (called Kickoff until 2026-12-20).

  One screen: every team in the hat sits in a honeycomb of round crests, like the Apple
  Watch app grid (biggest in the middle, smaller towards the edges). Spin sends a
  "magnifier" racing across the honeycomb, enlarging whichever crest it passes over. It
  slows down and lands on one team, which grows big in the middle with confetti.

  The buttons at the top decide which teams are in the hat (star levels, clubs, nations);
  the honeycomb rearranges itself when you change them. 5★ teams sit in the middle.
  You can also drag a finger over the honeycomb to look through the teams.

  Quietly, the last few teams drawn are kept out of the next spins (when there are enough
  others), so you get a mixed bag without having to think about it.

  Everything is saved on the phone (localStorage); nothing goes online.

  DEMO MODE (index.html?demo, used by demo.html's phone frame): saves to sessionStorage
  under its own name, so it never touches real picks, and spins once by itself on opening.
*/

// ---------- Settings and saved data ----------

const DEMO = new URLSearchParams(location.search).has("demo");
const STORE_KEY = DEMO ? "versus-demo" : "versus-v1"; // new web address 2026-12-20, so saved settings start fresh anyway
const store = DEMO ? sessionStorage : localStorage;
if (DEMO) document.documentElement.classList.add("demo"); // hides the desktop scrollbar (style.css)

const RECENT_MAX = 8;                 // teams drawn lately that sit out the next spins
const STAR_LEVELS = [4, 4.5, 5];      // star buttons (3.5★ removed 2026-12-19 to save space)
const DEFAULTS = { stars: [4, 4.5, 5], clubs: true, nations: true };

function loadSaved() {
  try {
    return JSON.parse(store.getItem(STORE_KEY)) || {};
  } catch (error) {
    return {}; // broken or missing: start fresh
  }
}

const saved = loadSaved();
const state = {
  settings: { ...DEFAULTS, ...saved.settings },
  recent: saved.recent || [],   // ids of teams drawn lately, newest first
  winner: null,                 // id of the team the last spin landed on
  spinning: false,
};
// Older saves may still have 3.5★ switched on: keep only levels that have a button.
state.settings.stars = state.settings.stars.filter((level) => STAR_LEVELS.includes(level));

function save() {
  const { stars, clubs, nations } = state.settings;
  store.setItem(STORE_KEY, JSON.stringify({ settings: { stars, clubs, nations }, recent: state.recent }));
}

const byId = Object.fromEntries(TEAMS.map((team) => [team.id, team]));

// ---------- Picking a team ----------

/** The teams that match the filters: everything that's "in the hat". */
function hat() {
  const s = state.settings;
  return TEAMS.filter((team) =>
    s.stars.includes(team.stars) &&
    ((team.kind === "club" && s.clubs) || (team.kind === "nation" && s.nations)));
}

const randomItem = (list) => list[Math.floor(Math.random() * list.length)];

/** A random team from the hat, preferring ones that weren't drawn lately. */
function pickWinner(list) {
  const fresh = list.filter((team) => !state.recent.includes(team.id));
  return randomItem(fresh.length ? fresh : list);
}

function remember(team) {
  state.recent = [team.id, ...state.recent.filter((id) => id !== team.id)].slice(0, RECENT_MAX);
  save();
}

// ---------- The honeycomb ----------
/*
  Positions are worked out in "units": 1 unit = the distance between two neighbouring
  crests. A honeycomb is rows of points, every other row shifted half a unit, rows
  0.866 units apart. We take the points closest to the middle (measured on an oval the
  shape of the screen, so the honeycomb fills it), and give them out in order: 5★ teams
  first, so they end up in the middle. Then `unit` (pixels per unit) is chosen so the
  whole thing fits.
*/

const ROW = Math.sqrt(3) / 2;   // honeycomb row spacing, in units
const BUBBLE = 0.92;            // crest circle size, as a share of a unit
const EDGE_SHRINK = 0.32;       // circles at the edge are 32% smaller (the Apple Watch look)
const EDGE_PULL = 0.12;         // ...and pulled in 12% towards the middle

const geo = { width: 0, height: 0, unit: 0, size: 0 };
let slots = new Map();          // team id -> { x, y } (where it sits, in units) and rest scale

/** Where every team in the hat sits. Called when the filters or the screen size change. */
function buildSlots() {
  const stage = document.getElementById("stage");
  geo.width = stage.clientWidth;
  geo.height = stage.clientHeight;

  const teams = hat().sort((a, b) => b.stars - a.stars || a.name.localeCompare(b.name));
  const points = [];
  for (let row = -14; row <= 14; row++) {
    for (let col = -14; col <= 14; col++) {
      const x = col + (Math.abs(row) % 2) * 0.5;
      const y = row * ROW;
      // Distance on an oval the shape of the screen (plus a tiny bit of angle, so ties
      // are broken the same way every time).
      const oval = Math.hypot(x / geo.width, y / geo.height);
      points.push({ x, y, oval, angle: Math.atan2(y, x) });
    }
  }
  points.sort((a, b) => a.oval - b.oval || a.angle - b.angle);
  const used = points.slice(0, teams.length);
  const furthest = Math.max(...used.map((p) => p.oval), 1e-9);

  slots = new Map();
  let reachX = 0, reachY = 0;
  teams.forEach((team, i) => {
    const p = used[i];
    const edge = teams.length > 1 ? (p.oval / furthest) ** 2 : 0;   // 0 in the middle, 1 at the edge
    const pull = 1 - EDGE_PULL * edge;
    const slot = { x: p.x * pull, y: p.y * pull, scale: 1 - EDGE_SHRINK * edge };
    slots.set(team.id, slot);
    reachX = Math.max(reachX, Math.abs(slot.x) + (BUBBLE / 2) * slot.scale);
    reachY = Math.max(reachY, Math.abs(slot.y) + (BUBBLE / 2) * slot.scale);
  });

  // As big as fits, but not silly-big when only a few teams are in the hat.
  geo.unit = Math.min((geo.width / 2 - 2) / reachX, (geo.height / 2 - 2) / reachY, geo.width * 0.34);
  geo.size = geo.unit * BUBBLE;
  stage.style.setProperty("--size", `${geo.size}px`);
}

/*
  What the honeycomb is doing right now:
    focus  where the magnifier is (in units), or null
    lens   0 = no magnifier, 1 = full magnifier
    hot    the team under the magnifier
    result true once a spin has landed (the winner big in the middle)
*/
const view = { focus: null, lens: 0, hot: null, result: false };

/** Put every crest where it should be for the current view. */
function layout() {
  const cx = geo.width / 2, cy = geo.height / 2, half = geo.size / 2;
  const winner = state.winner;
  const bigScale = Math.min(geo.width * 0.5, geo.height * 0.55, 210) / geo.size;

  for (const team of TEAMS) {
    const el = document.querySelector(`.bubble[data-id="${team.id}"]`);
    const slot = slots.get(team.id);
    if (!slot) {
      // Not in the hat: shrink away into the middle.
      el.style.transform = `translate(${cx - half}px, ${cy - half}px) scale(0)`;
      el.style.opacity = 0;
      continue;
    }
    let x = slot.x, y = slot.y, scale = slot.scale, opacity = 1, z = 1;

    if (view.result) {
      if (team.id === winner) { x = 0; y = 0; scale = bigScale; z = 100; }
      else { scale *= 0.7; opacity = 0.14; }
    } else if (view.lens > 0 && view.focus) {
      // The magnifier: crests near it grow, and are pushed outwards a little to make room.
      const dx = x - view.focus.x, dy = y - view.focus.y;
      const near = Math.exp(-((Math.hypot(dx, dy) / 0.95) ** 2));      // 1 right under it, 0 far away
      const push = 0.5 * view.lens * Math.exp(-((Math.hypot(dx, dy) / 1.7) ** 2));
      x += dx * push;
      y += dy * push;
      scale *= 1 + 0.95 * view.lens * near;
      z = 1 + Math.round(near * 40);
    }

    el.style.transform = `translate(${cx + x * geo.unit - half}px, ${cy + y * geo.unit - half}px) scale(${scale})`;
    el.style.opacity = opacity;
    el.style.zIndex = z;
    el.classList.toggle("hot", !view.result && view.lens > 0 && team.id === view.hot);
    el.classList.toggle("win", view.result && team.id === winner);
  }
}

/** The team closest to a point (in units). */
function nearest(point) {
  let best = null, bestDistance = Infinity;
  for (const [id, slot] of slots) {
    const d = Math.hypot(slot.x - point.x, slot.y - point.y);
    if (d < bestDistance) { best = id; bestDistance = d; }
  }
  return best;
}

/** Move the magnifier to a point and update the name underneath. */
function setFocus(point) {
  view.focus = point;
  const hot = nearest(point);
  if (hot !== view.hot) {
    view.hot = hot;
    renderCaption();
  }
  layout();
}

// ---------- Spin ----------

/** Glide the magnifier from a to b over `ms`, easing in and out. */
function glide(a, b, ms) {
  return new Promise((resolve) => {
    const start = performance.now();
    function frame(now) {
      const t = Math.min(1, (now - start) / ms);
      const e = 0.5 - 0.5 * Math.cos(Math.PI * t);
      setFocus({ x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e });
      if (t < 1) requestAnimationFrame(frame); else resolve();
    }
    requestAnimationFrame(frame);
  });
}

/*
  The route the magnifier takes: first a few fast jumps all over the honeycomb, then a
  short wander between neighbours that ends on the winner. (The wander is made by walking
  away from the winner and then reversing it, so it's guaranteed to finish there.)
*/
function spinRoute(list, winner) {
  const ids = list.map((team) => team.id);
  const sweep = [];
  for (let i = 0; i < 7; i++) sweep.push(randomItem(ids));

  const wander = [winner.id];
  for (let i = 0; i < 9; i++) {
    const here = slots.get(wander[wander.length - 1]);
    const neighbours = ids.filter((id) => {
      const s = slots.get(id);
      return Math.hypot(s.x - here.x, s.y - here.y) < 1.1 && !wander.slice(-3).includes(id);
    });
    wander.push(randomItem(neighbours.length ? neighbours : ids));
  }
  return [...sweep, ...wander.reverse()];
}

async function spin() {
  if (state.spinning) return;
  const list = hat();
  if (list.length === 0) {
    toast("No teams in the hat. Turn on a star level, Clubs or Nations.");
    return;
  }
  const winner = pickWinner(list);
  state.spinning = true;
  state.winner = null;
  view.result = false;
  view.lens = 1;
  renderDock();

  const stage = document.getElementById("stage");
  stage.classList.add("live");   // quick transitions, so the magnifier follows smoothly
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const route = reduceMotion ? [winner.id] : spinRoute(list, winner);

  let from = view.focus || { x: 0, y: 0 };
  for (let i = 0; i < route.length; i++) {
    const to = slots.get(route[i]);
    // Fast at first, slowing right down for the last few steps (about 2.5 s in all).
    const ms = 50 + 380 * (i / Math.max(1, route.length - 1)) ** 3;
    await glide(from, { x: to.x, y: to.y }, ms);
    from = { x: to.x, y: to.y };
  }

  // Landed: the winner grows big in the middle, everything else fades back.
  await new Promise((resolve) => setTimeout(resolve, 180));
  stage.classList.remove("live");
  state.spinning = false;
  state.winner = winner.id;
  view.result = true;
  remember(winner);
  layout();
  renderCaption();
  renderDock();
  buzz([30, 40, 30]);
  setTimeout(() => confetti(winner), 260);
}

// ---------- Filters ----------

/** After the filters change: rearrange the honeycomb (CSS animates the crests to their new places). */
function refilter() {
  save();
  state.winner = null;
  view.result = false;
  view.lens = 0;
  view.hot = null;
  view.focus = null;
  renderFilters();
  buildSlots();
  layout();
  renderCaption();
  renderDock();
}

function toggleStars(level) {
  if (state.spinning) return;
  const stars = state.settings.stars;
  state.settings.stars = stars.includes(level) ? stars.filter((s) => s !== level) : [...stars, level];
  refilter();
}

function toggleKind(kind) {
  if (state.spinning) return;
  state.settings[kind] = !state.settings[kind];
  refilter();
  toast(`${kind === "clubs" ? "Clubs" : "Nations"} ${state.settings[kind] ? "on" : "off"}`);
}

// ---------- Looking through the teams with a finger ----------

function pointToUnits(event) {
  const box = document.getElementById("stage").getBoundingClientRect();
  return {
    x: (event.clientX - box.left - geo.width / 2) / geo.unit,
    y: (event.clientY - box.top - geo.height / 2) / geo.unit,
  };
}

function setupTouch() {
  const stage = document.getElementById("stage");
  let dragging = false;
  stage.addEventListener("pointerdown", (event) => {
    if (state.spinning || slots.size === 0) return;
    dragging = true;
    stage.setPointerCapture(event.pointerId);
    stage.classList.add("live");
    view.result = false;   // tapping after a spin goes back to the honeycomb
    view.lens = 1;
    setFocus(pointToUnits(event));
  });
  stage.addEventListener("pointermove", (event) => {
    if (dragging) setFocus(pointToUnits(event));
  });
  const stop = () => {
    if (!dragging) return;
    dragging = false;
    stage.classList.remove("live");
  };
  stage.addEventListener("pointerup", stop);
  stage.addEventListener("pointercancel", stop);
}

// ---------- Small helpers ----------

/** A short vibration (Android only; iPhones ignore it). */
function buzz(pattern) {
  if (navigator.vibrate) navigator.vibrate(pattern);
}

let toastTimer;
function toast(message) {
  const el = document.getElementById("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

/** Make text safe to put inside HTML (team names come from our own list, but just in case). */
function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

/** How bright a colour is, 0 (black) to 255 (white). */
function brightness(hex) {
  const n = parseInt(hex.slice(1), 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
}

/** The colour behind a team's crest. Very light colours (white kits) fall back to the second colour. */
function tint(team) {
  const [main, second] = team.colors;
  if (brightness(main) < 200) return main;
  if (brightness(second) < 200) return second;
  return "#3a3a3c";
}

/** Five stars, filled / half / empty. */
function stars(count) {
  let html = "";
  for (let i = 1; i <= 5; i++) {
    const kind = count >= i ? "full" : count >= i - 0.5 ? "half" : "none";
    html += `<span class="star star-${kind}">★</span>`;
  }
  return `<span class="stars" aria-label="${count} stars">${html}</span>`;
}

// ---------- Drawing the screen ----------

// Outline icons for the Clubs (shield) and Nations (globe) buttons.
const ICONS = {
  clubs: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 3v6c0 4.6-3.4 8-8 9-4.6-1-8-4.4-8-9V6z"/></svg>`,
  nations: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3c2.5 2.6 3.6 5.6 3.6 9s-1.1 6.4-3.6 9c-2.5-2.6-3.6-5.6-3.6-9S9.5 5.6 12 3z"/></svg>`,
};

/** The filters: one glass bar. Stars turn white when on; Clubs / Nations turn green. */
function renderFilters() {
  const s = state.settings;
  document.getElementById("filters").innerHTML = `
    <div class="bar">
      ${STAR_LEVELS.map((level) => `
        <button class="seg" aria-pressed="${s.stars.includes(level)}" aria-label="${level} stars" data-action="stars" data-level="${level}">${level}★</button>`).join("")}
      <span class="divider" aria-hidden="true"></span>
      <button class="seg seg-icon" aria-pressed="${s.clubs}" aria-label="Clubs" data-action="kind" data-kind="clubs">${ICONS.clubs}</button>
      <button class="seg seg-icon" aria-pressed="${s.nations}" aria-label="Nations" data-action="kind" data-kind="nations">${ICONS.nations}</button>
    </div>`;
}

/** The text under the honeycomb: the team in focus, or how many teams are in the hat. */
function renderCaption() {
  const el = document.getElementById("caption");
  const team = view.result ? byId[state.winner] : view.lens > 0 && view.hot ? byId[view.hot] : null;
  el.classList.toggle("is-win", view.result);
  el.setAttribute("aria-busy", state.spinning);
  if (team) {
    el.dataset.tier = team.stars;
    el.innerHTML = `
      <p class="cap-name">${esc(team.name)}</p>
      <p class="cap-sub"><span>${esc(team.league)}</span>${stars(team.stars)}</p>`;
    return;
  }
  const count = slots.size;
  el.dataset.tier = "";
  el.innerHTML = count
    ? `<p class="cap-name">${count} team${count === 1 ? "" : "s"} in the hat</p><p class="cap-sub">Tap the ball to spin</p>`
    : `<p class="cap-name">No teams in the hat</p><p class="cap-sub">Turn on a star level, Clubs or Nations</p>`;
}

function renderDock() {
  const button = document.getElementById("spin");
  button.disabled = slots.size === 0;
  button.classList.toggle("spinning", state.spinning);
  button.setAttribute("aria-label", state.spinning ? "Spinning" : state.winner ? "Spin again" : "Spin");
}

// The football on the Spin button (the same ball as the app icon, see tools/make_icons.py).
const BALL = `<svg class="ball" viewBox="21 21 58 58" aria-hidden="true"><clipPath id="ball-clip"><circle cx="50" cy="50" r="29"/></clipPath><circle cx="50" cy="50" r="29" fill="#fff"/><g clip-path="url(#ball-clip)" fill="#111" stroke="#111" stroke-width="2" stroke-linejoin="round"><polygon points="50.0,40.1 59.4,47.0 55.8,58.0 44.2,58.0 40.6,47.0"/><polygon points="55.1,15.4 58.3,25.1 50.0,31.2 41.7,25.1 44.9,15.4"/><polygon points="84.5,44.2 76.2,50.2 67.9,44.2 71.1,34.4 81.3,34.4"/><polygon points="66.2,81.0 57.9,75.0 61.1,65.2 71.3,65.2 74.5,75.0"/><polygon points="25.5,75.0 28.7,65.2 38.9,65.2 42.1,75.0 33.8,81.0"/><polygon points="18.7,34.4 28.9,34.4 32.1,44.2 23.8,50.2 15.5,44.2"/><path d="M50 40.1V31.1L64 30.8 68.8 24.2M67.9 44.2L64 30.8M59.4 47L67.9 44.2 72.6 57.3 80.3 59.9M61.1 65.2L72.6 57.3M55.8 58L61.1 65.2 50 73.8V81.9M38.9 65.2L50 73.8M44.2 58L38.9 65.2 27.4 57.3 19.7 59.9M32.1 44.2L27.4 57.3M40.6 47L32.1 44.2 36 30.8 31.2 24.2M50 31.1L36 30.8" fill="none"/></g></svg>`;

/** Build the screen once; after that only the parts that change are redrawn. */
function render() {
  document.getElementById("app").innerHTML = `
    <div class="filters" id="filters"></div>
    <div class="stage" id="stage" aria-hidden="true">
      ${TEAMS.map((team) => `
        <div class="bubble${team.light ? " light" : ""}" data-id="${team.id}" style="--tint:${tint(team)}">
          <img src="img/crests/${team.id}.png" alt="" draggable="false" onload="fitCrest(this)" onerror="this.style.visibility='hidden'">
        </div>`).join("")}
    </div>
    <div class="caption" id="caption" aria-live="polite"></div>
    <div class="dock">
      <button class="kick" id="spin" data-action="spin" aria-label="Spin">${BALL}</button>
    </div>`;
  renderFilters();
  buildSlots();
  // Start with every crest folded into the middle, then let them bloom out into place.
  slots.forEach((_, id) => {
    document.querySelector(`.bubble[data-id="${id}"]`).style.transform =
      `translate(${geo.width / 2 - geo.size / 2}px, ${geo.height / 2 - geo.size / 2}px) scale(0)`;
  });
  requestAnimationFrame(() => requestAnimationFrame(layout));
  renderCaption();
  renderDock();
  setupTouch();
}

/**
  Size a crest so all of it sits inside its round bubble, as big as it can, whatever its
  shape. (The crest pictures are trimmed to their edges, so the picture's centre is the
  crest's centre.) It finds the crest's furthest solid pixel from the centre and scales
  that point to just inside the circle; never more than 78% wide or tall, so tall crests
  like Spurs don't touch the top and bottom.
*/
function fitCrest(img) {
  const w = img.naturalWidth, h = img.naturalHeight;
  if (!w || !h) return;
  let far = Math.hypot(w, h) / 2;   // if the pixels can't be read: assume the corners are solid
  try {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const pen = canvas.getContext("2d", { willReadFrequently: true });
    pen.drawImage(img, 0, 0);
    const alpha = pen.getImageData(0, 0, w, h).data;
    far = 0;
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        if (alpha[(y * w + x) * 4 + 3] > 40) far = Math.max(far, Math.hypot(x + 0.5 - w / 2, y + 0.5 - h / 2));
      }
    }
  } catch (error) { /* keep the safe guess */ }
  const scale = Math.min(0.41 / (far || 1), 0.78 / Math.max(w, h));   // share of the bubble per pixel
  img.style.width = `${w * scale * 100}%`;
  img.style.height = `${h * scale * 100}%`;
}

/** A burst of confetti in the team's colours (see .confetti in style.css). */
function confetti(team) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const box = document.getElementById("stage").getBoundingClientRect();
  const layer = document.createElement("div");
  layer.className = "confetti";
  layer.style.top = `${box.top + box.height / 2}px`;
  for (let i = 0; i < 60; i++) {
    const bit = document.createElement("i");
    const angle = Math.random() * Math.PI * 2;
    const distance = 120 + Math.random() * 180;
    bit.style.setProperty("--x", `${Math.cos(angle) * distance}px`);
    bit.style.setProperty("--y", `${Math.sin(angle) * distance - 120}px`);
    bit.style.setProperty("--r", `${Math.random() * 720 - 360}deg`);
    bit.style.background = team.colors[i % 2];
    bit.style.animationDelay = `${Math.random() * 80}ms`;
    layer.appendChild(bit);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), 1600);
}

// ---------- Start-up ----------

// One listener for every button tap: each button says what it does in data-action.
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button || button.disabled) return;
  const data = button.dataset;
  switch (data.action) {
    case "spin": spin(); break;
    case "stars": toggleStars(Number(data.level)); break;
    case "kind": toggleKind(data.kind); break;
  }
});

render();

// Whenever the honeycomb's area changes size (phone turned, window resized), fit it again.
new ResizeObserver(() => {
  const stage = document.getElementById("stage");
  if (stage.clientWidth === geo.width && stage.clientHeight === geo.height) return;
  buildSlots();
  layout();
}).observe(document.getElementById("stage"));

// Demo: spin once by itself, so the phone frame shows it in action straight away.
if (DEMO) setTimeout(spin, 1200);

// Offline support (see sw.js). Only works on https or localhost.
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
