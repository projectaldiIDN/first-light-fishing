// First Light Fishing: one angler, one lake, one day at a time.
// Charge a cast, watch the bobber, strike on the dive, then work the
// tension needle until the fish tires. Sell the log, buy better tackle,
// and see what tomorrow's first light brings.

import { makeRng, rollFish, SHOP } from "./fish.js";
import { drawScene, W, H, WATER_Y, DOCK_X } from "./render.js";
import { sfx, startWater, setMuted } from "./audio.js";

const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");
const overlay = document.getElementById("overlay");
const toast = document.getElementById("toast");
const actionBtn = document.getElementById("action");
const objective = document.getElementById("objective");

const params = new URLSearchParams(location.search);
const shot = params.get("shot");
const seed = Number(params.get("seed") || 1);
const rng = makeRng(seed * 2654435761);

const DAY_SECONDS = 240; // 06:00 to 18:00 in four real minutes
const state = {
  phase: "idle", // idle | charge | cast | wait | bite | fight | caught | dayover
  day: 1,
  sun: 0.08,
  coins: 0,
  caughtToday: 0,
  log: [],
  best: null,
  upgrades: { rod: 0, bait: 0, net: 0 },
  power: 0,
  castT: 0,
  castX: 560,
  castY: 430,
  waitUntil: 0,
  biteUntil: 0,
  nibbling: false,
  hooked: null,
  tension: 0.3,
  safeLo: 0.32,
  safeHi: 0.72,
  fishTired: 0,
  fishPos: { x: 560, y: 430 },
  fishRun: 0,
  lastCatch: null,
  ripples: [],
  shadows: [],
  holding: false,
  muted: false,
  toastUntil: 0,
};

for (let i = 0; i < 7; i++) {
  state.shadows.push({
    x: 320 + rng() * 580,
    y: WATER_Y + 40 + rng() * 190,
    dir: rng() > 0.5 ? 1 : -1,
    size: 0.7 + rng() * 0.9,
    speed: 9 + rng() * 16,
    phase: rng() * Math.PI * 2,
  });
}

function say(text, ms = 2600) {
  toast.textContent = text;
  toast.hidden = false;
  state.toastUntil = performance.now() + ms;
}

function setObjective(text) { objective.textContent = text; }

function refreshHud() {
  document.getElementById("hud-day").textContent = state.day;
  const minutes = 360 + state.sun * 720;
  const hh = String(Math.floor(minutes / 60)).padStart(2, "0");
  const mm = String(Math.floor(minutes % 60)).padStart(2, "0");
  document.getElementById("hud-sun").textContent = `${hh}:${mm}`;
  document.getElementById("hud-coins").textContent = state.coins;
  document.getElementById("hud-caught").textContent = state.caughtToday;
  document.getElementById("hud-best").textContent = state.best
    ? `${state.best.species.name} ${state.best.kg.toFixed(1)}kg` : "—";
  const logEl = document.getElementById("log");
  logEl.innerHTML = state.log.slice(-8).reverse().map((f) =>
    `<li><span class="${f.species.rarity === "rare" || f.species.rarity === "legendary" ? "rare" : ""}">${f.species.name} · ${f.kg.toFixed(2)}kg</span><span>${f.price}c</span></li>`
  ).join("");
  document.getElementById("log-empty").style.display = state.log.length ? "none" : "";
  const shopEl = document.getElementById("shop");
  shopEl.innerHTML = "";
  for (const item of SHOP) {
    const level = state.upgrades[item.id];
    const row = document.createElement("div");
    row.className = "shop-item";
    const price = level < item.prices.length ? item.prices[level] : null;
    row.innerHTML = `<div>${item.name} ${"●".repeat(level)}${"○".repeat(item.prices.length - level)}<small>${item.blurb}</small></div>`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = price === null ? "Max" : `${price}c`;
    btn.disabled = price === null || state.coins < price;
    btn.addEventListener("click", () => {
      if (state.coins < price) return;
      state.coins -= price;
      state.upgrades[item.id]++;
      sfx.coin();
      say(`${item.name} upgraded`);
      refreshHud();
    });
    row.appendChild(btn);
    shopEl.appendChild(row);
  }
}

function showOverlay(html) {
  overlay.innerHTML = html ? `<div class="card">${html}</div>` : "";
  overlay.classList.toggle("show", Boolean(html));
}

function startDay() {
  state.phase = "idle";
  state.sun = 0.04;
  state.caughtToday = 0;
  state.log = [];
  state.hooked = null;
  showOverlay("");
  setObjective("Cast into the bright water where fish shadows gather.");
  actionBtn.textContent = "Hold to cast";
  refreshHud();
}

function endDay() {
  state.phase = "dayover";
  sfx.dusk();
  const total = state.log.reduce((sum, f) => sum + f.price, 0);
  const best = state.log.slice().sort((a, b) => b.price - a.price)[0];
  showOverlay(`
    <h1>Dusk on day ${state.day}</h1>
    <p class="big">${state.caughtToday} fish landed · the log is worth ${total} coins</p>
    ${best ? `<p>Best of the day: ${best.species.name}, ${best.kg.toFixed(2)} kg.</p>` : "<p>The lake kept its secrets today.</p>"}
    <p>Coins in pocket: ${state.coins}. Spend them in the tackle shop,<br>then press Space for tomorrow's first light.</p>`);
  actionBtn.textContent = "Next day";
  setObjective("Day over. Upgrade your tackle, then start tomorrow.");
  refreshHud();
}

function beginCharge() {
  if (state.phase !== "idle") return;
  state.phase = "charge";
  state.power = 0;
  setObjective("Release to throw — farther casts reach deeper, richer water.");
}

function releaseCast() {
  if (state.phase !== "charge") return;
  const reach = 300 + state.power * (520 + state.upgrades.rod * 60);
  state.castX = Math.min(W - 40, DOCK_X + 140 + reach);
  state.castY = WATER_Y + 34 + state.power * 185 + rng() * 22;
  state.castT = 0;
  state.phase = "cast";
  sfx.cast();
  setObjective("Watch the bobber…");
  actionBtn.textContent = "Strike!";
}

function splashDown(now) {
  state.phase = "wait";
  state.nibbling = false;
  const depth = (state.castY - WATER_Y) / (H - WATER_Y);
  const nearShadow = state.shadows.some((s) => Math.hypot(s.x - state.castX, s.y - state.castY) < 120);
  const patience = (nearShadow ? 1.6 : 3.4) + rng() * 3.2 - state.upgrades.bait * 0.4;
  state.waitUntil = now + Math.max(0.9, patience) * 1000;
  state.ripples.push({ x: state.castX, y: state.castY, at: now });
  sfx.splash();
  setObjective(nearShadow ? "Shadows are circling your bait…" : "Quiet water. A fish may still wander by.");
}

function strike(now) {
  if (state.phase === "bite") {
    const depth = (state.castY - WATER_Y) / (H - WATER_Y);
    state.hooked = rollFish(rng, depth, state.upgrades.bait);
    state.phase = "fight";
    state.tension = 0.42;
    state.fishTired = 0;
    state.fishPos = { x: state.castX, y: state.castY };
    state.fishRun = 0;
    const fight = state.hooked.species.fight;
    state.safeLo = 0.3;
    state.safeHi = Math.max(0.52, 0.78 - fight * 0.16 - state.upgrades.rod * -0.03);
    sfx.bite();
    say(`Hooked: ${state.hooked.species.name}!`);
    setObjective("Hold to reel, release to ease off. Green needle, tired fish.");
    actionBtn.textContent = "Hold to reel";
  } else if (state.phase === "wait") {
    state.phase = "idle";
    sfx.escape();
    say("Too soon — the fish spooked.");
    setObjective("Cast again, and wait for the bobber to dive.");
    actionBtn.textContent = "Hold to cast";
  }
}

function landFish() {
  const fish = state.hooked;
  state.lastCatch = fish;
  state.hooked = null;
  state.phase = "caught";
  state.caughtToday++;
  state.log.push(fish);
  state.coins += fish.price;
  if (!state.best || fish.kg > state.best.kg) state.best = fish;
  sfx.catch(fish.species.rarity === "rare" || fish.species.rarity === "legendary");
  say(`${fish.species.name} landed! +${fish.price} coins`);
  setObjective("Into the log it goes. Press Space to cast again.");
  actionBtn.textContent = "Cast again";
  refreshHud();
}

function loseFish(reason) {
  state.hooked = null;
  state.phase = "idle";
  if (reason === "snap") { sfx.snap(); say("The line snapped!"); }
  else { sfx.escape(); say("It shook the hook and slipped away."); }
  setObjective("Cast again — ease off when the needle runs hot.");
  actionBtn.textContent = "Hold to cast";
}

function press(now) {
  startWater();
  if (state.phase === "idle") beginCharge();
  else if (state.phase === "wait" || state.phase === "bite") strike(now);
  else if (state.phase === "caught") { state.phase = "idle"; beginCharge(); }
  else if (state.phase === "dayover") { state.day++; startDay(); }
}

function release() {
  if (state.phase === "charge") releaseCast();
}

let last = performance.now();
let reelTick = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (state.phase !== "dayover" && !shot) {
    state.sun += dt / DAY_SECONDS;
    if (state.sun >= 1) { state.sun = 1; endDay(); }
  }

  for (const shadow of state.shadows) {
    shadow.x += shadow.dir * shadow.speed * dt;
    if (shadow.x > W - 30) shadow.dir = -1;
    if (shadow.x < 300) shadow.dir = 1;
  }
  state.ripples = state.ripples.filter((r) => now - r.at < 1500);
  if (toast.hidden === false && now > state.toastUntil) toast.hidden = true;

  if (shot) {
    // Screenshot states hold still so the render is deterministic.
  } else if (state.phase === "charge") {
    state.power = Math.min(1, state.power + dt * 0.85);
  } else if (state.phase === "cast") {
    state.castT += dt * 1.5;
    if (state.castT >= 1) splashDown(now);
  } else if (state.phase === "wait") {
    const left = state.waitUntil - now;
    state.nibbling = left < 900;
    if (state.nibbling && Math.random() < dt * 2.2) {
      sfx.nibble();
      state.ripples.push({ x: state.castX, y: state.castY, at: now });
    }
    if (left <= 0) {
      state.phase = "bite";
      state.biteUntil = now + 950;
      sfx.bite();
      state.ripples.push({ x: state.castX, y: state.castY, at: now });
      setObjective("Now! Strike!");
    }
  } else if (state.phase === "bite") {
    if (now > state.biteUntil) {
      state.phase = "idle";
      sfx.escape();
      say("It took the bait and left.");
      setObjective("Cast again, and strike the moment it dives.");
      actionBtn.textContent = "Hold to cast";
    }
  } else if (state.phase === "fight" && state.hooked) {
    const fight = state.hooked.species.fight;
    // The fish surges in runs; holding reels it closer but heats the line.
    state.fishRun -= dt;
    if (state.fishRun <= 0) state.fishRun = 0.7 + rng() * 1.1;
    const surge = state.fishRun < 0.42 ? fight * 0.5 : fight * 0.12;
    if (state.holding) {
      state.tension += dt * (0.34 + surge);
      reelTick -= dt;
      if (reelTick <= 0) { sfx.reel(); reelTick = 0.09; }
    } else {
      state.tension -= dt * (0.42 - surge * 0.4);
    }
    state.tension = Math.max(0, state.tension);
    const inGreen = state.tension >= state.safeLo && state.tension <= state.safeHi;
    if (inGreen) {
      state.fishTired += dt * (0.16 + state.upgrades.net * 0.035) / fight;
      state.fishPos.x += (DOCK_X + 190 - state.fishPos.x) * dt * 0.35;
    } else if (state.tension < state.safeLo) {
      state.fishTired = Math.max(0, state.fishTired - dt * 0.05);
      state.fishPos.x = Math.min(W - 50, state.fishPos.x + dt * 26);
    }
    state.fishPos.y = state.castY + Math.sin(now / 160) * 7;
    if (Math.random() < dt * 5) state.ripples.push({ x: state.fishPos.x, y: state.fishPos.y, at: now });
    if (state.tension >= 1) loseFish("snap");
    else if (state.fishTired >= 1) landFish();
  }

  drawScene(ctx, state, now);
  if (!shot) refreshHudLight();
  requestAnimationFrame(frame);
}

let hudTick = 0;
function refreshHudLight() {
  if (++hudTick % 20 === 0) refreshHud();
}

// Input: Space and the big button are the same hand on the same rod.
window.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  if (event.code === "Space") {
    event.preventDefault();
    state.holding = true;
    press(performance.now());
  } else if (event.code === "KeyM") {
    state.muted = !state.muted;
    setMuted(state.muted);
    say(state.muted ? "Muted" : "Sound on", 1200);
  } else if (event.code === "KeyR") {
    startDay();
    say("A fresh morning.");
  }
});
window.addEventListener("keyup", (event) => {
  if (event.code === "Space") {
    state.holding = false;
    release();
  }
});
actionBtn.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  state.holding = true;
  press(performance.now());
});
window.addEventListener("pointerup", () => {
  if (state.holding) { state.holding = false; release(); }
});
canvas.addEventListener("pointerdown", () => {
  state.holding = true;
  press(performance.now());
});

// Deterministic screenshot states: ?shot=start|play|end&seed=1
function applyShot() {
  if (shot === "start") {
    state.sun = 0.1;
    showOverlay(`
      <h1>First Light Fishing</h1>
      <p class="big">One lake, one rod, one long bright day.</p>
      <p>Charge a cast into the deep water, strike when the bobber dives,<br>
      and work the tension needle until the fish tires.<br>
      Sell the catch, buy better tackle, chase the Old Grandfather.</p>
      <p>Hold <b>Space</b> to cast.</p>`);
    setObjective("Hold Space to charge your first cast.");
  } else if (shot === "play") {
    state.sun = 0.34;
    state.coins = 64;
    state.caughtToday = 3;
    state.log = [
      { species: { name: "Reed Perch", rarity: "common" }, kg: 0.82, price: 7 },
      { species: { name: "Amber Carp", rarity: "common" }, kg: 1.94, price: 13 },
      { species: { name: "Mist Trout", rarity: "uncommon" }, kg: 1.37, price: 17 },
    ];
    state.best = state.log[1];
    state.upgrades = { rod: 1, bait: 0, net: 0 };
    state.phase = "fight";
    state.castX = 690; state.castY = 462;
    state.fishPos = { x: 655, y: 458 };
    state.hooked = {
      species: { name: "Lantern Pike", rarity: "uncommon", fight: 0.85, body: "#7a9e7e", fin: "#4c6b52" },
      kg: 3.41, price: 36,
    };
    state.tension = 0.58;
    state.safeLo = 0.3; state.safeHi = 0.68;
    state.fishTired = 0.46;
    state.ripples = [
      { x: 655, y: 462, at: performance.now() - 200 },
      { x: 640, y: 470, at: performance.now() - 600 },
    ];
    setObjective("Hold to reel, release to ease off. Green needle, tired fish.");
    actionBtn.textContent = "Hold to reel";
    refreshHud();
  } else if (shot === "end") {
    state.day = 1;
    state.sun = 0.97;
    state.coins = 148;
    state.caughtToday = 6;
    state.log = [
      { species: { name: "Pale Minnow", rarity: "common" }, kg: 0.31, price: 3 },
      { species: { name: "Reed Perch", rarity: "common" }, kg: 0.94, price: 8 },
      { species: { name: "Amber Carp", rarity: "common" }, kg: 2.21, price: 15 },
      { species: { name: "Mist Trout", rarity: "uncommon" }, kg: 1.58, price: 19 },
      { species: { name: "Lantern Pike", rarity: "uncommon" }, kg: 3.41, price: 36 },
      { species: { name: "Dawn Koi", rarity: "rare" }, kg: 2.87, price: 67 },
    ];
    state.best = state.log[5];
    state.upgrades = { rod: 1, bait: 1, net: 0 };
    state.phase = "dayover";
    showOverlay(`
      <h1>Dusk on day 1</h1>
      <p class="big">6 fish landed · the log is worth 148 coins</p>
      <p>Best of the day: Dawn Koi, 2.87 kg.</p>
      <p>Coins in pocket: 148. Spend them in the tackle shop,<br>then press Space for tomorrow's first light.</p>`);
    setObjective("Day over. Upgrade your tackle, then start tomorrow.");
    actionBtn.textContent = "Next day";
    refreshHud();
  }
}

applyShot();
refreshHud();
requestAnimationFrame(frame);
