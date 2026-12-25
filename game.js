"use strict";
const $ = (id) => document.getElementById(id);
const icon = (name) =>
  '<svg aria-hidden="true"><use href="#' + name + '"/></svg>';
const number = (n) => n.toLocaleString("en-GB");
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const canvas = $("sky"),
  ctx = canvas.getContext("2d");
const levels = [
  ["Sunlit Bay", "beach", 32, "Follow the lights and steer clear of ink."],
  ["Star Peaks", "snow", 39, "Slip through the gaps between ink clouds."],
  ["Blue Surge", "tide", 46, "Watch the rising and falling ink."],
  ["Ember Rift", "fire", 54, "Leave the red trail before the dragon strikes!"],
];
const maxBoost = 3;
const heroes = [
  ["Ember", "Quick dash", "Dash recharges in just 2.4 seconds.", "#ff652d"],
  [
    "Ripple",
    "Light magnet",
    "Pull in lights and feathers from further away.",
    "#00adcf",
  ],
  ["Sable", "Extra heart", "Start every flight with four hearts.", "#5e43ac"],
];
const pictures = ["phoenix", "beach", "snow", "tide", "fire"];
const captions = [
  "Ember’s first flight",
  "Hot & Cold in the Sun",
  "Star Peaks",
  "Ripple and the wave",
  "The ink dragon",
];
const img = (name) => {
  const i = new Image();
  i.src = "assets/" + name + ".webp";
  return i;
};
const sheet = img("fliers"),
  atlas = img("worlds");
const lands = img("lands"),
  racers = img("racers");
const ready = Promise.all([
  atlas.decode(),
  sheet.decode(),
  lands.decode(),
  racers.decode(),
]).then(
  () => true,
  () => false,
);
const sounds = {};
for (const key of ["flight", "spark", "hit", "dash"]) {
  sounds[key] = Array.from(
    { length: key === "spark" ? 4 : 1 },
    () => new Audio("assets/" + key + ".mp3"),
  );
}
const tracks = [
  sounds.flight[0],
  new Audio("assets/aurora.mp3"),
  new Audio("assets/wildfire.mp3"),
];
let music = tracks[0];
tracks.forEach((track) => {
  track.loop = true;
  track.volume = 0.32;
});
let soundIndex = 0;
let save = {
  open: 0,
  next: 0,
  tripScores: [],
  badges: [],
  scores: [0, 0, 0, 0],
  feathers: [0, 0, 0, 0],
  muted: false,
  hero: 0,
};
try {
  Object.assign(save, JSON.parse(localStorage.getItem("inkwing-v1")));
} catch {}
// Older saves record unlocked courses, but not how many times each was cleared.
save.boosts ??= levels.map((_, i) => (i < save.open ? 1 : 0));
let adventure = true,
  stopIndex = Math.min(save.next, totalStages - 1),
  restartPoint = null;
function persist() {
  try {
    localStorage.setItem("inkwing-v1", JSON.stringify(save));
  } catch {}
  $("best").textContent = number(Math.max(...save.scores, ...save.tripScores));
}
function play(key) {
  if (save.muted) return;
  const group = sounds[key],
    a = group[key === "spark" ? soundIndex++ % 4 : 0];
  a.currentTime = 0;
  a.play().catch(() => {});
}
let mode = "home",
  level = Math.min(save.open, 3),
  hero = save.hero,
  picture = 0,
  run;
let W,
  H,
  dpr,
  portrait,
  clock = 0,
  keyboard = new Set(),
  aim = null,
  dragging = false;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
function size() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  dpr = Math.min(2, devicePixelRatio);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  H = 640;
  W = (w * H) / h;
  portrait = W < 650;
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
}
size();
addEventListener("resize", size);
function soundUI() {
  $("audio").innerHTML = icon(save.muted ? "mute" : "sound");
  $("audio").ariaLabel = save.muted ? "Enable sound" : "Mute sound";
  if (save.muted || ["home", "pause", "guide", "book"].includes(mode))
    music.pause();
  else music.play().catch(() => {});
}
function toggleSound() {
  save.muted = !save.muted;
  if (save.muted)
    Object.values(sounds)
      .flat()
      .forEach((a) => a.pause());
  persist();
  soundUI();
  if (!save.muted && mode !== "flight") play("spark");
  if (mode === "pause") pauseMenu();
}
$("audio").onclick = toggleSound;
$("screen").hidden = !document.fullscreenEnabled;
function fullUI() {
  $("screen").innerHTML = icon(document.fullscreenElement ? "shrink" : "full");
  $("screen").ariaLabel = document.fullscreenElement
    ? "Exit full screen"
    : "Full screen";
}
$("screen").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {}
};
document.addEventListener("fullscreenchange", fullUI);
fullUI();
persist();
soundUI();
function setMode(next) {
  mode = next;
  aim = null;
  dragging = false;
  keyboard.clear();
  $("home").hidden = next !== "home";
  $("shade").hidden = next === "home" || next === "flight";
  $("tools").hidden = !$("shade").hidden;
  $("boost").hidden = $("pauseBtn").hidden = next !== "flight";
  $("stage").classList.toggle("playing", next === "flight");
  soundUI();
}
function home() {
  stopIndex = Math.min(save.next, totalStages - 1);
  run = null;
  setMode("home");
  ctx.clearRect(0, 0, W, H);
}
function modal(next, title, body, close = home) {
  setMode(next);
  $("panel").innerHTML =
    '<button class="round close" id="closeBtn" aria-label="Close">' +
    icon("close") +
    '</button><h2 id="heading">' +
    title +
    "</h2>" +
    body;
  $("panel").scrollTop = 0;
  $("closeBtn").onclick = close;
  $("panel")
    .querySelector(".paint, #forward, .close:last-child")
    ?.focus({ preventScroll: true });
}
function primary(label, id = "go", symbol = "play") {
  return (
    '<button class="paint" id="' +
    id +
    '">' +
    icon(symbol) +
    label +
    "</button>"
  );
}
function guide() {
  const rows = [
    [
      "feather",
      "Steer",
      "Move your mouse, drag up or down, or use ↑ ↓ or W S. Your flier moves forward automatically.",
    ],
    [
      "cup",
      "Build a streak",
      "Catch gold lights in a row to raise your multiplier to ×5. Red feathers earn 500 points and clear nearby ink.",
    ],
    [
      "bolt",
      "Dash through danger",
      "Click, press Space or tap Dash to smash ink for 150 points. Pink hearts restore health.",
    ],
    [
      "cup",
      "Bonus races",
      "Every fifth Adventure stage is a race. Steer left and right through gold rings. Dash to speed up. Every place advances.",
    ],
    [
      "book",
      "Finish the journey",
      "Finish with a heart left. Earn gold stars for bonus goals. Quick Play gets harder with your first three wins per course. P or Esc pauses.",
    ],
  ];
  modal(
    "guide",
    "How to play",
    rows
      .map(
        ([i, t, d]) =>
          '<div class="row">' +
          icon(i) +
          "<div><b>" +
          t +
          "</b><p>" +
          d +
          "</p></div></div>",
      )
      .join("") + primary("Choose flier"),
  );
  $("go").onclick = choose;
}
function book() {
  modal(
    "book",
    "Amanda’s sketchbook",
    '<div class="browse"><button class="round" id="prev" aria-label="Previous painting">' +
      icon("back") +
      '</button><img id="art" alt=""><button class="round" id="forward" aria-label="Next painting">' +
      icon("next") +
      '</button></div><h3 id="caption"></h3><p class="sub" id="page"></p>',
  );
  function turn(n) {
    picture = (picture + n + pictures.length) % pictures.length;
    $("art").src = "assets/" + pictures[picture] + ".webp";
    $("caption").textContent = $("art").alt = captions[picture];
    $("page").textContent =
      picture +
      1 +
      " / " +
      pictures.length +
      "   •   Original artwork by Amanda";
  }
  $("prev").onclick = () => turn(-1);
  $("forward").onclick = () => turn(1);
  turn(0);
}
$("guide").onclick = guide;
$("gallery").onclick = book;
$("start").onclick = choose;
function choose() {
  run = null;
  ctx.clearRect(0, 0, W, H);
  modal(
    "choose",
    "Choose your flier",
    '<div class="options">' +
      heroes
        .map(
          ([name, perk], i) =>
            '<button class="option" id="h' +
            i +
            '"><canvas width="360" height="290"></canvas><strong>' +
            name +
            "</strong><small>" +
            perk +
            "</small></button>",
        )
        .join("") +
      '</div><p id="perk" class="sub"></p>' +
      tripPanel() +
      '<div class="maps" id="quickMaps">' +
      levels
        .map(
          ([name], i) =>
            '<button class="map" id="m' +
            i +
            '" ' +
            (i > save.open ? "disabled" : "") +
            '><div style="background-position:50% ' +
            (i / 3) * 100 +
            '%"></div><b>' +
            (i > save.open ? icon("lock") : i + 1) +
            "</b><span>" +
            name +
            "</span></button>",
        )
        .join("") +
      '</div><p id="detail"></p><p id="controls" class="hint"></p>' +
      primary("Take flight"),
  );
  function refresh() {
    heroes.forEach((_, i) =>
      $("h" + i).setAttribute("aria-pressed", i === hero),
    );
    levels.forEach((_, i) =>
      $("m" + i).setAttribute("aria-pressed", i === level),
    );
    $("perk").textContent = heroes[hero][2];
    $("detail").textContent = save.boosts[level]
      ? "Challenge " +
        (save.boosts[level] + 1) +
        "/" +
        (maxBoost + 1) +
        "   •   Best " +
        number(save.scores[level]) +
        "   •   " +
        save.feathers[level] +
        "/3 feathers"
      : levels[level][3];
    refreshTrip(refresh);
  }
  heroes.forEach(
    (_, i) =>
      ($("h" + i).onclick = () => {
        hero = i;
        refresh();
        play("spark");
      }),
  );
  levels.forEach(
    (_, i) =>
      ($("m" + i).onclick = () => {
        level = i;
        refresh();
        play("spark");
      }),
  );
  refresh();
  $("go").disabled = true;
  ready.then((ok) => {
    if (mode !== "choose") return;
    if (!ok) {
      $("detail").textContent = "The art could not load. Refresh to try again.";
      return;
    }
    heroes.forEach((_, i) => {
      const c = $("h" + i)
        .querySelector("canvas")
        .getContext("2d");
      c.drawImage(sheet, 0, [0, 415, 795][i], 418, 400, 29, 0, 303, 290);
    });
    $("go").disabled = false;
    $("go").focus({ preventScroll: true });
    $("go").onclick = startGame;
  });
}
function pauseMenu() {
  modal(
    "pause",
    "Paused",
    '<p class="hint">' +
      (run.mission?.name ?? levels[level][0]) +
      " &nbsp; · &nbsp; " +
      number(run.score) +
      " points</p>" +
      primary("Resume") +
      '<div class="actions"><button id="retryBtn">' +
      icon("retry") +
      'Restart</button><button id="muter">' +
      icon(save.muted ? "mute" : "sound") +
      "Sound " +
      (save.muted ? "off" : "on") +
      '</button><button id="exit">Menu</button></div>',
    resume,
  );
  $("go").onclick = resume;
  $("retryBtn").onclick = startGame;
  $("muter").onclick = toggleSound;
  $("exit").onclick = home;
}
function resume() {
  setMode("flight");
}
$("pauseBtn").onclick = pauseMenu;
function finish(won) {
  if (run.mission && won) return finishTrip();
  if (run.mission && !restartPoint) {
    modal(
      "lost",
      "Out of hearts",
      '<p class="hint">Follow the lights and dash through ink.</p>' +
        primary("Try again", "go", "retry") +
        '<div class="actions"><button id="select">Change flier</button><button id="exit">Menu</button></div>',
    );
    $("go").onclick = startGame;
    $("select").onclick = choose;
    $("exit").onclick = home;
    return;
  }
  if (run.mission && restartPoint) {
    modal(
      "lost",
      "Out of hearts",
      '<p class="hint">Checkpoint · ' +
        duration(run.split * 30) +
        " of " +
        duration(run.end) +
        "</p>" +
        primary("Retry checkpoint", "go", "retry") +
        '<div class="actions"><button id="retryBtn">Restart flight</button><button id="select">Change flier</button><button id="exit">Menu</button></div>',
    );
    $("go").onclick = retryTrip;
    $("retryBtn").onclick = startGame;
    $("select").onclick = choose;
    $("exit").onclick = home;
    return;
  }
  const last = level === 3,
    record = run.score > save.scores[level];
  if (won) {
    save.open = Math.max(save.open, level + 1);
    save.boosts[level] = Math.min(maxBoost, run.boost + 1);
    save.scores[level] = Math.max(save.scores[level], run.score);
    save.feathers[level] = Math.max(save.feathers[level], run.feathers);
    persist();
    play("spark");
  }
  modal(
    won ? "win" : "lost",
    won ? (last ? "Skies restored!" : "Level complete") : "Out of hearts",
    (won
      ? '<img class="result" alt="Amanda’s painting" src="assets/' +
        levels[level][1] +
        '.webp">'
      : '<p class="hint">Dash through ink to protect your hearts.</p>') +
      '<div class="stats"><span><b>' +
      number(run.score) +
      "</b><small>" +
      (won && record ? "New best" : "Score") +
      "</small></span><span><b>" +
      run.feathers +
      "/3</b><small>Feathers</small></span><span><b>×" +
      run.max +
      "</b><small>Best streak</small></span></div>" +
      (won && last
        ? "<p>All four paintings complete · " +
          number(save.scores.reduce((a, b) => a + b)) +
          " combined best</p>"
        : "") +
      primary(
        won ? (last ? "Play again" : "Next level") : "Try again",
        "go",
        won && !last ? "play" : "retry",
      ) +
      '<div class="actions">' +
      (won ? '<button id="replay">Replay level</button>' : "") +
      '<button id="select">Change flier</button><button id="exit">Menu</button></div>',
  );
  $("go").onclick = () => {
    if (won) level = last ? 0 : level + 1;
    startGame();
  };
  if (won) $("replay").onclick = startGame;
  $("exit").onclick = home;
  $("select").onclick = choose;
}

// Ease into quicker turns after the first six seconds. Integrate the ramp
// so the turn rate builds smoothly, up to 14% faster on the hardest replay.
function progress(t, end) {
  return clamp((t - 6) / (end - 6), 0, 1);
}
function path(t, mission = run?.mission) {
  const elapsed = Math.max(0, t - 2);
  const replay = mission ? 0 : save.boosts[level] / maxBoost;
  const turns =
    elapsed * (1 + 0.06 * replay) +
    Math.max(0, t - 6) * 0.04 * progress(t, mission?.end ?? levels[level][2]);
  if (mission) {
    const f = turns * (0.76 + 0.37 * mission.difficulty);
    const harmonic = 1.35 + ((mission.index * 7) % 9) * 0.055;
    return (
      320 +
      (mission.index % 2 ? -1 : 1) *
        (Math.sin(f) * 121 + Math.sin(f * harmonic) * 53)
    );
  }
  const f = turns * (0.78 + level * 0.12);
  return 320 + Math.sin(f) * 125 + Math.sin(f * 1.61) * 52;
}
function course(mission) {
  const things = [],
    end = mission?.end ?? levels[level][2];
  const lane = (t) => path(t, mission);
  const tier = mission ? 3 * mission.difficulty : level;
  const add = (kind, t, y, r, drift = 0) =>
    things.push({ kind, t, y, r, drift });
  let n = 0;
  for (let t = 1.7; t < end - 1; t += 0.36 - tier * 0.025) {
    if (n++ % 10 < 8) add("light", t, lane(t), 12);
  }
  for (const frac of [0.22, 0.51, 0.82])
    add("feather", end * frac, lane(end * frac), 23);
  for (const frac of mission ? [0.2, 0.42, 0.63, 0.84] : [0.39, 0.73]) {
    const t = end * frac;
    add("heart", t, lane(t), 18);
  }
  const replay = mission ? mission.difficulty : save.boosts[level] / maxBoost;
  const interval = 1.55 - tier * 0.23;
  for (let t = 4, k = 0; t < end - 1.5; k++) {
    const pressure = (progress(t, end) + replay) / 2;
    const y = lane(t),
      sign = k % 2 ? 1 : -1;
    const spread = mission
      ? tier > 0.55
        ? 12 + tier * 8
        : 0
      : level >= 2
        ? 35
        : 0;
    const gap = 110 + spread - 12 * pressure;
    const radius = 32 + ((k * 11) % 15);
    const sides = tier >= 0.4 && k % 3 !== 0 ? [-1, 1] : [sign];
    for (const side of sides) {
      let cy = y + side * gap;
      if ((cy < 95 || cy > 555) && sides.length === 1) cy = y - side * gap;
      if (cy >= 80 && cy <= 566) add("ink", t, cy, radius, spread * side);
      if (tier >= 0.8 && k % 2 === 0) {
        const extra = cy + Math.sign(cy - y) * 98;
        if (extra >= 75 && extra < 565) add("ink", t, extra, 35);
      }
    }
    t += interval * (1 - 0.16 * pressure);
  }
  // Stagger the boundary blots between waves, leaving a clear lane along the lights.
  for (let t = 5.1; t < end - 1.5; t += 3.6) {
    for (const y of [93, 550]) {
      if (
        Math.abs(lane(t) - y) > 128 &&
        !things.some(
          (a) =>
            a.kind === "ink" &&
            Math.abs(a.y - y) < 85 &&
            Math.abs(a.t - t) < 0.45,
        )
      )
        add("ink", t, y, 39);
    }
  }
  if (mission) addObjectives(things, mission, lane, add);
  if (mission ? mission.world >= 4 && mission.slot === 3 : level === 3)
    for (let t = 8; t < end; t += mission ? 15 - mission.world : 7)
      add("dragon", t, 320, 36);
  for (let i = things.length - 1; i >= 0; i--) {
    const a = things[i];
    if (
      a.kind === "light" &&
      things.some(
        (b) =>
          (b.kind === "heart" || b.kind === "feather") &&
          Math.abs(a.t - b.t) < 0.19,
      )
    )
      things.splice(i, 1);
  }
  return things.sort((a, b) => a.t - b.t);
}
function startGame() {
  const mission = adventure ? route(stopIndex) : null;
  restartPoint = null;
  const track = mission
    ? mission.race
      ? 2
      : (mission.world + mission.slot) % 3
    : 0;
  if (music !== tracks[track]) {
    music.pause();
    music = tracks[track];
  }
  save.hero = hero;
  persist();
  run = {
    t: 0,
    boost: save.boosts[level],
    mission,
    theme: mission?.theme ?? level,
    race: mission?.race ?? false,
    split: 0,
    lights: 0,
    rescues: 0,
    rings: 0,
    breaks: 0,
    end: mission?.end ?? levels[level][2],
    y: 320,
    vy: 0,
    hp: hero === 2 ? 4 : 3,
    score: 0,
    combo: 0,
    max: 1,
    feathers: 0,
    dash: 0,
    cool: 0,
    hurt: 0,
    items: mission?.race ? [] : course(mission),
    particles: [],
    tail: [],
    tags: [],
    waves: [],
  };
  if (run.race) startRace(run);
  setMode("flight");
  play("dash");
  charge();
}
function dash() {
  if (mode !== "flight" || run.cool > 0) return;
  run.dash = 0.68;
  run.cool = hero === 0 ? 2.4 : 3.7;
  play("dash");
  if (!run.race) burst(px(), run.y, "#ffe88a", 24);
}
function charge() {
  const left = run.cool;
  $("boost").style.setProperty(
    "--charge",
    100 * (1 - left / (hero === 0 ? 2.4 : 3.7)) + "%",
  );
  $("boost").querySelector("span").textContent =
    left > 0 ? left.toFixed(1) + "s" : "Dash";
}
$("boost").onpointerdown = (e) => {
  e.preventDefault();
  dash();
};
$("boost").onclick = (e) => {
  if (e.detail === 0) dash();
};
function point(e) {
  aim = run.race
    ? clamp((e.clientX / canvas.clientWidth - 0.5) / 0.35, -1, 1)
    : (e.clientY / canvas.clientHeight) * H;
}
canvas.onpointerdown = (e) => {
  if (mode !== "flight") return;
  canvas.setPointerCapture(e.pointerId);
  dragging = true;
  if (e.pointerType === "mouse") dash();
  else point(e);
};
canvas.onpointermove = (e) => {
  if (mode === "flight" && (dragging || e.pointerType === "mouse")) point(e);
};
canvas.onpointerup = canvas.onpointercancel = () => (dragging = false);
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.code;
  if (
    mode === "flight" &&
    [
      "ArrowLeft",
      "ArrowRight",
      "KeyA",
      "KeyD",
      "ArrowUp",
      "ArrowDown",
      "KeyW",
      "KeyS",
      "Space",
      "Escape",
      "KeyP",
    ].includes(k)
  ) {
    e.preventDefault();
    if (!e.repeat) {
      if (k === "Space") dash();
      else if (k === "Escape" || k === "KeyP") pauseMenu();
      else {
        keyboard.add(k);
        aim = null;
      }
    }
  } else if (!e.repeat) {
    if (mode === "pause" && (k === "KeyP" || k === "Escape")) resume();
    else if (k === "Escape" && mode !== "home") home();
    else if (mode === "book" && k === "ArrowRight") $("forward").click();
    else if (mode === "book" && k === "ArrowLeft") $("prev").click();
    else if (
      mode === "home" &&
      k === "Enter" &&
      document.activeElement === document.body
    )
      choose();
  }
});
addEventListener("keyup", (e) => keyboard.delete(e.code));
addEventListener("blur", () => {
  if (mode === "flight") pauseMenu();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && mode === "flight") pauseMenu();
});
const px = () => Math.max(portrait ? 72 : 99, W * 0.205);

const unit = () => clamp(W / 800, 0.65, 1);
const speed = () =>
  Math.max(150, Math.min(460, W * 0.29)) +
  (run?.mission ? 3 * run.mission.difficulty : level) * (portrait ? 9 : 22);
function burst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * 6.28,
      v = 45 + Math.random() * 180;
    run.particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      color,
      life: 0.25 + Math.random() * 0.4,
    });
  }
}
function gain(x, y, amount, color) {
  run.score += amount;
  burst(x, y, color, 9);
  run.tags.push({ x, y, text: amount ? "+" + amount : "+1 ♥", life: 0.65 });
}
function update(dt) {
  const g = run;
  g.t = Math.min(g.end, g.t + dt);
  g.dash = Math.max(0, g.dash - dt);
  g.cool = Math.max(0, g.cool - dt);
  g.hurt = Math.max(0, g.hurt - dt);
  if (g.race) return updateRace(g, dt);
  if (g.mission) checkpoint(g);
  const dir =
    Number(keyboard.has("KeyS") || keyboard.has("ArrowDown")) -
    Number(keyboard.has("KeyW") || keyboard.has("ArrowUp"));
  const target = aim === null ? dir * 410 : clamp((aim - g.y) * 13, -650, 650);
  g.vy += (target - g.vy) * (1 - Math.exp(-24 * dt));
  g.y = clamp(g.y + g.vy * dt, 83, 565);
  const x = px(),
    s = unit();
  g.tail.unshift({ x, y: g.y });
  if (g.tail.length > 30) g.tail.pop();
  for (const a of g.tail) a.x -= dt * speed() * 0.85;
  for (const p of g.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += dt * 140;
    p.life -= dt;
  }
  for (const p of g.tags) {
    p.y -= dt * 68;
    p.life -= dt;
  }
  for (const p of g.waves) p.life -= dt;
  g.waves = g.waves.filter((p) => p.life > 0);
  g.particles = g.particles.filter((p) => p.life > 0);
  g.tags = g.tags.filter((p) => p.life > 0);
  for (const a of g.items) {
    const delta = a.t - g.t;
    if (delta > 5) break;
    if (a.done) continue;
    const dragon = a.kind === "dragon";
    if (dragon && delta < 1.85 && !a.lock) {
      a.y = g.y;
      a.lock = true;
    }
    a.x = x + delta * (dragon ? Math.max(440, W * 1.1) : speed());
    a.cy = a.y + a.drift * Math.sin(4 * g.t + a.t);
    const hazard = a.kind === "ink" || dragon;
    const dist = Math.hypot(a.x - x, a.cy - g.y);
    if (hazard) {
      if (dist < (a.r + 12) * s + (g.dash ? 22 : 0)) {
        if (g.dash) {
          a.done = true;
          g.breaks++;
          gain(a.x, a.cy, dragon ? 1000 : 150, "#f67441");
          play("hit");
        } else if (g.hurt <= 0) {
          g.hp--;
          g.hurt = 1.55;
          g.combo = 0;
          play("hit");
          burst(x, g.y, "#ed4325", 20);
          if (g.hp === 0) {
            finish(false);
            return;
          }
        }
      }
    } else if (
      dist <
      (a.r + 23) * s + (hero === 1 ? 30 : 0) + (g.dash ? 28 : 0)
    ) {
      a.done = true;
      play("spark");
      if (a.kind === "light") {
        g.lights++;
        const multi = Math.min(5, 1 + Math.floor(++g.combo / 5));
        g.max = Math.max(multi, g.max);
        gain(a.x, a.cy, 50 * multi, "#ffbc19");
      } else if (a.kind === "friend" || a.kind === "ring") {
        if (a.kind === "friend") g.rescues++;
        else {
          g.rings++;
          g.cool = 0;
        }
        gain(a.x, a.cy, 400, "#45ffff");
      } else if (a.kind === "feather") {
        g.feathers++;
        gain(a.x, a.cy, 500, "#ff6331");
        g.waves.push({ x, y: g.y, life: 0.52 });
        for (const b of g.items) {
          if (
            !b.done &&
            b.kind === "ink" &&
            Math.hypot(b.x - x, b.cy - g.y) < 230 * s
          ) {
            b.done = true;
            burst(b.x, b.cy, "#ff9348", 16);
          }
        }
      } else {
        const full = g.hp === (hero === 2 ? 4 : 3);
        if (!full) g.hp++;
        gain(a.x, a.cy, full ? 200 : 0, "#ed4574");
      }
    } else if (a.x < x - 85) {
      if (a.kind === "light") g.combo = 0;
      a.done = true;
    }
  }
  if (g.t >= g.end) finish(true);
}
