/*
  KICKOFF: the FIFA team randomizer.

  Two ways to play:
    Together  you're on the same side (co-op vs the computer). Spin draws 3 teams,
              you tap the one you want. No more spinning 10 times.
    Versus    you play each other. Spin gives each player a team with the SAME star
              rating, so it's a fair match. Each player gets one reroll.

  Filters on the screen decide which teams are in the hat (star levels, clubs, nations).
  Teams you played recently are left out of the next spins, so you get a mixed bag.

  Everything is saved on the phone (localStorage); nothing goes online.
*/

// ---------- Settings and saved data ----------

const STORE_KEY = "kickoff-v1";
const RECENT_MAX = 12;               // how many recent teams to keep out of the hat
const STAR_LEVELS = [3.5, 4, 4.5, 5];
const TOGETHER_CHOICES = 3;          // how many teams "Together" draws
const VERSUS_REROLLS = 1;            // rerolls per player in "Versus"

const DEFAULTS = { mode: "together", stars: [4, 4.5, 5], clubs: true, nations: true };

function loadSaved() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) || {};
  } catch (error) {
    return {}; // broken or missing: start fresh
  }
}

const saved = loadSaved();
const state = {
  settings: { ...DEFAULTS, ...saved.settings },
  recent: saved.recent || [],   // ids of teams played lately, newest first
  draw: null,                   // what's on screen after a spin (see makeDraw)
  spinning: false,
};

function save() {
  localStorage.setItem(STORE_KEY, JSON.stringify({ settings: state.settings, recent: state.recent }));
}

const byId = Object.fromEntries(TEAMS.map((team) => [team.id, team]));

// ---------- Picking teams ----------

/** The teams that match the filters: everything that's "in the hat". */
function hat() {
  const s = state.settings;
  return TEAMS.filter((team) =>
    s.stars.includes(team.stars) &&
    ((team.kind === "club" && s.clubs) || (team.kind === "nation" && s.nations)));
}

/** A shuffled copy of a list (Fisher-Yates: every order equally likely). */
function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
  Pick `count` different teams from `list`, leaving out `exclude` (ids).
  Teams not played recently come first; recent ones are only used if there aren't enough.
*/
function pickTeams(list, count, exclude = []) {
  const allowed = list.filter((team) => !exclude.includes(team.id));
  const fresh = allowed.filter((team) => !state.recent.includes(team.id));
  const stale = allowed.filter((team) => state.recent.includes(team.id));
  return [...shuffle(fresh), ...shuffle(stale)].slice(0, count);
}

/**
  A fair opponent for `team`: same stars if possible, otherwise the closest star level.
*/
function matchFor(team, list, exclude) {
  const others = list.filter((t) => !exclude.includes(t.id));
  if (others.length === 0) return null;
  const closest = Math.min(...others.map((t) => Math.abs(t.stars - team.stars)));
  return pickTeams(others.filter((t) => Math.abs(t.stars - team.stars) === closest), 1)[0];
}

/** A new result for the current mode. */
function makeDraw(list) {
  if (state.settings.mode === "together") {
    return { mode: "together", teams: pickTeams(list, TOGETHER_CHOICES), picked: null };
  }
  const first = pickTeams(list, 1)[0];
  const second = matchFor(first, list, [first.id]);
  return { mode: "versus", teams: [first, second], rerolls: [VERSUS_REROLLS, VERSUS_REROLLS], locked: false };
}

/** Teams needed for a spin in each mode. */
function needed() {
  return state.settings.mode === "together" ? TOGETHER_CHOICES : 2;
}

function remember(teams) {
  const ids = teams.map((team) => team.id);
  state.recent = [...ids, ...state.recent.filter((id) => !ids.includes(id))].slice(0, RECENT_MAX);
  save();
}

// ---------- Actions (what each tap does) ----------

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Spin: flick through random teams like a slot machine, slowing down, then land. */
async function spin() {
  if (state.spinning) return;
  const list = hat();
  if (list.length < needed()) {
    toast(`Only ${list.length} team${list.length === 1 ? "" : "s"} in the hat. Turn on more stars.`);
    return;
  }
  const result = makeDraw(list);
  state.spinning = true;
  render();

  const steps = 16;
  for (let i = 0; i < steps; i++) {
    // A fake result with random teams from the hat, just for the animation.
    state.draw = { ...result, teams: result.teams.map(() => list[Math.floor(Math.random() * list.length)]) };
    renderResult();
    await sleep(30 + i * i * 0.6); // each flick a little slower than the last (about 1.2 s in all)
  }

  state.draw = result;
  state.spinning = false;
  buzz(30);
  render();
}

/** Together: tap a team to choose it. */
function pick(index) {
  const draw = state.draw;
  if (!draw || draw.mode !== "together" || state.spinning) return;
  // Changed your mind? Take the first choice back out of "played recently".
  if (draw.picked !== null) {
    const before = draw.teams[draw.picked].id;
    state.recent = state.recent.filter((id) => id !== before);
  }
  draw.picked = index;
  remember([draw.teams[index]]);
  buzz(20);
  render();
}

/** Versus: a player swaps their team for another one with the same stars. */
function reroll(index) {
  const draw = state.draw;
  if (!draw || draw.locked || draw.rerolls[index] < 1) return;
  const current = draw.teams[index];
  const exclude = draw.teams.map((team) => team.id);
  const sameStars = hat().filter((team) => team.stars === current.stars);
  const replacement = pickTeams(sameStars, 1, exclude)[0];
  if (!replacement) {
    toast(`No other ${current.stars}★ teams in the hat.`);
    return;
  }
  draw.teams[index] = replacement;
  draw.rerolls[index] -= 1;
  buzz(20);
  render();
}

/** Versus: both players are happy, start the game. */
function lockIn() {
  const draw = state.draw;
  if (!draw || draw.locked) return;
  draw.locked = true;
  remember(draw.teams);
  buzz([30, 40, 30]);
  render();
}

function setMode(mode) {
  if (state.spinning || state.settings.mode === mode) return;
  state.settings.mode = mode;
  state.draw = null;
  save();
  render();
}

function toggleStars(level) {
  if (state.spinning) return;
  const stars = state.settings.stars;
  state.settings.stars = stars.includes(level) ? stars.filter((s) => s !== level) : [...stars, level];
  save();
  render();
}

function toggleKind(kind) {
  if (state.spinning) return;
  state.settings[kind] = !state.settings[kind];
  save();
  render();
}

function clearRecent() {
  state.recent = [];
  save();
  render();
}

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

// ---------- Drawing the screen ----------

/** Make text safe to put inside HTML (team names come from our own list, but just in case). */
function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

/** Black or white text, whichever reads better on a background colour. */
function inkFor(hex) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255];
  return (0.299 * r + 0.587 * g + 0.114 * b) > 165 ? "#111" : "#fff";
}

let badgeCount = 0;
/**
  A shield badge in the team's colours with its 3 letters. Drawn in SVG, so it's sharp at
  any size and needs no image files (works offline, no logo licensing).
*/
function badge(team) {
  const [main, second] = team.colors;
  const clip = `shield-${badgeCount++}`;
  const patterns = {
    solid: "",
    stripes: [8, 20, 32].map((x) => `<rect x="${x - 3}" y="0" width="6" height="48" fill="${second}"/>`).join(""),
    hoops: `<rect x="0" y="17" width="40" height="11" fill="${second}"/>`,
    half: `<rect x="20" y="0" width="20" height="48" fill="${second}"/>`,
    sash: `<polygon points="0,10 10,0 40,34 40,46" fill="${second}"/>`,
  };
  return `
    <svg class="badge" viewBox="0 0 40 48" aria-hidden="true">
      <defs><clipPath id="${clip}"><path d="M20 1 L38 6 V22 C38 35 30 43 20 47 C10 43 2 35 2 22 V6 Z"/></clipPath></defs>
      <g clip-path="url(#${clip})">
        <rect width="40" height="48" fill="${main}"/>
        ${patterns[team.pattern] || ""}
      </g>
      <path d="M20 1 L38 6 V22 C38 35 30 43 20 47 C10 43 2 35 2 22 V6 Z" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.2"/>
      <text x="20" y="27.5" text-anchor="middle" font-size="10.5" font-weight="800"
            fill="${inkFor(main)}" stroke="${main}" stroke-width="2.4" paint-order="stroke">${esc(team.short)}</text>
    </svg>`;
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

function teamCard(team, extraClass = "", attrs = "") {
  return `
    <button class="team-card ${extraClass}" ${attrs}>
      ${badge(team)}
      <span class="team-info">
        <span class="team-name">${esc(team.name)}</span>
        <span class="team-league">${esc(team.league)}</span>
      </span>
      ${stars(team.stars)}
    </button>`;
}

function resultHtml() {
  const draw = state.draw;
  const mode = state.settings.mode;

  if (!draw) {
    return `
      <div class="empty">
        <div class="empty-icon">⚽</div>
        <p>${mode === "together"
          ? "Spin to draw 3 teams.<br>Tap the one you want."
          : "Spin to get a team each,<br>with the same stars. One reroll each."}</p>
      </div>`;
  }

  if (draw.mode === "together") {
    const hint = state.spinning ? "Drawing…" : draw.picked === null ? "Tap a team to choose it" : "Game on!";
    return `
      <p class="hint">${hint}</p>
      <div class="cards">
        ${draw.teams.map((team, i) => {
          const cls = draw.picked === null ? "" : draw.picked === i ? "chosen" : "faded";
          return teamCard(team, cls, `data-action="pick" data-index="${i}" ${state.spinning ? "disabled" : ""}`);
        }).join("")}
      </div>`;
  }

  // Versus
  const players = draw.teams.map((team, i) => `
    <div class="player">
      <div class="player-head">
        <span class="player-label p${i + 1}">Player ${i + 1}</span>
        ${!state.spinning && !draw.locked ? `
          <button class="reroll" data-action="reroll" data-index="${i}" ${draw.rerolls[i] < 1 ? "disabled" : ""}>
            ↻ Reroll${draw.rerolls[i] < 1 ? " used" : ""}
          </button>` : ""}
      </div>
      ${teamCard(team, draw.locked ? "chosen" : "", "tabindex='-1'")}
    </div>`);
  return `
    <div class="versus">
      ${players[0]}
      <div class="vs">VS</div>
      ${players[1]}
    </div>
    ${state.spinning ? "" : draw.locked
      ? `<p class="hint">Game on! ${esc(draw.teams[0].short)} vs ${esc(draw.teams[1].short)}</p>`
      : `<button class="lock" data-action="lock">Lock it in</button>`}`;
}

/** Redraw only the result area (used during the spin animation, so it's cheap). */
function renderResult() {
  document.getElementById("result").innerHTML = resultHtml();
}

/** Redraw the whole screen. */
function render() {
  const s = state.settings;
  const count = hat().length;
  const recentTeams = state.recent.map((id) => byId[id]).filter(Boolean);

  document.getElementById("app").innerHTML = `
    <header class="top">
      <h1>Kickoff</h1>
      <span class="count">${count} team${count === 1 ? "" : "s"} in the hat</span>
    </header>

    <div class="segmented" role="tablist">
      <button role="tab" aria-selected="${s.mode === "together"}" data-action="mode" data-mode="together">Together</button>
      <button role="tab" aria-selected="${s.mode === "versus"}" data-action="mode" data-mode="versus">Versus</button>
    </div>

    <div class="filters">
      ${STAR_LEVELS.map((level) => `
        <button class="chip" aria-pressed="${s.stars.includes(level)}" data-action="stars" data-level="${level}">${level}★</button>`).join("")}
    </div>
    <div class="filters">
      <button class="chip" aria-pressed="${s.clubs}" data-action="kind" data-kind="clubs">Clubs</button>
      <button class="chip" aria-pressed="${s.nations}" data-action="kind" data-kind="nations">Nations</button>
    </div>

    <section id="result" class="result" aria-live="polite">${resultHtml()}</section>

    ${recentTeams.length ? `
      <section class="recent">
        <div class="recent-head">
          <span>Played recently: left out of the next spins</span>
          <button class="link" data-action="clear-recent">Clear</button>
        </div>
        <div class="recent-badges">${recentTeams.map((team) => `<span title="${esc(team.name)}">${badge(team)}</span>`).join("")}</div>
      </section>` : ""}

    <div class="dock">
      <button class="spin" data-action="spin" ${state.spinning ? "disabled" : ""}>
        ${state.spinning ? "Spinning…" : state.draw ? "Spin again" : "Spin"}
      </button>
    </div>`;
}

// ---------- Start-up ----------

// One listener for every tap: each button says what it does in data-action.
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button || button.disabled) return;
  const data = button.dataset;
  switch (data.action) {
    case "spin": spin(); break;
    case "pick": pick(Number(data.index)); break;
    case "reroll": reroll(Number(data.index)); break;
    case "lock": lockIn(); break;
    case "mode": setMode(data.mode); break;
    case "stars": toggleStars(Number(data.level)); break;
    case "kind": toggleKind(data.kind); break;
    case "clear-recent": clearRecent(); break;
  }
});

render();

// Offline support (see sw.js). Only works on https or localhost.
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
