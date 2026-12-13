// All drawing lives here: a dawn lake in flat shapes, the angler on the
// dock, the line out to the bobber, and the gauges the fight is read from.

export const W = 960;
export const H = 600;
export const WATER_Y = 330;
export const DOCK_X = 150;

function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) {
  return `rgb(${c1.map((v, i) => Math.round(lerp(v, c2[i], t))).join(",")})`;
}

export function drawScene(ctx, state, now) {
  const dayT = state.sun; // 0 at first light, 1 at dusk
  // Sky: rose dawn warming to a pale morning, cooling again at dusk.
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, mix([86, 110, 168], [110, 160, 205], Math.sin(dayT * Math.PI)));
  sky.addColorStop(0.55, mix([240, 166, 120], [250, 214, 160], Math.sin(dayT * Math.PI)));
  sky.addColorStop(1, mix([252, 205, 140], [255, 232, 190], Math.sin(dayT * Math.PI)));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, WATER_Y);

  // Sun low over the far shore, climbing a shallow arc.
  const sunX = lerp(240, 760, dayT);
  const sunY = WATER_Y - 26 - Math.sin(dayT * Math.PI) * 150;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, "rgba(255,236,180,0.95)");
  glow.addColorStop(0.25, "rgba(255,205,130,0.55)");
  glow.addColorStop(1, "rgba(255,205,130,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = "#fff3cf";
  ctx.beginPath(); ctx.arc(sunX, sunY, 26, 0, Math.PI * 2); ctx.fill();

  // Far hills and a pine shore, two depths of silhouette.
  drawHills(ctx, 300, [96, 120, 140], 0.55, 3);
  drawHills(ctx, 322, [52, 84, 86], 0.9, 7);
  ctx.fillStyle = "rgba(38,66,66,0.95)";
  for (let i = 0; i < 46; i++) {
    const x = (i * 173) % W;
    const h = 16 + ((i * 37) % 22);
    pine(ctx, x, WATER_Y + 2, h);
  }

  // Water with the sun's glitter path.
  const water = ctx.createLinearGradient(0, WATER_Y, 0, H);
  water.addColorStop(0, mix([240, 180, 130], [150, 205, 215], Math.sin(dayT * Math.PI)));
  water.addColorStop(0.25, mix([110, 160, 175], [86, 165, 185], Math.sin(dayT * Math.PI)));
  water.addColorStop(1, "#1d5f74");
  ctx.fillStyle = water;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  ctx.fillStyle = "rgba(255,225,160,0.5)";
  for (let i = 0; i < 60; i++) {
    const y = WATER_Y + 8 + ((i * 53) % (H - WATER_Y - 20));
    const spread = 14 + (y - WATER_Y) * 0.55;
    const x = sunX + Math.sin(i * 12.9898 + now / 900) * spread;
    const w = 12 + ((i * 29) % 30);
    ctx.globalAlpha = 0.16 + 0.3 * Math.abs(Math.sin(now / 700 + i));
    ctx.fillRect(x - w / 2, y, w, 2.4);
  }
  ctx.globalAlpha = 1;

  // Gentle wave strokes.
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 26; i++) {
    const y = WATER_Y + 16 + ((i * 67) % (H - WATER_Y - 30));
    const x = ((i * 211 + now / 26) % (W + 80)) - 40;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 16, y - 3, x + 34, y);
    ctx.stroke();
  }

  // Fish shadows cruising under the surface: where they gather, cast there.
  for (const shadow of state.shadows) {
    drawShadowFish(ctx, shadow, now);
  }

  drawDock(ctx, now);
  drawAngler(ctx, state, now);
  drawLineAndBobber(ctx, state, now);
  drawRipples(ctx, state, now);

  if (state.phase === "charge") drawPower(ctx, state);
  if (state.phase === "fight") drawTension(ctx, state);
  if (state.phase === "caught" && state.lastCatch) drawCatchCard(ctx, state);
}

function drawHills(ctx, baseY, rgb, alpha, seed) {
  ctx.fillStyle = `rgba(${rgb.join(",")},${alpha})`;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  for (let x = 0; x <= W; x += 24) {
    const y = baseY - 34 - 40 * Math.abs(Math.sin(x / 190 + seed)) - 16 * Math.sin(x / 61 + seed * 2);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, WATER_Y + 2);
  ctx.lineTo(0, WATER_Y + 2);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, baseY, h) {
  ctx.beginPath();
  ctx.moveTo(x, baseY - h);
  ctx.lineTo(x - h * 0.32, baseY);
  ctx.lineTo(x + h * 0.32, baseY);
  ctx.closePath();
  ctx.fill();
}

function drawShadowFish(ctx, shadow, now) {
  const bob = Math.sin(now / 600 + shadow.phase) * 3;
  ctx.save();
  ctx.translate(shadow.x, shadow.y + bob);
  ctx.scale(shadow.dir * shadow.size, shadow.size);
  ctx.fillStyle = "rgba(16,52,66,0.42)";
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.lineTo(-38, -9 + Math.sin(now / 180 + shadow.phase) * 3);
  ctx.lineTo(-38, 9 - Math.sin(now / 180 + shadow.phase) * 3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawDock(ctx, now) {
  ctx.fillStyle = "#6e4a2c";
  ctx.fillRect(0, 452, DOCK_X + 70, 14);
  ctx.fillStyle = "#845c38";
  for (let x = 6; x < DOCK_X + 64; x += 26) ctx.fillRect(x, 452, 20, 14);
  ctx.fillStyle = "#54371f";
  ctx.fillRect(28, 466, 12, 74);
  ctx.fillRect(DOCK_X + 34, 466, 12, 74);
  // A bucket and a lantern at the angler's feet.
  ctx.fillStyle = "#8a8f94";
  ctx.beginPath();
  ctx.moveTo(56, 424); ctx.lineTo(88, 424); ctx.lineTo(83, 452); ctx.lineTo(61, 452);
  ctx.closePath(); ctx.fill();
  const flicker = 0.75 + 0.25 * Math.sin(now / 130);
  ctx.fillStyle = `rgba(255,190,90,${0.35 * flicker})`;
  ctx.beginPath(); ctx.arc(DOCK_X + 52, 432, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#3c3c40";
  ctx.fillRect(DOCK_X + 44, 418, 16, 26);
  ctx.fillStyle = "#ffcf7d";
  ctx.fillRect(DOCK_X + 48, 424, 8, 13);
}

function rodTip(state) {
  const bend = state.phase === "fight" ? state.tension * 46 : state.phase === "charge" ? -state.power * 22 : 6;
  return { x: DOCK_X + 118, y: 300 + bend };
}

function drawAngler(ctx, state, now) {
  const x = DOCK_X;
  const seatY = 452;
  const sway = Math.sin(now / 1400) * 1.6;
  ctx.strokeStyle = "#2e3d4a";
  ctx.lineCap = "round";
  // Legs dangling off the dock edge.
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(x + 6, seatY - 26); ctx.lineTo(x + 30, seatY - 4); ctx.lineTo(x + 32, seatY + 34); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 4, seatY - 26); ctx.lineTo(x + 16, seatY - 2); ctx.lineTo(x + 14, seatY + 30); ctx.stroke();
  // Coat and head with a wide hat.
  ctx.fillStyle = "#b8572f";
  ctx.beginPath();
  ctx.moveTo(x - 18, seatY - 22);
  ctx.quadraticCurveTo(x - 20 + sway, seatY - 86, x + 2 + sway, seatY - 96);
  ctx.quadraticCurveTo(x + 24 + sway, seatY - 84, x + 20, seatY - 22);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#e8b48c";
  ctx.beginPath(); ctx.arc(x + 4 + sway, seatY - 108, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#7a5a34";
  ctx.beginPath(); ctx.ellipse(x + 4 + sway, seatY - 116, 24, 6, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(x - 8 + sway, seatY - 132, 24, 15);
  // Arms forward to the rod grip.
  ctx.strokeStyle = "#a04e28";
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(x + 12 + sway, seatY - 82); ctx.lineTo(x + 44, seatY - 66); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8 + sway, seatY - 70); ctx.lineTo(x + 38, seatY - 54); ctx.stroke();
  // The rod itself, bending with the fight.
  const tip = rodTip(state);
  ctx.strokeStyle = "#4a3220";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 30, seatY - 52);
  ctx.quadraticCurveTo(x + 84, 330, tip.x, tip.y);
  ctx.stroke();
}

function bobberPos(state, now) {
  if (state.phase === "cast") {
    const t = state.castT;
    const x = lerp(DOCK_X + 118, state.castX, t);
    const y = lerp(300, state.castY, t) - Math.sin(t * Math.PI) * 130;
    return { x, y };
  }
  const dip = state.phase === "bite" ? 12 : state.phase === "wait" && state.nibbling ? 4 + Math.sin(now / 60) * 2 : Math.sin(now / 480) * 2.4;
  return { x: state.castX, y: state.castY + dip };
}

function drawLineAndBobber(ctx, state, now) {
  if (state.phase === "idle" || state.phase === "charge" || state.phase === "caught" || state.phase === "dayover") return;
  const tip = rodTip(state);
  const bob = state.phase === "fight" ? state.fishPos : bobberPos(state, now);
  ctx.strokeStyle = "rgba(255,252,240,0.85)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  const sag = state.phase === "fight" ? 4 : 34;
  ctx.quadraticCurveTo((tip.x + bob.x) / 2, Math.max(tip.y, bob.y) + sag, bob.x, bob.y);
  ctx.stroke();
  if (state.phase === "fight") {
    drawFightingFish(ctx, state, now);
  } else if (state.phase !== "cast" || state.castT > 0.05) {
    // Red-and-white bobber.
    ctx.fillStyle = "#f4f1e6";
    ctx.beginPath(); ctx.arc(bob.x, bob.y, 7, 0, Math.PI); ctx.fill();
    ctx.fillStyle = "#d8452e";
    ctx.beginPath(); ctx.arc(bob.x, bob.y, 7, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#7a3a20";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bob.x, bob.y - 7); ctx.lineTo(bob.x, bob.y - 15); ctx.stroke();
  }
  if (state.phase === "bite") {
    ctx.fillStyle = "#fff3cf";
    ctx.font = "bold 34px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("!", bob.x, bob.y - 34 + Math.sin(now / 90) * 3);
  }
}

function drawFightingFish(ctx, state, now) {
  const fish = state.hooked;
  if (!fish) return;
  const { x, y } = state.fishPos;
  const thrash = Math.sin(now / 70) * 0.35;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(thrash - 0.2);
  const s = 0.8 + Math.min(1.4, fish.kg / 4);
  ctx.scale(s, s);
  drawFishShape(ctx, fish.species, 1);
  ctx.restore();
  // Spray where it breaks the surface.
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI - Math.PI;
    const r = 16 + ((i * 37 + Math.floor(now / 90)) % 22);
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawFishShape(ctx, species, dir) {
  ctx.scale(dir, 1);
  ctx.fillStyle = species.body;
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-30, 0); ctx.lineTo(-48, -14); ctx.lineTo(-44, 0); ctx.lineTo(-48, 14);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-6, -11); ctx.quadraticCurveTo(6, -22, 16, -10); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(2, 10); ctx.quadraticCurveTo(12, 20, 20, 9); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(30,50,60,0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(16, 0, 11, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = "#1c2c34";
  ctx.beginPath(); ctx.arc(24, -3, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.beginPath(); ctx.ellipse(4, -5, 20, 4.5, -0.15, 0, Math.PI * 2); ctx.fill();
}

function drawRipples(ctx, state, now) {
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  for (const ripple of state.ripples) {
    const age = (now - ripple.at) / 1400;
    if (age > 1) continue;
    ctx.globalAlpha = 0.6 * (1 - age);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ripple.x, ripple.y, 8 + age * 46, 3 + age * 13, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawPower(ctx, state) {
  const x = DOCK_X + 60, y = 210, w = 220, h = 16;
  ctx.fillStyle = "rgba(22,48,62,0.75)";
  roundRect(ctx, x - 8, y - 30, w + 16, 62, 10); ctx.fill();
  ctx.fillStyle = "#ffe9bb";
  ctx.font = "15px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText("Cast power", x, y - 10);
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, "#7fc97f"); grad.addColorStop(0.7, "#f2c14e"); grad.addColorStop(1, "#e07a3f");
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w * state.power, h, 8); ctx.fill();
}

function drawTension(ctx, state) {
  const x = W / 2 - 230, y = H - 64, w = 460, h = 20;
  ctx.fillStyle = "rgba(22,48,62,0.78)";
  roundRect(ctx, x - 14, y - 44, w + 28, 92, 12); ctx.fill();
  ctx.fillStyle = "#ffe9bb";
  ctx.font = "16px Georgia, serif";
  ctx.textAlign = "left";
  const fish = state.hooked;
  ctx.fillText(fish ? `${fish.species.name} on the line — keep the needle in the green` : "On the line", x, y - 18);
  // Track with the safe zone painted in.
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  roundRect(ctx, x, y, w, h, 9); ctx.fill();
  ctx.fillStyle = "rgba(127,201,127,0.85)";
  roundRect(ctx, x + w * state.safeLo, y, w * (state.safeHi - state.safeLo), h, 9); ctx.fill();
  ctx.fillStyle = "rgba(216,69,46,0.8)";
  roundRect(ctx, x + w * 0.93, y, w * 0.07, h, 9); ctx.fill();
  // Needle.
  const nx = x + w * Math.min(1, state.tension);
  ctx.fillStyle = "#fff8ea";
  ctx.beginPath();
  ctx.moveTo(nx, y - 7); ctx.lineTo(nx - 7, y - 18); ctx.lineTo(nx + 7, y - 18);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 2, y - 4, 4, h + 8);
  // Fish stamina underneath.
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  roundRect(ctx, x, y + 28, w, 9, 5); ctx.fill();
  ctx.fillStyle = "#f2c14e";
  roundRect(ctx, x, y + 28, w * (1 - state.fishTired), 9, 5); ctx.fill();
}

function drawCatchCard(ctx, state) {
  const fish = state.lastCatch;
  const cx = W / 2, cy = 250;
  ctx.fillStyle = "rgba(255,250,238,0.96)";
  roundRect(ctx, cx - 240, cy - 110, 480, 220, 16); ctx.fill();
  ctx.strokeStyle = "#c9a86a"; ctx.lineWidth = 3;
  roundRect(ctx, cx - 240, cy - 110, 480, 220, 16); ctx.stroke();
  ctx.save();
  ctx.translate(cx, cy - 34);
  const s = 1.15 + Math.min(1.2, fish.kg / 5);
  ctx.scale(s, s);
  drawFishShape(ctx, fish.species, 1);
  ctx.restore();
  ctx.fillStyle = "#16303e";
  ctx.textAlign = "center";
  ctx.font = "bold 30px Georgia, serif";
  ctx.fillText(fish.species.name, cx, cy + 52);
  ctx.font = "19px Georgia, serif";
  ctx.fillStyle = "#7a5a34";
  ctx.fillText(`${fish.kg.toFixed(2)} kg · ${fish.species.rarity} · sells for ${fish.price} coins`, cx, cy + 82);
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
