// Lantern Tide renderer: one canvas, painted scene + HUD meters + catch card.
// The judge sees screenshots, so every frame must read at a glance:
// water, a line, a fish on the end of it, the catch counted, the day's worth.

import { TIMES, SPOTS } from "./fish.js";

export const W = 1280, H = 800, WATER_Y = 468;
export const FISHER = { x: 262, y: WATER_Y - 6 };
export const ROD_TIP = { x: 392, y: WATER_Y - 196 };

function lerp(a, b, t) { return a + (b - a) * t; }

function skyGradient(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, time.sky[0]);
  g.addColorStop(0.62, time.sky[1]);
  g.addColorStop(1, time.sky[2]);
  return g;
}

function drawSky(ctx, state) {
  const time = TIMES[state.timeIdx];
  ctx.fillStyle = skyGradient(ctx, time);
  ctx.fillRect(0, 0, W, WATER_Y + 2);
  // stars fade in at dusk/night
  const starAlpha = state.timeIdx === 3 ? 0.9 : state.timeIdx === 2 ? 0.35 : 0;
  if (starAlpha > 0) {
    ctx.fillStyle = `rgba(255,250,230,${starAlpha})`;
    for (let i = 0; i < 90; i++) {
      const x = (i * 173) % W, y = (i * 97) % 300;
      const tw = 0.5 + 0.5 * Math.sin(state.t * 2 + i);
      ctx.globalAlpha = starAlpha * (0.4 + 0.6 * tw);
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // sun or moon travelling the day arc
  const sx = lerp(180, 1100, Math.min(1, time.sun));
  const sy = WATER_Y - 60 - Math.sin(Math.min(1, time.sun) * Math.PI) * 300;
  const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 150);
  const warm = state.timeIdx === 3 ? "220,230,255" : "255,205,120";
  glow.addColorStop(0, `rgba(${warm},0.85)`);
  glow.addColorStop(1, `rgba(${warm},0)`);
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 160, sy - 160, 320, 320);
  ctx.beginPath();
  ctx.arc(sx, sy, state.timeIdx === 3 ? 30 : 38, 0, Math.PI * 2);
  ctx.fillStyle = state.timeIdx === 3 ? "#eef2ff" : "#fff3cf";
  ctx.fill();
  if (state.timeIdx === 3) { // moon bite
    ctx.beginPath(); ctx.arc(sx + 16, sy - 8, 26, 0, Math.PI * 2);
    ctx.fillStyle = time.sky[0]; ctx.fill();
  }
  state.sunPos = { x: sx, y: sy };
}

function ridge(ctx, baseY, amp, color, seed) {
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 32) {
    const y = baseY - Math.abs(Math.sin(x * 0.004 + seed)) * amp
      - Math.sin(x * 0.013 + seed * 2) * amp * 0.35;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function pine(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 2 * s, y - 14 * s, 4 * s, 14 * s);
  for (let i = 0; i < 3; i++) {
    const w = (26 - i * 6) * s, top = y - (16 + i * 15) * s;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, top + 18 * s);
    ctx.lineTo(x + w / 2, top + 18 * s);
    ctx.lineTo(x, top);
    ctx.closePath(); ctx.fill();
  }
}

function drawShore(ctx, state) {
  const spot = SPOTS[state.spotIdx];
  ridge(ctx, WATER_Y - 120, 130, "rgba(38,52,92,0.55)", 1.7);
  ridge(ctx, WATER_Y - 58, 84, spot.hill, 4.2);
  const treeColor = state.timeIdx === 3 ? "#0e1c26" : "#1e3a2e";
  for (let i = 0; i < 26; i++) {
    const x = 30 + i * 50 + ((i * 37) % 23);
    if (x > 150 && x < 430) continue; // keep the dock clearing open
    pine(ctx, x, WATER_Y - 6 - ((i * 13) % 26), 0.8 + ((i * 7) % 10) / 14, treeColor);
  }
  // reeds at the water edge
  ctx.strokeStyle = state.timeIdx === 3 ? "#16302a" : "#2e5d43";
  ctx.lineWidth = 3;
  for (let i = 0; i < 40; i++) {
    const x = 460 + i * 21 + ((i * 29) % 12);
    const sway = Math.sin(state.t * 1.6 + i) * 4;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y + 8);
    ctx.quadraticCurveTo(x + sway, WATER_Y - 22, x + sway * 1.6, WATER_Y - 40 - (i % 5) * 6);
    ctx.stroke();
  }
}

function drawWater(ctx, state) {
  const spot = SPOTS[state.spotIdx];
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, spot.water[0]);
  g.addColorStop(1, spot.water[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // sun/moon reflection column
  const sx = state.sunPos ? state.sunPos.x : 900;
  const warm = state.timeIdx === 3 ? "200,220,255" : "255,205,130";
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 8 + i * 7;
    const spread = 26 + i * 3.4;
    const x = sx + Math.sin(state.t * 2.2 + i * 1.7) * spread * 0.5;
    const len = spread * (0.5 + 0.5 * Math.abs(Math.sin(i * 2.3 + state.t)));
    ctx.fillStyle = `rgba(${warm},${0.34 - i * 0.006})`;
    ctx.fillRect(x - len / 2, y, len, 3);
  }
  // drifting surface sparkles
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  for (let i = 0; i < 60; i++) {
    const x = (i * 211 + Math.sin(state.t + i) * 14 + W) % W;
    const y = WATER_Y + 14 + ((i * 53) % 300);
    ctx.fillRect(x, y, 16 + (i % 4) * 8, 2);
  }
  // expanding ripples
  for (const r of state.ripples) {
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.28, 0, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(230,245,255,${Math.max(0, 0.55 - r.r / 160)})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawFishShadow(ctx, f, state) {
  const bob = Math.sin(state.t * 2.4 + f.phase) * 3;
  ctx.save();
  ctx.translate(f.x, f.y + bob);
  ctx.scale(f.dir, 1);
  ctx.fillStyle = "rgba(8,24,44,0.5)";
  ctx.beginPath();
  ctx.ellipse(0, 0, f.size, f.size * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  const wag = Math.sin(state.t * 7 + f.phase) * f.size * 0.22;
  ctx.beginPath();
  ctx.moveTo(-f.size * 0.9, 0);
  ctx.lineTo(-f.size * 1.45, -f.size * 0.42 + wag);
  ctx.lineTo(-f.size * 1.45, f.size * 0.42 + wag);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawDockAndFisher(ctx, state) {
  // dock planks
  ctx.fillStyle = "#5a4030";
  ctx.fillRect(60, WATER_Y - 14, 330, 14);
  ctx.fillStyle = "#6d4e39";
  for (let i = 0; i < 9; i++) ctx.fillRect(66 + i * 37, WATER_Y - 14, 30, 14);
  ctx.fillStyle = "#46301f";
  ctx.fillRect(96, WATER_Y, 14, 92);
  ctx.fillRect(330, WATER_Y, 14, 108);
  // lantern post + glow (brighter with lantern gear)
  const lx = 118, ly = WATER_Y - 118;
  ctx.fillStyle = "#3c2a1c";
  ctx.fillRect(lx - 4, ly, 8, 104);
  ctx.fillRect(lx - 4, ly, 44, 7);
  const glowR = 90 + state.gear.lantern * 55;
  const glow = ctx.createRadialGradient(lx + 38, ly + 22, 4, lx + 38, ly + 22, glowR);
  glow.addColorStop(0, "rgba(255,196,96,0.75)");
  glow.addColorStop(1, "rgba(255,196,96,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(lx + 38 - glowR, ly + 22 - glowR, glowR * 2, glowR * 2);
  ctx.fillStyle = "#ffca7a";
  ctx.beginPath(); ctx.ellipse(lx + 38, ly + 24, 11, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#8a5a20"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(lx + 38, ly + 24, 11, 15, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(lx + 38, ly + 7); ctx.lineTo(lx + 38, ly + 9); ctx.stroke();

  // fisher silhouette: coat, hat, legs; rod bends with tension / charge
  const fx = FISHER.x, fy = FISHER.y;
  const bend = state.phase === "reeling" ? state.tension * 46
    : state.phase === "charging" ? state.power * 30 : 6;
  const tip = { x: ROD_TIP.x - bend * 0.4, y: ROD_TIP.y + bend };
  state.rodTip = tip;
  ctx.strokeStyle = "#1b2438"; ctx.lineCap = "round";
  ctx.lineWidth = 13; // legs
  ctx.beginPath(); ctx.moveTo(fx, fy - 62); ctx.lineTo(fx - 16, fy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(fx, fy - 62); ctx.lineTo(fx + 20, fy); ctx.stroke();
  ctx.lineWidth = 24; // coat
  ctx.beginPath(); ctx.moveTo(fx, fy - 58); ctx.lineTo(fx + 6, fy - 128); ctx.stroke();
  ctx.fillStyle = "#24304d"; // scarf
  ctx.beginPath(); ctx.ellipse(fx + 8, fy - 132, 17, 9, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#e8b98a"; // head
  ctx.beginPath(); ctx.arc(fx + 10, fy - 148, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#c96f2e"; // hat
  ctx.beginPath(); ctx.ellipse(fx + 10, fy - 158, 27, 7, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(fx + 10, fy - 160, 15, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = "#1b2438"; ctx.lineWidth = 11; // arms to rod grip
  ctx.beginPath(); ctx.moveTo(fx + 6, fy - 118); ctx.lineTo(fx + 52, fy - 104); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(fx + 6, fy - 112); ctx.lineTo(fx + 74, fy - 122); ctx.stroke();
  // rod: grip -> mid -> bent tip
  ctx.strokeStyle = "#7a4a21"; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(fx + 40, fy - 96);
  ctx.quadraticCurveTo(fx + 96, fy - 168, tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = "#d8b25a"; // reel
  ctx.beginPath(); ctx.arc(fx + 58, fy - 108, 8, 0, Math.PI * 2); ctx.fill();
  // bucket of the day's catch beside the fisher
  ctx.fillStyle = "#37506e";
  ctx.beginPath();
  ctx.moveTo(fx - 66, fy - 34); ctx.lineTo(fx - 30, fy - 34);
  ctx.lineTo(fx - 36, fy); ctx.lineTo(fx - 60, fy);
  ctx.closePath(); ctx.fill();
  if (state.catches > 0) {
    ctx.font = "20px serif";
    ctx.fillText("🐟", fx - 62, fy - 36);
  }
}

function drawLineAndBobber(ctx, state) {
  const tip = state.rodTip || ROD_TIP;
  const b = state.bobber;
  if (!b || state.phase === "idle" || state.phase === "charging") return;
  const sag = state.phase === "reeling" ? 6 : 42;
  ctx.strokeStyle = "rgba(245,248,255,0.9)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.max(tip.y, b.y) + sag, b.x, b.y);
  ctx.stroke();
  if (state.phase === "reeling" && state.hooked) {
    // the fish itself, thrashing at the end of the line
    const f = state.hooked;
    ctx.save();
    ctx.translate(b.x, b.y + 16);
    ctx.rotate(Math.sin(state.t * 9) * 0.5);
    ctx.font = `${44 + f.kg * 4}px serif`;
    ctx.textAlign = "center";
    ctx.fillText(f.species.emoji, 0, 0);
    ctx.restore();
  } else {
    // red-and-white bobber riding the surface
    const dip = state.phase === "bite" ? 9 : Math.sin(state.t * 3) * 2.5;
    ctx.fillStyle = "#f4f4f4";
    ctx.beginPath(); ctx.arc(b.x, b.y + dip, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#d93b3b";
    ctx.beginPath(); ctx.arc(b.x, b.y + dip, 8, Math.PI, 0); ctx.fill();
    ctx.fillRect(b.x - 1.5, b.y + dip - 20, 3, 13);
    ctx.fillStyle = "#ffd98a";
    ctx.beginPath(); ctx.arc(b.x, b.y + dip - 22, 4, 0, Math.PI * 2); ctx.fill();
  }
  if (state.phase === "bite") {
    ctx.font = "900 64px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd23e";
    ctx.strokeStyle = "#7a3b00"; ctx.lineWidth = 7;
    const pop = 1 + Math.sin(state.t * 14) * 0.08;
    ctx.save();
    ctx.translate(b.x, b.y - 66); ctx.scale(pop, pop);
    ctx.strokeText("!", 0, 0); ctx.fillText("!", 0, 0);
    ctx.restore();
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.fillStyle = `rgba(225,244,255,${Math.max(0, p.life)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
}

function meter(ctx, x, y, w, frac, color, label) {
  ctx.fillStyle = "rgba(8,14,32,0.72)";
  ctx.beginPath(); ctx.roundRect(x - 8, y - 26, w + 16, 52, 12); ctx.fill();
  ctx.fillStyle = "#f4ead5";
  ctx.font = "700 15px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(label, x, y - 8);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.beginPath(); ctx.roundRect(x, y, w, 14, 7); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(8, w * Math.min(1, frac)), 14, 7); ctx.fill();
}

function drawMeters(ctx, state) {
  if (state.phase === "charging") {
    const c = state.power > 0.85 ? "#ff5a4e" : state.power > 0.55 ? "#ffb36b" : "#7ed491";
    meter(ctx, 470, H - 118, 340, state.power, c, "CAST POWER — release to throw!");
  }
  if (state.phase === "reeling" && state.hooked) {
    const x = 420, y = H - 128, w = 440;
    ctx.fillStyle = "rgba(8,14,32,0.78)";
    ctx.beginPath(); ctx.roundRect(x - 10, y - 34, w + 20, 96, 14); ctx.fill();
    ctx.fillStyle = "#f4ead5";
    ctx.font = "700 16px system-ui, sans-serif"; ctx.textAlign = "left";
    ctx.fillText(`🎣 ${state.hooked.species.name} — hold to reel, ease off in the red!`, x, y - 12);
    // tension track with green safe zone and red danger end
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath(); ctx.roundRect(x, y, w, 18, 9); ctx.fill();
    ctx.fillStyle = "rgba(126,212,145,0.85)";
    ctx.fillRect(x + w * 0.34, y, w * 0.4, 18);
    ctx.fillStyle = "rgba(255,90,78,0.9)";
    ctx.fillRect(x + w * 0.86, y, w * 0.14, 18);
    const mx = x + w * Math.min(1, state.tension);
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.moveTo(mx, y - 6); ctx.lineTo(mx - 8, y - 18); ctx.lineTo(mx + 8, y - 18);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(mx - 2, y, 4, 18);
    // fish stamina + distance
    ctx.fillStyle = "#9fb4d8"; ctx.font = "600 13px system-ui, sans-serif";
    ctx.fillText("Fish stamina", x, y + 40);
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath(); ctx.roundRect(x + 104, y + 29, w - 104, 10, 5); ctx.fill();
    ctx.fillStyle = "#8fd8ff";
    ctx.beginPath();
    ctx.roundRect(x + 104, y + 29, Math.max(6, (w - 104) * state.hooked.staminaFrac), 10, 5);
    ctx.fill();
  }
}

function drawCatchCard(ctx, state) {
  const c = state.catchCard;
  if (!c) return;
  const w = 460, h = 252, x = W / 2 - w / 2, y = 150;
  ctx.fillStyle = "rgba(12,20,44,0.94)";
  ctx.strokeStyle = "#ffd98a"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 22); ctx.fill(); ctx.stroke();
  ctx.textAlign = "center";
  ctx.font = "84px serif";
  ctx.fillText(c.species.emoji, W / 2, y + 104);
  ctx.fillStyle = "#ffd98a";
  ctx.font = "800 34px system-ui, sans-serif";
  ctx.fillText(c.species.name, W / 2, y + 152);
  ctx.fillStyle = "#f4ead5";
  ctx.font = "600 21px system-ui, sans-serif";
  ctx.fillText(`${c.kg.toFixed(1)} kg · ${c.species.rarity.toUpperCase()}${c.isRecord ? " · 🏆 NEW RECORD!" : ""}`, W / 2, y + 186);
  ctx.fillStyle = "#7ed491";
  ctx.font = "800 26px system-ui, sans-serif";
  ctx.fillText(`+${c.coins} 🪙   ·   ${state.catches} caught today`, W / 2, y + 224);
}

function drawBanner(ctx, state) {
  if (!state.banner) return;
  ctx.textAlign = "center";
  ctx.font = "800 40px system-ui, sans-serif";
  ctx.fillStyle = "rgba(8,14,32,0.55)";
  const w = ctx.measureText(state.banner).width + 56;
  ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, 86, w, 62, 16); ctx.fill();
  ctx.fillStyle = "#ffe9b8";
  ctx.fillText(state.banner, W / 2, 128);
}

export function drawScene(ctx, state) {
  drawSky(ctx, state);
  drawShore(ctx, state);
  drawWater(ctx, state);
  for (const f of state.shadows) drawFishShadow(ctx, f, state);
  drawDockAndFisher(ctx, state);
  drawLineAndBobber(ctx, state);
  drawParticles(ctx, state);
  drawMeters(ctx, state);
  drawBanner(ctx, state);
  drawCatchCard(ctx, state);
}
