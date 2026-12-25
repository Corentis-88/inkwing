"use strict";
// Sprint as far as possible in 75 seconds. Each ring increases speed, bringing
// the next set of hazards closer. Both rivals race against the same clock.
function startRace(g) {
  Object.assign(g, {
    distance: 0,
    pace: 34,
    lane: 0,
    wind: 0,
    place: 1,
    bank: 0,
  });
  g.rivals = [1, 2].map((n) => ({
    who: (hero + n) % 3,
    lane: n === 1 ? -0.68 : 0.68,
    distance: 0,
  }));
  const spacing = 78 - 2.5 * g.mission.world;
  let lane = 0;
  for (let i = 0; i < 86; i++) {
    const sign = Math.sin(i * 2.28 + g.mission.world) > 0 ? 1 : -1;
    lane = lane === 0 ? sign * 0.78 : 0;
    const other = lane === 0 ? sign * 0.78 : -lane;
    const hazards = [other];
    if (i % 4 === 3 && g.mission.world > 2)
      hazards.push(lane === 0 ? -other : 0);
    g.items.push({ z: 148 + i * spacing, lane, hazards });
  }
}
function updateRace(g, dt) {
  const dir =
    Number(keyboard.has("KeyD") || keyboard.has("ArrowRight")) -
    Number(keyboard.has("KeyA") || keyboard.has("ArrowLeft"));
  const move = aim === null ? dir * 2.5 : clamp((aim - g.lane) * 12, -3.3, 3.3);
  g.lane = clamp(g.lane + move * dt, -1, 1);
  g.bank += (move * 0.115 - g.bank) * dt * 8;
  g.wind = Math.max(0, g.wind - dt);
  const base = 34 + g.mission.world * 0.65 + g.t * 0.052;
  const pace = base + (g.wind ? 11 : 0) + (g.dash ? 21 : 0) - (g.hurt ? 15 : 0);
  g.pace += (pace - g.pace) * dt * 5;
  g.distance += g.pace * dt;
  for (const gate of g.items) {
    if (gate.done) continue;
    if (gate.z > g.distance) break;
    gate.done = true;
    if (Math.abs(g.lane - gate.lane) < (hero === 1 ? 0.42 : 0.34)) {
      g.wind = 1.12;
      g.rings++;
      play("spark");
    } else if (
      !g.dash &&
      gate.hazards.some((l) => Math.abs(g.lane - l) < 0.29)
    ) {
      g.hurt = hero === 2 ? 0.54 : 1;
      g.wind = 0;
      play("hit");
    }
  }
  g.place = 1;
  g.rivals.forEach((r, i) => {
    const rivalry = clamp((g.distance - r.distance) * 0.032, -3.2, 3.2);
    const surge =
      4 * Math.sin(g.t * 0.78 + 4 * i + g.mission.world) +
      2.5 * Math.sin(g.t * 1.54 + i);
    r.distance +=
      (base + 3.6 + g.mission.world * 0.61 - 2.2 * i + surge + rivalry) * dt;
    r.lane =
      (i ? 1 : -1) *
      (0.54 + 0.24 * Math.sin(g.t * 1.36 + i) + 0.13 * Math.sin(g.t * 0.85));
    if (r.distance > g.distance) g.place++;
  });
  g.score = Math.floor(g.distance) * 5 + g.rings * 200;
  if (g.t >= g.end) finish(true);
}
function raceFlier(who, x, y, s, t, angle, player) {
  const frame = [0, 1, 2, 1][Math.floor(t * 7) % 4];
  const sx = [0, 413, 845][frame],
    sy = [0, 414, 795][who];
  const w = [409, 431, 406][frame],
    h = [410, 378, 445][who];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.shadowColor = player ? "#ffe075" : "#092236";
  ctx.shadowBlur = player ? 17 : 6;
  ctx.drawImage(racers, sx, sy, w, h, -s / 2, -s / 2, s, s);
  ctx.restore();
}
function raceScene(g) {
  const track = W * 0.35,
    focus = W / 2,
    size = clamp(W / 480, 0.65, 1.18);
  const bend = Math.sin(g.distance * 0.009 + g.mission.world) * W * 0.16;
  const horizon = 178,
    ground = 460;
  const x = (lane, p) => focus + bend * (1 - p) + track * p * lane;
  const y = (p) => horizon + (ground - horizon) * p;
  const scale = (z) => 1 / (1 + z / 52);
  const curve = (p, l) => ctx.lineTo(x(l, p), y(p));
  const fill = ctx.createLinearGradient(0, horizon, 0, H);
  fill.addColorStop(0, "#11385730");
  fill.addColorStop(1, "#0b2246db");
  ctx.beginPath();
  curve(0.03, -1.3);
  curve(0.03, 1.3);
  curve(1.7, 1.3);
  curve(1.7, -1.3);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = "#ffedb1";
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let z = -(g.distance % 17); z < 420; z += 17) {
    const p = scale(z);
    for (const side of [-1, 1]) {
      ctx.strokeStyle = "#fff5db80";
      ctx.lineWidth = Math.max(1, p * 3);
      ctx.beginPath();
      curve(p, 0.4 * side);
      curve(scale(z + 9), 0.4 * side);
      ctx.stroke();
      ctx.fillStyle = "#ffea94";
      star(x(1.27 * side, p), y(p), p * 6);
    }
  }
  for (let i = g.items.length - 1; i >= 0; i--) {
    const gate = g.items[i],
      dz = gate.z - g.distance;
    if (gate.done || dz > 210) continue;
    const p = scale(dz),
      r = 62 * size * p;
    ctx.save();
    ctx.globalAlpha = clamp((210 - dz) / 50, 0, 1);
    const gx = x(gate.lane, p),
      gy = y(p);
    ctx.shadowColor = "#ffb300";
    ctx.shadowBlur = 10;
    dot(gx, gy, r, "#ffd54927");
    ctx.lineWidth = 10 * p;
    ctx.strokeStyle = "#df740d";
    ctx.stroke();
    ctx.lineWidth = 6 * p;
    ctx.strokeStyle = "#fff19a";
    ctx.stroke();
    ctx.fillStyle = "#fffbd9";
    star(gx, gy - r, 11 * p);
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.moveTo(gx - r * 0.42, gy + r * 0.12);
    ctx.lineTo(gx, gy - r * 0.26);
    ctx.lineTo(gx + r * 0.42, gy + r * 0.12);
    ctx.strokeStyle = "#fff8bf";
    ctx.stroke();
    for (const l of gate.hazards) {
      ctx.save();
      ctx.translate(x(l, p), gy);
      ink(39 * size * p, g.t);
      ctx.restore();
    }
    ctx.restore();
  }
  for (const r of g.rivals) {
    const lead = r.distance - g.distance,
      p = 1 - 0.41 * Math.tanh(lead / 39);
    const rx = clamp(x(r.lane, p), 32, W - 32),
      ry = y(p);
    ctx.globalAlpha = Math.abs(rx - x(g.lane, 1)) < 70 * size ? 0.47 : 0.95;
    raceFlier(r.who, rx, ry, 85 * size * p, g.t + 0.1 * r.who, 0, false);
    label(
      heroes[r.who][0],
      rx,
      ry - 46 * size * p,
      15 * size,
      "white",
      "center",
      "Nunito",
      3,
    );
    ctx.globalAlpha = 1;
  }
  const fx = x(g.lane, 1);
  if (g.wind || g.dash) {
    for (let i = 0; i < 15; i++)
      dot(
        fx + Math.sin(g.t * 19 + i) * 7,
        ground + 42 + i * 9,
        20 * (1 - i / 15) * size,
        g.dash ? "#ff863da0" : "#ffe55398",
      );
  }
  ctx.globalAlpha = g.hurt && Math.sin(g.t * 26) > 0 ? 0.55 : 1;
  raceFlier(hero, fx, ground, 128 * size, g.t, g.bank, true);
  ctx.globalAlpha = 1;
  const small = W < 620,
    s = small ? Math.min(0.84, W / 370) : 1;
  ctx.save();
  ctx.scale(s, s);
  const mid = small ? 221 : (W / s) * 0.5;
  pill(12, 13, small ? 138 : 184, 48);
  label(
    medalNames[g.place - 1] + "  ·  " + Math.floor(g.distance) + " m",
    small ? 81 : 104,
    38,
    small ? 17 : 20,
    "#ffe99b",
  );
  pill(mid - 58, 13, 116, 48);
  label(duration(Math.ceil(g.end - g.t)), mid, 38, 24);
  pill(13, H / s - 59, small ? 148 : 186, 42);
  label(
    Math.floor(g.pace * 3.6) + " km/h  ·  " + g.rings + " rings",
    small ? 87 : 106,
    H / s - 38,
    small ? 15 : 18,
    g.wind || g.dash ? "#ffe589" : "white",
  );
  ctx.restore();
  if (g.t < 3.5) {
    label(
      g.mission.name,
      focus,
      109,
      small ? 25 : 38,
      "#fff7d8",
      "center",
      "Brush",
      5,
    );
    label(
      small
        ? "Drag ↔ through gold rings"
        : "Steer left or right through rings to accelerate",
      focus,
      151,
      small ? 16 : 20,
      "white",
      "center",
      "Nunito",
      4,
    );
  } else if (g.end - g.t < 5)
    label(
      Math.ceil(g.end - g.t),
      focus,
      123,
      48,
      "#ffe589",
      "center",
      "Brush",
      5,
    );
}
