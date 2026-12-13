// Lantern Tide — game logic: cast, wait for the bite, read the tension, land it.
// Spots and times of day change what bites; gear changes how the fight feels;
// the log and shop show what the day was worth.

import { TIMES, SPOTS, SPECIES, GEAR, pickSpecies, rollWeight, coinValue } from "./fish.js";
import { drawScene, W, H, WATER_Y, ROD_TIP } from "./render.js";
import { sfx, setMuted, isMuted } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const hintEl = document.getElementById("hint");
const panelEl = document.getElementById("panel");
const params = new URLSearchParams(location.search);

// seeded RNG so staged screenshot scenes are reproducible
let seed = parseInt(params.get("seed") || "7", 10) >>> 0;
function rng() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}

const state = {
  phase: "idle", t: 0, timeIdx: 2, spotIdx: 0,
  coins: 0, catches: 0, totalEarned: 0,
  gear: { rod: 0, line: 0, bait: 0, lantern: 0 },
  unlocked: [true, false, false],
  log: {}, power: 0, powerDir: 1,
  bobber: null, castAnim: null, biteTimer: 0, nibbleTimer: 0, hookWindow: 0,
  hooked: null, tension: 0, reeling: false, snapTimer: 0, surgeTimer: 0,
  catchCard: null, cardTimer: 0, banner: "", bannerTimer: 0,
  ripples: [], particles: [], shadows: [], rodTip: ROD_TIP, sunPos: null,
};

function banner(text, seconds = 2.4) {
  state.banner = text;
  state.bannerTimer = seconds;
}

function setHint(html) { hintEl.innerHTML = html; }

function refreshHud() {
  document.getElementById("coins").textContent = `🪙 ${state.coins}`;
  document.getElementById("catches").textContent = `🐟 ${state.catches} caught`;
  document.getElementById("clock").textContent = TIMES[state.timeIdx].label;
  document.getElementById("spot").textContent = `📍 ${SPOTS[state.spotIdx].name}`;
}

function spawnShadows() {
  state.shadows = [];
  const n = 5 + state.spotIdx * 2;
  for (let i = 0; i < n; i++) {
    state.shadows.push({
      x: 520 + rng() * 680, y: WATER_Y + 46 + rng() * 210,
      size: 20 + rng() * 30, dir: rng() > 0.5 ? 1 : -1,
      speed: 14 + rng() * 26, phase: rng() * 6.28,
    });
  }
}

function splash(x, y, count = 16, power = 1) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x, y, vx: (rng() - 0.5) * 190 * power, vy: -(60 + rng() * 190) * power,
      r: 1.6 + rng() * 3, life: 0.9,
    });
  }
  state.ripples.push({ x, y: y + 4, r: 8 });
}

function startCharge() {
  if (state.phase !== "idle") return;
  state.phase = "charging";
  state.power = 0; state.powerDir = 1;
  setHint("Release to throw! Deeper water, bigger fish…");
}

function releaseCast() {
  if (state.phase !== "charging") return;
  const reach = 300 + state.power * (430 + state.gear.rod * 60);
  const targetX = Math.min(W - 70, ROD_TIP.x + reach);
  const targetY = WATER_Y + 26 + state.power * 150 * SPOTS[state.spotIdx].depth;
  state.castAnim = {
    t: 0, dur: 0.85,
    from: { ...state.rodTip }, to: { x: targetX, y: targetY },
  };
  state.bobber = { ...state.rodTip };
  state.phase = "casting";
  sfx.cast();
  setHint("The bobber settles… watch it. Nibbles are lies; the plunge is truth.");
}

function scheduleBite() {
  const baitBonus = state.gear.bait * 0.7;
  state.biteTimer = Math.max(1.6, 3.2 + rng() * 5.5 - baitBonus);
  state.nibbleTimer = 0.8 + rng() * 1.6;
}

function hookFish() {
  const species = pickSpecies(
    SPOTS[state.spotIdx].id, TIMES[state.timeIdx].id,
    state.gear.bait, state.gear.lantern, rng,
  );
  const kg = rollWeight(species, rng);
  state.hooked = {
    species, kg,
    stamina: species.fight.stamina, staminaMax: species.fight.stamina,
    staminaFrac: 1, distance: 26 + kg * 3.2, dartPhase: rng() * 6.28,
  };
  state.phase = "reeling";
  state.tension = 0.42;
  state.snapTimer = 0;
  state.surgeTimer = 1 + rng() * 1.6;
  sfx.bite(); sfx.splash();
  splash(state.bobber.x, state.bobber.y, 26, 1.3);
  banner(`🎣 ${species.name} on the line!`, 1.8);
  setHint("Hold <b>Space</b> / mouse to reel — keep the marker in the green, ease off in the red!");
}

function landFish() {
  const { species, kg } = state.hooked;
  const coins = coinValue(species, kg);
  state.coins += coins;
  state.totalEarned += coins;
  state.catches += 1;
  const prev = state.log[species.id] || { count: 0, best: 0 };
  const isRecord = kg > prev.best;
  state.log[species.id] = { count: prev.count + 1, best: Math.max(prev.best, kg) };
  state.catchCard = { species, kg, coins, isRecord };
  state.cardTimer = 3.2;
  state.phase = "caught";
  state.hooked = null;
  sfx.catch(); sfx.coin();
  splash(360, WATER_Y - 30, 22, 1.1);
  if (state.catches % 3 === 0) {
    state.timeIdx = (state.timeIdx + 1) % TIMES.length;
    banner(`${TIMES[state.timeIdx].label} settles over ${SPOTS[state.spotIdx].name}`, 2.6);
  }
  refreshHud();
  setHint("Beautiful. Press <b>L</b> for your log, <b>B</b> for the shop — or cast again.");
}

function loseFish(reason) {
  state.phase = "idle";
  state.hooked = null;
  state.bobber = null;
  banner(reason, 2.4);
  setHint("Hold <b>Space</b> or mouse to charge your cast — release to throw the line.");
}

function update(dt) {
  state.t += dt;
  if (state.bannerTimer > 0 && (state.bannerTimer -= dt) <= 0) state.banner = "";
  for (const r of state.ripples) r.r += dt * 46;
  state.ripples = state.ripples.filter((r) => r.r < 130);
  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt * 1.4;
  }
  state.particles = state.particles.filter((p) => p.life > 0 && p.y < H);
  for (const f of state.shadows) {
    f.x += f.dir * f.speed * dt;
    if (f.x > W - 40) f.dir = -1;
    if (f.x < 470) f.dir = 1;
  }

  if (state.phase === "charging") {
    state.power += state.powerDir * dt * 1.15;
    if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
  } else if (state.phase === "casting" && state.castAnim) {
    const a = state.castAnim;
    a.t += dt;
    const k = Math.min(1, a.t / a.dur);
    state.bobber.x = a.from.x + (a.to.x - a.from.x) * k;
    state.bobber.y = a.from.y + (a.to.y - a.from.y) * k - Math.sin(k * Math.PI) * 190;
    if (k >= 1) {
      state.phase = "waiting";
      sfx.plop();
      splash(state.bobber.x, state.bobber.y, 12, 0.8);
      scheduleBite();
    }
  } else if (state.phase === "waiting") {
    state.biteTimer -= dt;
    state.nibbleTimer -= dt;
    if (state.nibbleTimer <= 0 && state.biteTimer > 0.5) {
      state.nibbleTimer = 0.9 + rng() * 1.8;
      sfx.nibble();
      state.ripples.push({ x: state.bobber.x, y: state.bobber.y + 4, r: 5 });
    }
    if (state.biteTimer <= 0) {
      state.phase = "bite";
      state.hookWindow = 0.85;
      sfx.bite();
      splash(state.bobber.x, state.bobber.y, 18, 1);
      setHint("NOW! Press <b>Space</b> / click to set the hook!");
    }
  } else if (state.phase === "bite") {
    state.hookWindow -= dt;
    if (state.hookWindow <= 0) loseFish("💨 It spat the hook…");
  } else if (state.phase === "reeling" && state.hooked) {
    const f = state.hooked;
    const fight = f.species.fight;
    state.surgeTimer -= dt;
    let surge = 0;
    if (state.surgeTimer <= 0) {
      state.surgeTimer = 1.1 + rng() * 1.8;
      surge = fight.surge * (0.24 + rng() * 0.3);
      splash(state.bobber.x, state.bobber.y, 14, 1);
      sfx.splash();
    }
    const dart = Math.sin(state.t * (2 + fight.dart * 2.4) + f.dartPhase) * 0.05 * fight.dart;
    const lineForgive = 1 - state.gear.line * 0.14;
    if (state.reeling) {
      state.tension += (0.34 * lineForgive + surge + dart) * dt * 2.1;
      const inGreen = state.tension > 0.3 && state.tension < 0.8;
      f.distance -= (inGreen ? 7.5 : 3.2) * (1 + state.gear.rod * 0.16) * dt;
      f.stamina -= (inGreen ? 9 : 4) * dt;
      if (Math.random() < dt * 9) sfx.reel();
    } else {
      state.tension -= 0.55 * dt;
      f.distance += fight.surge * 1.5 * dt; // it takes line back
      f.stamina -= 1.2 * dt;
    }
    state.tension = Math.max(0, Math.min(1.15, state.tension + surge * dt));
    // the fish is dragged toward the dock as distance closes
    const homeX = 430;
    state.bobber.x += ((homeX + f.distance * 9) - state.bobber.x) * dt * 1.6;
    state.bobber.y += ((WATER_Y + 40 + f.distance * 1.1) - state.bobber.y) * dt * 1.6;
    f.staminaFrac = Math.max(0, f.stamina / f.staminaMax);
    if (state.tension >= 1) {
      state.snapTimer += dt;
      if (state.snapTimer > 0.4) { sfx.snap(); loseFish("💥 The line snapped!"); return; }
    } else state.snapTimer = Math.max(0, state.snapTimer - dt);
    if (f.distance <= 0 || f.stamina <= 0) landFish();
  } else if (state.phase === "caught") {
    state.cardTimer -= dt;
    if (state.cardTimer <= 0) {
      state.catchCard = null;
      state.phase = "idle";
      state.bobber = null;
    }
  }
}

// ---------- panels: log + shop (what the day was worth) ----------
function speciesRow(s) {
  const entry = state.log[s.id];
  const known = entry && entry.count > 0;
  return `<div class="row"><span><span class="fish-emoji">${known ? s.emoji : "❔"}</span>
    <span class="rarity-${s.rarity}">${known ? s.name : "Undiscovered"}</span>
    <div class="meta">${s.rarity} · loves ${s.time} · ${s.kg[0]}–${s.kg[1]} kg</div></span>
    <span>${known ? `×${entry.count} · best ${entry.best.toFixed(1)} kg` : "—"}</span></div>`;
}

function openLog() {
  const found = Object.keys(state.log).length;
  panelEl.innerHTML = `<button class="close" id="panel-close">✕</button>
    <h2>📖 Fisher's Log</h2>
    <p>${state.catches} fish landed · ${found}/${SPECIES.length} species discovered ·
    the day is worth <b>${state.totalEarned} 🪙</b> so far (${state.coins} in your purse).</p>
    ${SPOTS.map((spot) => `<h3>${spot.name}</h3>` +
      SPECIES.filter((s) => s.spot === spot.id).map(speciesRow).join("")).join("")}`;
  panelEl.hidden = false;
  document.getElementById("panel-close").onclick = () => { panelEl.hidden = true; };
}

function openShop() {
  const gearRows = GEAR.map((g) => {
    const lvl = state.gear[g.id];
    const maxed = lvl >= g.levels.length - 1;
    const price = maxed ? null : g.prices[lvl + 1];
    return `<div class="row"><span>${g.emoji} <b>${g.levels[lvl]}</b>
      <div class="meta">${g.note}${maxed ? " · best there is" : ` · next: ${g.levels[lvl + 1]}`}</div></span>
      ${maxed ? "<span>MAX</span>" :
        `<button class="buy" data-gear="${g.id}" ${state.coins < price ? "disabled" : ""}>${price} 🪙</button>`}
      </div>`;
  }).join("");
  const spotRows = SPOTS.map((spot, i) => {
    const here = state.spotIdx === i;
    const label = here ? "You are here" : state.unlocked[i] ? "Travel" : `Unlock ${spot.unlock} 🪙`;
    const afford = state.unlocked[i] || state.coins >= spot.unlock;
    return `<div class="row"><span>📍 <b>${spot.name}</b><div class="meta">${spot.blurb}</div></span>
      <button class="buy" data-spot="${i}" ${here || !afford ? "disabled" : ""}>${label}</button></div>`;
  }).join("");
  panelEl.innerHTML = `<button class="close" id="panel-close">✕</button>
    <h2>🛒 Lantern Shop</h2>
    <p>Purse: <b>${state.coins} 🪙</b> · ${state.catches} caught · day's worth ${state.totalEarned} 🪙</p>
    <h3>Gear</h3>${gearRows}<h3>Fishing spots</h3>${spotRows}`;
  panelEl.hidden = false;
  document.getElementById("panel-close").onclick = () => { panelEl.hidden = true; };
  panelEl.querySelectorAll("[data-gear]").forEach((btn) => {
    btn.onclick = () => {
      const g = GEAR.find((x) => x.id === btn.dataset.gear);
      const price = g.prices[state.gear[g.id] + 1];
      if (state.coins < price) return;
      state.coins -= price;
      state.gear[g.id] += 1;
      sfx.buy(); refreshHud(); openShop();
      banner(`${g.emoji} ${g.levels[state.gear[g.id]]} equipped!`);
    };
  });
  panelEl.querySelectorAll("[data-spot]").forEach((btn) => {
    btn.onclick = () => {
      const i = Number(btn.dataset.spot);
      if (!state.unlocked[i]) {
        if (state.coins < SPOTS[i].unlock) return;
        state.coins -= SPOTS[i].unlock;
        state.unlocked[i] = true;
        sfx.buy();
      }
      state.spotIdx = i;
      spawnShadows(); refreshHud(); openShop();
      banner(`📍 ${SPOTS[i].name}`);
    };
  });
}

// ---------- input ----------
function pressDown() {
  if (!panelEl.hidden) return;
  if (state.phase === "idle") startCharge();
  else if (state.phase === "bite") hookFish();
  else if (state.phase === "reeling") state.reeling = true;
  else if (state.phase === "waiting") { /* patient… */ }
}
function pressUp() {
  if (state.phase === "charging") releaseCast();
  state.reeling = false;
}
canvas.addEventListener("mousedown", pressDown);
window.addEventListener("mouseup", pressUp);
window.addEventListener("keydown", (e) => {
  if (e.repeat) return;
  if (e.code === "Space") { e.preventDefault(); pressDown(); }
  else if (e.key === "l" || e.key === "L") panelEl.hidden ? openLog() : (panelEl.hidden = true);
  else if (e.key === "b" || e.key === "B") panelEl.hidden ? openShop() : (panelEl.hidden = true);
  else if (e.key === "Escape") panelEl.hidden = true;
  else if (["1", "2", "3"].includes(e.key)) {
    const i = Number(e.key) - 1;
    if (state.unlocked[i] && state.phase === "idle") {
      state.spotIdx = i; spawnShadows(); refreshHud();
      banner(`📍 ${SPOTS[i].name}`);
    }
  }
});
window.addEventListener("keyup", (e) => { if (e.code === "Space") pressUp(); });
document.getElementById("btn-log").onclick = () => panelEl.hidden ? openLog() : (panelEl.hidden = true);
document.getElementById("btn-shop").onclick = () => panelEl.hidden ? openShop() : (panelEl.hidden = true);
document.getElementById("btn-sound").onclick = (e) => {
  setMuted(!isMuted());
  e.target.textContent = isMuted() ? "🔇" : "🔊";
};

// ---------- staged scenes for screenshots ----------
function stageScene(name) {
  state.coins = 148; state.catches = 7; state.totalEarned = 236;
  state.log = {
    minnow: { count: 3, best: 0.4 }, perch: { count: 2, best: 1.1 },
    carp: { count: 1, best: 3.4 }, trout: { count: 1, best: 1.8 },
  };
  if (name === "reel") {
    state.timeIdx = 2; state.phase = "reeling"; state.tension = 0.62;
    const species = SPECIES.find((s) => s.id === "carp");
    state.hooked = { species, kg: 3.4, stamina: 25, staminaMax: 55, staminaFrac: 0.45, distance: 14, dartPhase: 1 };
    state.bobber = { x: 760, y: WATER_Y + 92 };
    banner("🎣 Amber Carp on the line!", 99);
    setHint("Hold <b>Space</b> / mouse to reel — keep the marker in the green, ease off in the red!");
  } else if (name === "cast") {
    state.timeIdx = 0; state.phase = "waiting";
    state.bobber = { x: 940, y: WATER_Y + 118 };
    state.biteTimer = 99;
    banner("🌅 Dawn on Willow Pond", 99);
    setHint("The bobber settles… watch it. Nibbles are lies; the plunge is truth.");
  } else if (name === "catch") {
    state.timeIdx = 2; state.phase = "caught"; state.cardTimer = 99;
    const species = SPECIES.find((s) => s.id === "koi");
    state.catchCard = { species, kg: 2.9, coins: 128, isRecord: true };
    state.log.koi = { count: 1, best: 2.9 };
    state.catches = 8;
    openLog();
  } else if (name === "shop") {
    state.timeIdx = 3; state.spotIdx = 1; state.unlocked = [true, true, false];
    state.gear = { rod: 1, line: 1, bait: 0, lantern: 1 };
    state.coins = 264;
    banner("🌙 Night on Ember River", 99);
    openShop();
  }
  refreshHud();
}

spawnShadows();
refreshHud();
if (params.get("scene")) stageScene(params.get("scene"));
else banner("🏮 Lantern Tide — hold Space to cast", 3.2);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  drawScene(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
