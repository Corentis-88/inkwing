"use strict";
const tau = Math.PI * 2;
function dot(x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, tau);
  ctx.fill();
}
function label(
  text,
  x,
  y,
  size,
  color = "#fff9e6",
  align = "center",
  font = "Nunito",
  stroke = 0,
) {
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.font = size + "px " + font;
  if (stroke) {
    ctx.strokeStyle = "#112f43";
    ctx.lineWidth = stroke;
    ctx.lineJoin = "round";
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}
function pill(x, y, w, h) {
  ctx.fillStyle = "#0b263fee";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
}
function star(x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8,
      d = i % 2 ? r * 0.36 : r;
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 1.2);
  }
  ctx.closePath();
  ctx.fill();
}
function drawHome() {
  ctx.clearRect(0, 0, W, H);
  if (reduced) return;
  for (let i = 0; i < 47; i++) {
    const x = (i * 71.747 + clock * 9) % W,
      y = H - ((i * 114.12 + clock * (9 + (i % 11))) % H);
    if (x < W * 0.48 && y < 430) continue;
    ctx.globalAlpha = (Math.sin(clock * 2 + i) + 1) * 0.4;
    ctx.fillStyle = "#fffbcd";
    star(x + 12 * Math.sin(i + clock * 0.6), y, (i % 4) + 1.5);
  }
  ctx.globalAlpha = 1;
}
function scene(g) {
  const width = Math.max(W, H * 4.8);
  const offset = ((width - W) * g.t) / g.end;
  ctx.drawImage(
    g.theme < 4 ? atlas : lands,
    0,
    (g.theme % 4) * 256 + 3,
    1536,
    248,
    -offset,
    0,
    width,
    H,
  );
  // Layered winds and drifting flecks keep the moving course distinct from the painting.
  ctx.fillStyle = g.theme === 0 ? "#fff8e633" : "#fff8e61c";
  ctx.fillRect(0, 0, W, H);
  if (reduced) return;
  for (let i = 0; i < 66; i++) {
    const x = W + 50 - ((i * 119.48 + g.t * (45 + (i % 8) * 24)) % (W + 130));
    const y = ((i * 153.2) % H) + Math.sin(g.t * 1.2 + i) * 10;
    if (i % 5 === 0) {
      ctx.strokeStyle = "#fff8dc80";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 45, y - 5, x + 90, y);
      ctx.stroke();
    } else dot(x, y, 1 + (i % 3), g.theme === 3 ? "#ffb550b0" : "#fff8e8aa");
  }
}
function sprite(who, x, y, t, scale, reverse, angle) {
  const frame = [0, 1, 2, 1][Math.floor(t * 8) % 4];
  const col = [0, 420, 836][frame],
    row = [0, 415, 795][who];
  const anchorX = [
    [290, 282, 285],
    [294, 285, 285],
    [268, 272, 283],
  ][who][frame];
  const anchorY = [235, 188, 219][who];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale((reverse ? -1 : 1) * scale, scale);
  ctx.shadowColor = "#fff3cc";
  ctx.shadowBlur = 6 * dpr;
  ctx.drawImage(
    sheet,
    col,
    row,
    418,
    who === 2 ? 458 : 400,
    -anchorX,
    -anchorY,
    418,
    who === 2 ? 458 : 400,
  );
  ctx.restore();
}
function player(g) {
  const x = px(),
    s = unit(),
    y = g.y;
  for (let i = g.tail.length - 1; i >= 0; i--) {
    const a = g.tail[i];
    ctx.globalAlpha = (1 - i / g.tail.length) * 0.68;
    dot(
      a.x,
      a.y + Math.sin(i * 0.22) * 3,
      ((g.dash ? 24 : 12) - i * 0.28) * s,
      heroes[hero][3],
    );
    dot(a.x, a.y, (9 - i * 0.23) * s, "#fff5c1");
  }
  ctx.globalAlpha = 1;
  if (g.dash) {
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#fffcba";
    dot(x, y, 55 * s, "#ffb82580");
    ctx.stroke();
    for (let i = 0; i < 9; i++)
      dot(
        x + Math.cos(i + g.t * 14) * 54 * s,
        y + Math.sin(i + g.t * 14) * 54 * s,
        4,
        "white",
      );
  }
  if (g.hurt && Math.sin(g.t * 24) > 0) ctx.globalAlpha = 0.42;
  sprite(hero, x, y, g.t, 0.345 * s, false, clamp(g.vy * 0.00075, -0.32, 0.32));
  ctx.globalAlpha = 1;
}
function ink(r, t) {
  ctx.save();
  ctx.rotate(t * 0.25);
  for (let j = 0; j < 14; j++) {
    const d = r * (1.02 + 0.26 * Math.sin(j * 42 + t * 2));
    dot(
      d * Math.cos(14 * j),
      d * Math.sin(14 * j),
      r * (0.035 + 0.028 * (j % 4)),
      "#142037",
    );
  }
  ctx.beginPath();
  for (let i = 0; i < 80; i++) {
    const a = (tau * i) / 80,
      d =
        r *
        (0.96 +
          0.09 * Math.sin(7 * a + t * 3) +
          0.06 * Math.cos(a * 17 - t * 4) +
          (i % 5 === 0 ? 0.14 : 0));
    ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.strokeStyle = "#fff2d19c";
  ctx.lineWidth = 2;
  ctx.stroke();
  const fill = ctx.createRadialGradient(-r * 0.3, -r * 0.4, 1, 0, 0, r);
  fill.addColorStop(0, "#33435b");
  fill.addColorStop(0.72, "#101a34");
  fill.addColorStop(1, "#080d24");
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#ff7c61";
  for (let side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * r * 0.29, 0, r * 0.19, r * 0.085, -0.4 * side, 0, tau);
    ctx.fill();
  }
}
function collectible(kind, t) {
  ctx.save();
  ctx.shadowColor = "#ffbd19";
  ctx.shadowBlur = 13 * dpr;
  if (kind === "light") {
    const r = 12 + Math.sin(t * 5) * 1.2;
    dot(0, 0, r, "#f3990a");
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = "#fff9b4";
    ctx.stroke();
    ctx.shadowBlur = 0;
    dot(-1, -1, r * 0.76, "#ffce21");
    ctx.fillStyle = "#fffde2";
    star(-1, -1, r * 0.71);
    dot(4, -5, 1.4, "white");
  } else if (kind === "feather") {
    ctx.rotate(0.17 * Math.sin(t * 3));
    ctx.fillStyle = "#f34a1f";
    ctx.strokeStyle = "#fff5ce";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-14, 21);
    ctx.quadraticCurveTo(-19, -10, 17, -26);
    ctx.quadraticCurveTo(22, -14, 15, -5);
    ctx.lineTo(5, 1);
    ctx.lineTo(14, -1);
    ctx.quadraticCurveTo(6, 18, -14, 21);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-19, 28);
    ctx.lineTo(12, -17);
    ctx.stroke();
  } else label("♥", 0, 1, 43, "#ff4574", "center", "sans-serif", 4);
  ctx.restore();
}
function item(a, g) {
  const t = g.t,
    dt = a.t - t;
  if (a.done || dt > 5 || a.x < -170 || a.x === undefined) return;
  if (a.kind === "dragon") {
    if (dt > 1.85) return;
    if (dt > 0.37) {
      ctx.fillStyle = "#eb382940";
      ctx.fillRect(0, a.y - 30, W, 60);
      ctx.strokeStyle = "#a41421";
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.moveTo(0, a.y);
      ctx.lineTo(W, a.y);
      ctx.stroke();
      ctx.setLineDash([]);
      dot(W - 38, a.y, 20, "#c92c23");
      label("!", W - 38, a.y, 30);
    }
    for (let i = 0; i < 10; i++) {
      dot(
        a.x + i * 16,
        a.y + Math.sin(t * 18 + i * 0.8) * 9,
        (32 - i * 2) * unit(),
        "#ff4b1280",
      );
    }
    sprite(2, a.x, a.y, t, 0.58 * unit(), true, 0);
    dot(a.x - 56 * unit(), a.y - 11 * unit(), 4, "#ff4420");
    return;
  }
  if (a.x > W + 80) return;
  ctx.save();
  ctx.translate(a.x, a.cy);
  ctx.scale(unit(), unit());
  if (a.kind === "ink") ink(a.r, t + a.t);
  else if (a.kind === "ring" || a.kind === "friend") {
    const r = a.kind === "ring" ? 42 : 34;
    dot(0, 0, r, "#097f855c");
    ctx.strokeStyle = "#13465a";
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#69fff6";
    ctx.stroke();
    if (a.kind === "friend") sprite((hero + 1) % 3, 10, 0, t, 0.137, false, 0);
    else {
      ctx.fillStyle = "#fffde2";
      star(Math.sin(t * 3) * r, Math.cos(t * 3) * r, 7);
    }
  } else collectible(a.kind, t + a.t);
  ctx.restore();
}
function hud(g) {
  const compact = W < 820,
    small = W < 550,
    scale = small ? Math.min(0.79, W / 370) : 1;
  ctx.save();
  ctx.scale(scale, scale);
  const width = W / scale;
  pill(12, 13, small ? 183 : 214, 47);
  const hearts = "♥".repeat(g.hp);
  label(hearts, 26, 37, small ? 20 : 23, "#ff7b72", "left", "sans-serif");
  label(
    number(g.score),
    small ? 182 : 211,
    37,
    23,
    "#ffedac",
    "right",
    "Brush",
  );
  const multi = 1 + Math.min(4, Math.floor(g.combo / 5));
  if (multi > 1) {
    pill(19, 64, 60, 29);
    label("×" + multi, 49, 79, 19, "#ffe589");
  }
  const m = g.mission;
  const cx = compact ? width * 0.6 : width * 0.5;
  const wid = small ? 106 : compact ? 142 : 252;
  if (!small) {
    pill(cx - wid / 2, 13, wid, 46);
    label(
      m
        ? compact
          ? "Stage " + (m.index + 1)
          : m.index + 1 + "  ·  " + m.name
        : level + 1 + "  ·  " + levels[level][0],
      cx,
      30,
      16,
    );
  } else {
    pill(203, 13, 90, 47);
    label(m ? m.index + 1 + "/40" : "Lv. " + (level + 1), 248, 29, 16);
  }
  const bx = small ? 215 : cx - wid / 2 + 14,
    bw = small ? 66 : wid - 28;
  ctx.lineCap = "round";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#65737b";
  ctx.beginPath();
  ctx.moveTo(bx, 47);
  ctx.lineTo(bx + bw, 47);
  ctx.stroke();
  ctx.strokeStyle = "#ffc545";
  ctx.beginPath();
  ctx.moveTo(bx, 47);
  ctx.lineTo(bx + (bw * g.t) / g.end, 47);
  ctx.stroke();
  if (m) {
    const ok = g[m.key] >= m.target;
    pill(12, H / scale - 56, small ? 164 : 193, 41);
    label(
      (ok ? "★ " : "") + g[m.key] + "/" + m.target + " " + m.unitName,
      small ? 94 : 109,
      H / scale - 35,
      small ? 15 : 18,
      ok ? "#ffda6c" : "white",
    );
    if (g.split > 0 && g.t - g.split * 30 < 1.6)
      label("Checkpoint", width / 2, 120, 22, "#ffe599", "center", "Nunito", 4);
  } else {
    pill(16, H / scale - 56, 98, 41);
    ctx.save();
    ctx.translate(42, H / scale - 36);
    ctx.scale(0.56, 0.56);
    collectible("feather", 0);
    ctx.restore();
    label(g.feathers + " / 3", 82, H / scale - 35, 18);
  }
  ctx.restore();
  if (g.t < 2.6) {
    ctx.globalAlpha = clamp((2.6 - g.t) * 2, 0, 1);
    label(
      m?.name ?? levels[level][0],
      W / 2,
      134,
      portrait ? 27 : 46,
      "#fff9dc",
      "center",
      "Brush",
      6,
    );
    label(
      m && m.index > 0
        ? m.hint
        : portrait
          ? "Drag to steer"
          : "Move your mouse or use ↑ ↓ to steer",
      W / 2,
      178,
      portrait ? 16 : 21,
      "#fff9dc",
      "center",
      "Nunito",
      5,
    );
    ctx.globalAlpha = 1;
  }
}
function render(g) {
  ctx.save();
  if (!reduced && g.hurt > 1.32)
    ctx.translate(4 * Math.sin(g.t * 155), 3 * Math.cos(g.t * 145));
  scene(g);
  if (g.race) {
    raceScene(g);
    ctx.restore();
    return;
  }
  if (g.end - g.t < 3.5) {
    const x = px() + (g.end - g.t) * speed();
    ctx.save();
    ctx.shadowBlur = 11 * dpr;
    ctx.shadowColor = "#fff";
    for (let i = 0; i < 45; i++) {
      ctx.fillStyle = i % 2 ? "#fffbe3" : "#ffba1f";
      star(
        x + Math.sin(g.t * 4 + i * 0.38) * 9,
        i * 15,
        5 + Math.sin(i + g.t * 6) * 3,
      );
    }
    ctx.restore();
  }
  for (const a of g.items) item(a, g);
  for (const wave of g.waves) {
    const r = (1 - wave.life / 0.52) * 230 * unit();
    ctx.save();
    ctx.strokeStyle = "#fff0ae";
    ctx.lineWidth = wave.life * 20;
    ctx.globalAlpha = wave.life * 1.8;
    ctx.beginPath();
    ctx.arc(wave.x, wave.y, r, 0, tau);
    ctx.stroke();
    ctx.restore();
  }
  player(g);
  for (const p of g.particles) {
    ctx.globalAlpha = clamp(p.life * 3, 0, 1);
    dot(p.x, p.y, 2 + p.life * 4, p.color);
  }
  for (const a of g.tags) {
    ctx.globalAlpha = clamp(a.life * 3, 0, 1);
    label(a.text, a.x, a.y - 22, 18, "#fff4b5", "center", "Nunito", 4);
  }
  ctx.globalAlpha = 1;
  if (g.hurt > 1.3) {
    ctx.fillStyle = "#ff3c2426";
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
  hud(g);
}
let previous = performance.now(),
  accumulator = 0;
function frame(now) {
  const elapsed = clamp((now - previous) / 1000, 0, 0.1);
  previous = now;
  clock += elapsed;
  if (mode === "flight") {
    accumulator += elapsed;
    while (accumulator >= 1 / 90 && mode === "flight") {
      update(1 / 90);
      accumulator -= 1 / 90;
    }
    charge();
  }
  if (run) render(run);
  else if (mode === "home") drawHome();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
