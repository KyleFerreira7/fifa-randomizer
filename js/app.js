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

  DEMO MODE (index.html?demo, used by demo.html's phone frame): saves to sessionStorage
  under its own name, so it never touches real picks and each visitor starts fresh. It
  begins with a few "played recently" teams and spins once by itself on opening.
*/

// ---------- Settings and saved data ----------

const DEMO = new URLSearchParams(location.search).has("demo");
const STORE_KEY = DEMO ? "kickoff-demo" : "kickoff-v1";
const store = DEMO ? sessionStorage : localStorage;
const DEMO_RECENT = ["liverpool", "inter", "atletico", "benfica", "psv"];
if (DEMO) document.documentElement.classList.add("demo"); // hides the desktop scrollbar (style.css)
const RECENT_MAX = 12;               // how many recent teams to keep out of the hat
const STAR_LEVELS = [4, 4.5, 5];      // star buttons (3.5★ removed 2026-12-19 to save space)
const TOGETHER_CHOICES = 3;          // how many teams "Together" draws
const VERSUS_REROLLS = 1;            // rerolls per player in "Versus"

const DEFAULTS = { mode: "together", stars: [4, 4.5, 5], clubs: true, nations: true };

function loadSaved() {
  try {
    return JSON.parse(store.getItem(STORE_KEY)) || (DEMO ? { recent: DEMO_RECENT } : {});
  } catch (error) {
    return {}; // broken or missing: start fresh
  }
}

const saved = loadSaved();
const state = {
  settings: { ...DEFAULTS, ...saved.settings },
  recent: saved.recent || [],   // ids of teams played lately, newest first
  draw: null,                   // what's on screen after a spin (see makeDraw)
  landing: [],                  // which cards play their entrance animation on the next draw
  spinning: false,
};

function save() {
  store.setItem(STORE_KEY, JSON.stringify({ settings: state.settings, recent: state.recent }));
}

// Older saves may still have 3.5★ switched on: keep only levels that have a button.
state.settings.stars = state.settings.stars.filter((level) => STAR_LEVELS.includes(level));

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
  state.landing = result.teams.map((_, i) => i); // every card lands
  render();
  state.landing = [];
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
  confetti([draw.teams[index]]);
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
  state.landing = [index]; // only the new card lands
  render();
  state.landing = [];
}

/** Versus: both players are happy, start the game. */
function lockIn() {
  const draw = state.draw;
  if (!draw || draw.locked) return;
  draw.locked = true;
  remember(draw.teams);
  buzz([30, 40, 30]);
  render();
  confetti(draw.teams);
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

/** How bright a colour is, 0 (black) to 255 (white). */
function brightness(hex) {
  const n = parseInt(hex.slice(1), 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
}

/**
  The colour that tints a team's card. White kits (Real Madrid, Spurs) would wash the
  card out, so very light colours fall back to the team's second colour.
*/
function tint(team) {
  const [main, second] = team.colors;
  if (brightness(main) < 200) return main;
  if (brightness(second) < 200) return second;
  return "#3a3a3c";
}

/** The team's crest picture (hidden if a file is ever missing, so the card still works). */
function crest(team, cls = "crest") {
  return `<img class="${cls}${team.light ? " glow" : ""}" src="img/crests/${team.id}.png" alt="" draggable="false" onerror="this.style.visibility='hidden'">`;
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

/**
  One team card: league, name and stars on the left, the crest big on the right, the card
  tinted in the team's colour. 5★ teams get a gold strip along the top.
  `i` staggers the entrance animation so cards land one after another.
*/
function teamTile(team, { cls = "", attrs = "", i = 0 } = {}) {
  return `
    <button class="tile ${cls}" data-tier="${team.stars}" style="--tint:${tint(team)}; --i:${i}" ${attrs}>
      <span class="tile-text">
        <span class="tile-league">${esc(team.league)}</span>
        <span class="tile-name">${esc(team.name)}</span>
        ${stars(team.stars)}
      </span>
      ${crest(team)}
    </button>`;
}

function resultHtml() {
  const draw = state.draw;
  const mode = state.settings.mode;
  // Cards slide in when they first land (or after a reroll), not on every tap or flick.
  const land = (i) => (state.landing.includes(i) ? "land" : "");

  if (!draw) {
    return `
      <div class="empty">
        <p class="empty-title">${mode === "together" ? "Who are we playing as?" : "Who's playing who?"}</p>
        <p class="empty-text">${mode === "together"
          ? "Spin to draw 3 teams, then tap the one you want."
          : "Spin to get a team each, with the same stars. One reroll each."}</p>
      </div>`;
  }

  if (draw.mode === "together") {
    const hint = state.spinning ? "Drawing…" : draw.picked === null ? "Tap a team to pick it" : "Game on";
    return `
      <p class="hint ${draw.picked !== null && !state.spinning ? "hint-go" : ""}">${hint}</p>
      <div class="cards">
        ${draw.teams.map((team, i) => {
          const picked = draw.picked === null ? "" : draw.picked === i ? "chosen" : "faded";
          return teamTile(team, {
            cls: `${land(i)} ${picked}`, i,
            attrs: `data-action="pick" data-index="${i}" ${state.spinning ? "disabled" : ""}`,
          });
        }).join("")}
      </div>`;
  }

  // Versus
  const players = draw.teams.map((team, i) => `
    <div class="player">
      <div class="player-head">
        <span class="player-tag p${i + 1}">Player ${i + 1}</span>
        ${!state.spinning && !draw.locked ? `
          <button class="pill pill-small" data-action="reroll" data-index="${i}" ${draw.rerolls[i] < 1 ? "disabled" : ""}>
            ${draw.rerolls[i] < 1 ? "Reroll used" : "↻ Reroll"}
          </button>` : ""}
      </div>
      ${teamTile(team, { cls: `${land(i)} ${draw.locked ? "chosen" : ""} static`, i, attrs: "tabindex='-1'" })}
    </div>`);
  return `
    <div class="versus">
      ${players[0]}
      <div class="vs">vs</div>
      ${players[1]}
    </div>
    ${state.spinning ? "" : draw.locked
      ? `<p class="hint hint-go">Game on · ${esc(draw.teams[0].short)} vs ${esc(draw.teams[1].short)}</p>`
      : `<button class="pill pill-outline lock" data-action="lock">Lock it in</button>`}`;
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
      <span class="divider" aria-hidden="true"></span>
      <button class="chip chip-kind" aria-pressed="${s.clubs}" data-action="kind" data-kind="clubs">Clubs</button>
      <button class="chip chip-kind" aria-pressed="${s.nations}" data-action="kind" data-kind="nations">Nations</button>
    </div>

    <section id="result" class="result" aria-live="polite">${resultHtml()}</section>

    ${recentTeams.length ? `
      <section class="recent">
        <div class="recent-head">
          <span>Played recently · sitting out the next spins</span>
          <button class="link" data-action="clear-recent">Clear</button>
        </div>
        <div class="recent-crests">${recentTeams.map((team) => `<span title="${esc(team.name)}">${crest(team, "mini-crest")}</span>`).join("")}</div>
      </section>` : ""}

    <div class="dock">
      <button class="pill pill-primary spin" data-action="spin" ${state.spinning ? "disabled" : ""}>
        ${state.spinning ? "Spinning…" : state.draw ? "Spin again" : "Spin"}
      </button>
    </div>`;
}

/**
  A burst of confetti in the teams' colours, for "Game on". Each piece is a small square
  that CSS throws outwards and lets fall (see .confetti in style.css).
*/
function confetti(teams) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const colours = teams.flatMap((team) => team.colors);
  const layer = document.createElement("div");
  layer.className = "confetti";
  for (let i = 0; i < 60; i++) {
    const bit = document.createElement("i");
    const angle = Math.random() * Math.PI * 2;
    const distance = 120 + Math.random() * 180;
    bit.style.setProperty("--x", `${Math.cos(angle) * distance}px`);
    bit.style.setProperty("--y", `${Math.sin(angle) * distance - 120}px`);
    bit.style.setProperty("--r", `${Math.random() * 720 - 360}deg`);
    bit.style.background = colours[i % colours.length];
    bit.style.animationDelay = `${Math.random() * 80}ms`;
    layer.appendChild(bit);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), 1600);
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

// Demo: spin once by itself, so the phone frame shows crests straight away.
if (DEMO) setTimeout(spin, 700);

// Load every crest in the background, so the spin never flicks past a blank card.
TEAMS.forEach((team) => { new Image().src = `img/crests/${team.id}.png`; });

// Offline support (see sw.js). Only works on https or localhost.
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
