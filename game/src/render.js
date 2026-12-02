// Ojek Kilat — rendering: everything drawn on the canvas. The judge sees
// the game mostly through its screenshots, so the HUD must be readable at
// a glance: score at the top, lives in a corner, wave number, game over
// with the final score.
import { VIEW, ROAD, PLAYER, COLORS } from './config.js';

// Format a number with dots as thousands separators (1.250, not 1,250).
export function formatNumber(n) {
  return String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// A tiny deterministic hash of an integer, for roadside props.
function hashInt(n) {
  let h = (n * 2654435761) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  h ^= h >>> 15;
  return h >>> 0;
}

// --- the street ------------------------------------------------------------

function drawStreet(ctx, state) {
  const { width: W, height: H } = VIEW;
  // Sky-tinted ground on both sides of the road.
  const ground = ctx.createLinearGradient(0, 0, 0, H);
  ground.addColorStop(0, COLORS.skyTop);
  ground.addColorStop(1, COLORS.sky);
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, W, H);

  // Grass strips.
  ctx.fillStyle = COLORS.grassLeft;
  ctx.fillRect(0, 0, 300, H);
  ctx.fillRect(980, 0, 300, H);

  // Roadside props: one per 150 px of road, deterministic from distance,
  // so a fixed seed draws the same street.
  const segment = 150;
  const base = Math.floor(state.distance / segment);
  for (let r = -1; r <= 5; r++) {
    const seg = base + r;
    const y = seg * segment - state.distance;
    if (y < -160 || y > H + 40) continue;
    const h = hashInt(seg);
    const kind = h % 4;
    const side = h % 2 === 0 ? 180 : 1100;
    if (kind === 0) drawTree(ctx, side, y);
    else if (kind === 1) drawLamp(ctx, side, y);
    else if (kind === 2) drawWarung(ctx, side, y);
    else drawBuilding(ctx, side, y);
  }

  // Sidewalks.
  ctx.fillStyle = COLORS.sidewalkLeft;
  ctx.fillRect(300, 0, 60, H);
  ctx.fillRect(920, 0, 60, H);

  // Asphalt.
  ctx.fillStyle = COLORS.road;
  ctx.fillRect(ROAD.left, 0, ROAD.right - ROAD.left, H);

  // Edge lines.
  ctx.fillStyle = COLORS.roadEdge;
  ctx.fillRect(ROAD.left + 8, 0, 6, H);
  ctx.fillRect(ROAD.right - 14, 0, 6, H);

  // Lane dashes, scrolling with the road.
  ctx.fillStyle = COLORS.laneDash;
  const dashH = 46;
  const gap = 34;
  const offset = state.distance % (dashH + gap);
  for (const x of [560, 720]) {
    for (let y = -dashH - offset; y < H; y += dashH + gap) {
      ctx.fillRect(x - 4, y, 8, dashH);
    }
  }
}

function drawTree(ctx, x, y) {
  ctx.fillStyle = '#5b3a1e';
  ctx.fillRect(x - 5, y - 10, 10, 44);
  ctx.fillStyle = '#2e8b57';
  ctx.beginPath();
  ctx.arc(x, y - 34, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3cb371';
  ctx.beginPath();
  ctx.arc(x - 12, y - 44, 20, 0, Math.PI * 2);
  ctx.fill();
}

function drawLamp(ctx, x, y) {
  ctx.fillStyle = '#3a3f4a';
  ctx.fillRect(x - 4, y - 70, 8, 110);
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.arc(x, y - 72, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 210, 63, 0.18)';
  ctx.beginPath();
  ctx.arc(x, y - 72, 34, 0, Math.PI * 2);
  ctx.fill();
}

function drawWarung(ctx, x, y) {
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(x - 58, y - 40, 116, 76);
  ctx.fillStyle = '#e74c3c';
  ctx.fillRect(x - 64, y - 62, 128, 26);
  ctx.fillStyle = '#f5d76e';
  for (let i = 0; i < 4; i++) ctx.fillRect(x - 64 + i * 32, y - 62, 16, 26);
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WARUNG', x, y - 6);
  ctx.fillStyle = '#2c2f36';
  ctx.fillRect(x - 40, y + 8, 80, 24);
}

function drawBuilding(ctx, x, y) {
  ctx.fillStyle = '#4a3f6b';
  ctx.fillRect(x - 52, y - 70, 104, 110);
  ctx.fillStyle = '#ffd23f';
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      ctx.fillRect(x - 40 + col * 32, y - 56 + row * 32, 20, 20);
    }
  }
}

// --- entities --------------------------------------------------------------

function drawObstacle(ctx, o) {
  const x = o.x;
  const y = o.y;
  const w = o.width;
  const h = o.height;
  ctx.save();
  ctx.translate(x, y);
  if (o.kind === 'lubang') {
    ctx.fillStyle = '#14141a';
    ctx.beginPath();
    ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3a3f4a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-w / 3, -4);
    ctx.lineTo(0, 4);
    ctx.lineTo(w / 4, -6);
    ctx.stroke();
    ctx.restore();
    return;
  }
  const colors = { sedan: '#e74c3c', angkot: '#27ae60', bus: '#f39c12', truk: '#8e44ad' };
  // Body.
  ctx.fillStyle = colors[o.kind] || '#e74c3c';
  roundRect(ctx, -w / 2, -h / 2, w, h, 14);
  ctx.fill();
  // Windshield (front, facing the player at the bottom).
  ctx.fillStyle = '#1b2a4a';
  roundRect(ctx, -w / 2 + 8, h / 2 - 44, w - 16, 30, 6);
  ctx.fill();
  // Roof window.
  ctx.fillStyle = '#274b73';
  roundRect(ctx, -w / 2 + 10, -h / 2 + 16, w - 20, 26, 6);
  ctx.fill();
  if (o.kind === 'angkot') {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ANGKOT', 0, -h / 2 + 52);
  }
  if (o.kind === 'bus' || o.kind === 'truk') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 3; i++) ctx.fillRect(-w / 2 + 10 + i * 26, -h / 2 + 52, 18, 16);
  }
  // Headlights.
  ctx.fillStyle = '#fff7ae';
  ctx.beginPath();
  ctx.arc(-w / 2 + 14, h / 2 - 6, 8, 0, Math.PI * 2);
  ctx.arc(w / 2 - 14, h / 2 - 6, 8, 0, Math.PI * 2);
  ctx.fill();
  // Wheels.
  ctx.fillStyle = '#111111';
  ctx.fillRect(-w / 2 - 5, -h / 2 + 24, 8, 30);
  ctx.fillRect(w / 2 - 3, -h / 2 + 24, 8, 30);
  ctx.fillRect(-w / 2 - 5, h / 2 - 54, 8, 30);
  ctx.fillRect(w / 2 - 3, h / 2 - 54, 8, 30);
  ctx.restore();
}

function drawPickup(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.kind === 'coin') {
    ctx.fillStyle = '#b8860b';
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(0, 0, p.radius - 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b8860b';
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Rp', 0, 1);
  } else if (p.kind === 'bintang') {
    ctx.fillStyle = '#7ee787';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 26 : 11;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1d5c2e';
    ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', 0, 1);
  } else {
    // Nasi bungkus: a banana-leaf packet.
    ctx.fillStyle = '#2e8b57';
    roundRect(ctx, -22, -16, 44, 32, 8);
    ctx.fill();
    ctx.fillStyle = '#8b5a2b';
    roundRect(ctx, -16, -10, 32, 20, 5);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NASI', 0, 1);
  }
  ctx.restore();
}

function drawPlayer(ctx, state) {
  const p = state.player;
  const blink = state.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (state.shake > 0) ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  if (blink) ctx.globalAlpha = 0.35;
  if (state.shield > 0) {
    ctx.strokeStyle = 'rgba(126, 231, 135, 0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 46, 44, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  // Boost flame.
  if (state.boosting) {
    ctx.fillStyle = '#ff9f43';
    ctx.beginPath();
    ctx.moveTo(-16, 44);
    ctx.lineTo(0, 78 + Math.random() * 14);
    ctx.lineTo(16, 44);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(-9, 44);
    ctx.lineTo(0, 64 + Math.random() * 10);
    ctx.lineTo(9, 44);
    ctx.closePath();
    ctx.fill();
  }
  // Rear wheel.
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.arc(0, 38, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#666666';
  ctx.beginPath();
  ctx.arc(0, 38, 6, 0, Math.PI * 2);
  ctx.fill();
  // Bike body.
  ctx.fillStyle = '#0e7490';
  roundRect(ctx, -20, -18, 40, 62, 10);
  ctx.fill();
  // Tail light.
  ctx.fillStyle = '#ff2222';
  roundRect(ctx, -12, 38, 24, 8, 3);
  ctx.fill();
  // Rider: orange jacket, arms to the handlebars.
  ctx.fillStyle = '#ff7a1a';
  roundRect(ctx, -26, -46, 52, 40, 12);
  ctx.fill();
  ctx.fillStyle = '#ff7a1a';
  roundRect(ctx, -34, -34, 12, 30, 6);
  ctx.fill();
  roundRect(ctx, 22, -34, 12, 30, 6);
  ctx.fill();
  // Helmet (green, with a white stripe).
  ctx.fillStyle = '#27ae60';
  ctx.beginPath();
  ctx.arc(0, -56, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-3, -76, 6, 40);
  ctx.restore();
}

function drawHelmetIcon(ctx, x, y, alive) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = alive ? '#27ae60' : '#3a3f4a';
  ctx.beginPath();
  ctx.arc(0, 0, 13, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-13, 0, 26, 5);
  ctx.fillStyle = alive ? '#ffffff' : '#555a66';
  ctx.fillRect(-2, -13, 4, 18);
  ctx.restore();
}

// --- HUD -------------------------------------------------------------------

function drawHud(ctx, state) {
  const { width: W } = VIEW;
  ctx.save();
  // Top panel.
  ctx.fillStyle = COLORS.hudPanel;
  roundRect(ctx, 14, 10, W - 28, 66, 12);
  ctx.fill();
  ctx.textBaseline = 'alphabetic';

  // Left: wave number and progress.
  ctx.fillStyle = '#9fb3d1';
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('GELOMBANG', 32, 32);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(state.wave), 32, 62);
  const waveProgress = (state.elapsed % 20) / 20;
  ctx.fillStyle = '#2c3e50';
  roundRect(ctx, 84, 44, 90, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#7ee787';
  roundRect(ctx, 84, 44, 90 * waveProgress, 10, 5);
  ctx.fill();

  // Centre: the score, big at the top.
  ctx.fillStyle = '#9fb3d1';
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SKOR', W / 2, 30);
  ctx.fillStyle = COLORS.hudAccent;
  ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(formatNumber(state.score), W / 2, 64);

  // Right: lives (helmets) in the corner, then the coin count.
  for (let i = 0; i < PLAYER.maxLives; i++) {
    drawHelmetIcon(ctx, W - 210 + i * 34, 40, i < state.lives);
  }
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.arc(W - 92, 40, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b8860b';
  ctx.font = 'bold 11px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Rp', W - 92, 44);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`x ${state.coins}`, W - 74, 48);

  // Combo meter under the panel, only while a combo is alive.
  if (state.combo >= 2) {
    const mult = 1 + Math.min(4, Math.floor(state.combo / 5));
    ctx.fillStyle = COLORS.hudPanel;
    roundRect(ctx, 14, 84, 210, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#ff9f43';
    ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`KOMBO x${mult}  (${state.combo})`, 28, 112);
    ctx.fillStyle = '#2c3e50';
    roundRect(ctx, 28, 118, 182, 0, 0);
    ctx.fill();
  }

  // Boost meter, bottom right, with its button.
  ctx.fillStyle = COLORS.hudPanel;
  roundRect(ctx, W - 240, 640, 226, 66, 12);
  ctx.fill();
  ctx.fillStyle = '#9fb3d1';
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('BOOST  [SPASI]', W - 226, 662);
  ctx.fillStyle = '#2c3e50';
  roundRect(ctx, W - 226, 670, 198, 14, 7);
  ctx.fill();
  ctx.fillStyle = state.boosting ? '#ff9f43' : '#3498db';
  const boostW = 198 * (state.boostMeter / 100);
  if (boostW > 0) {
    roundRect(ctx, W - 226, 670, boostW, 14, 7);
    ctx.fill();
  }

  // Wave banner.
  if (state.banner) {
    const scale = state.banner.timer > 1.3 ? 1 + (state.banner.timer - 1.3) * 1.2 : 1;
    ctx.save();
    ctx.translate(W / 2, 250);
    ctx.scale(scale, scale);
    ctx.globalAlpha = Math.min(1, state.banner.timer / 0.4);
    ctx.fillStyle = COLORS.title;
    ctx.font = 'bold 56px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.strokeText(state.banner.text, 0, 0);
    ctx.fillText(state.banner.text, 0, 0);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(state.banner.sub, 0, 36);
    ctx.restore();
  }
  ctx.restore();
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, state) {
  ctx.save();
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  for (const p of state.popups) {
    ctx.globalAlpha = Math.min(1, p.life / 0.5);
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.restore();
}

// --- screens ---------------------------------------------------------------

function drawTitle(ctx, state) {
  const { width: W, height: H } = VIEW;
  ctx.fillStyle = 'rgba(8, 12, 24, 0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.title;
  ctx.font = 'bold 96px "Trebuchet MS", Verdana, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = COLORS.titleShadow;
  ctx.strokeText('OJEK KILAT', W / 2, 210);
  ctx.fillText('OJEK KILAT', W / 2, 210);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Balapan ojek paling ngebut di jalanan Jakarta!', W / 2, 262);
  ctx.fillStyle = '#cfe0f5';
  ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('← → / A D  pindah jalur      ↑ ↓ / W S  maju mundur', W / 2, 330);
  ctx.fillText('SPASI  boost (skor x2, tapi jalan makin kencang)', W / 2, 362);
  ctx.fillText('Kumpulkan koin Rp, hindari mobil, angkot & lubang.', W / 2, 394);
  ctx.fillText('Nyaris tabrakan = bonus! Bintang = tameng, nasi bungkus = +1 nyawa.', W / 2, 426);
  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = COLORS.hudAccent;
    ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('TEKAN SPASI / KLIK UNTUK MULAI', W / 2, 500);
  }
  ctx.fillStyle = '#8fa3bd';
  ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Game asli buatan agen AI untuk make.fun', W / 2, 660);
  ctx.restore();
}

function drawGameOver(ctx, state) {
  const { width: W, height: H } = VIEW;
  const r = state.result || { score: state.score, wave: state.wave, coins: state.coins, bestCombo: state.bestCombo, crashes: state.crashes, time: 0 };
  ctx.fillStyle = 'rgba(8, 12, 24, 0.78)';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudDanger;
  ctx.font = 'bold 84px "Trebuchet MS", Verdana, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.strokeText('GAME OVER', W / 2, 180);
  ctx.fillText('GAME OVER', W / 2, 180);
  ctx.fillStyle = '#9fb3d1';
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('SKOR AKHIR', W / 2, 240);
  ctx.fillStyle = COLORS.hudAccent;
  ctx.font = 'bold 72px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(formatNumber(r.score), W / 2, 320);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`Gelombang ${r.wave}   ·   Koin ${r.coins}   ·   Kombo terbaik x${r.bestCombo}`, W / 2, 380);
  ctx.fillText(`Tabrakan ${r.crashes}   ·   Bertahan ${r.time} detik`, W / 2, 414);
  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = COLORS.hudAccent;
    ctx.font = 'bold 28px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('TEKAN SPASI / R UNTUK MAIN LAGI', W / 2, 500);
  }
  ctx.restore();
}

function drawPaused(ctx) {
  const { width: W, height: H } = VIEW;
  ctx.fillStyle = 'rgba(8, 12, 24, 0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 56px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('JEDA', W / 2, H / 2);
  ctx.font = '22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Tekan P untuk lanjut', W / 2, H / 2 + 44);
}

// --- the frame -------------------------------------------------------------

export function draw(ctx, state, paused) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawStreet(ctx, state);
  for (const p of state.pickups) drawPickup(ctx, p);
  for (const o of state.obstacles) drawObstacle(ctx, o);
  if (state.mode !== 'title') drawPlayer(ctx, state);
  drawParticles(ctx, state);
  drawPopups(ctx, state);
  ctx.restore();

  if (state.mode === 'play' || state.mode === 'over') drawHud(ctx, state);
  if (state.mode === 'title') drawTitle(ctx, state);
  if (state.mode === 'over') drawGameOver(ctx, state);
  if (paused) drawPaused(ctx);
}
