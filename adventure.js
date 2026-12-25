"use strict";
const chapters = [
  [
    "Sunlit Bay",
    0,
    "Lightkeeper",
    "Sea Glass",
    "Lost at Sea",
    "The Inkwell",
    "Cliffside Cup",
  ],
  [
    "Honey Vale",
    4,
    "Petal Run",
    "First Bloom",
    "Bramble Dance",
    "Honey Harvest",
    "Sunflower Sprint",
  ],
  [
    "Star Peaks",
    1,
    "Thin Air",
    "Avalanche",
    "Frost Lights",
    "Halo Pass",
    "Glacier Cup",
  ],
  [
    "Lantern Pines",
    5,
    "Midwinter",
    "Night Patrol",
    "Snowbound",
    "Northern Lights",
    "Aurora Rally",
  ],
  [
    "Blue Surge",
    2,
    "High Tide",
    "Whirlpool",
    "Shipwreck",
    "Black Current",
    "Breaker Cup",
  ],
  [
    "Jade Garden",
    6,
    "Peacock Path",
    "Eyes of Jade",
    "Thorn Maze",
    "The Bloom",
    "Orchid Chase",
  ],
  [
    "Citrus Skies",
    7,
    "Low Gravity",
    "Eclipse",
    "Star Harvest",
    "Orbital Rings",
    "Comet Cup",
  ],
  [
    "Ember Rift",
    3,
    "Firebreak",
    "The Last Nest",
    "Cinder Gates",
    "Dragonfall",
    "Phoenix Grand Prix",
  ],
];
const durations = [60, 90, 105, 120, 75],
  totalStages = 40,
  medalNames = ["1st", "2nd", "3rd"];
function route(index) {
  const world = Math.floor(index / 5),
    slot = index % 5,
    chapter = chapters[world],
    race = slot === 4;
  const tasks = [
    ["lights", "lights", 40 + world * 5, "Follow the gold trail"],
    [
      "rings",
      "rings",
      5 + Math.floor(world / 2),
      "Fly through turquoise rings",
    ],
    [
      "rescues",
      "rescues",
      4 + Math.floor(world / 3),
      "Rescue the little fliers",
    ],
    ["breaks", "smashes", 3 + Math.floor(world / 2), "Dash through ink"],
  ];
  const [key, unitName, target, hint] = race
    ? ["place", "place", 1, "Race for first place"]
    : tasks[world === 7 ? [0, 2, 1, 3][slot] : (slot + world) % 4];
  return {
    index,
    world,
    slot,
    theme: chapter[1],
    name: chapter[slot + 2],
    end: durations[slot],
    difficulty: index / 39,
    race,
    key,
    unitName,
    target,
    hint,
  };
}
function duration(s) {
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
function tripPanel() {
  return (
    '<div class="modes"><button id="longMode">Adventure · 60 min</button><button id="quickMode">Quick play</button></div>' +
    '<section id="chapter"><div class="chapter-nav"><button id="prior" aria-label="Previous world">' +
    icon("back") +
    '</button><div><small id="chapterCount"></small><h3 id="worldName"></h3></div><button id="later" aria-label="Next world">' +
    icon("next") +
    '</button></div><div id="stages"></div></section>'
  );
}
function panorama(el, m) {
  el.style.backgroundImage =
    "url(assets/" + (m.theme >= 4 ? "lands" : "worlds") + ".webp)";
  el.style.backgroundPosition = "center " + ((m.theme % 4) * 100) / 3 + "%";
}
function refreshTrip(refresh) {
  $("longMode").setAttribute("aria-pressed", adventure);
  $("quickMode").setAttribute("aria-pressed", !adventure);
  $("chapter").hidden = !adventure;
  $("quickMaps").hidden = adventure;
  $("longMode").onclick = () => {
    adventure = true;
    refresh();
  };
  $("quickMode").onclick = () => {
    adventure = false;
    refresh();
  };
  $("go").innerHTML = icon("play") + "Take flight";
  $("controls").textContent =
    "Mouse, drag or ↑ ↓ to steer · Click, Space or Dash to burst";
  if (!adventure) return;
  const m = route(stopIndex);
  $("chapterCount").textContent =
    "World " + (m.world + 1) + " / 8   ·   " + save.next + "/40 complete";
  $("worldName").textContent = chapters[m.world][0];
  $("prior").disabled = m.world === 0;
  $("later").disabled = m.world === 7 || (m.world + 1) * 5 > save.next;
  $("prior").onclick = () => {
    stopIndex = m.world * 5 - 1;
    refresh();
  };
  $("later").onclick = () => {
    stopIndex = Math.min((m.world + 2) * 5 - 1, save.next);
    refresh();
  };
  const bar = $("stages");
  panorama(bar, m);
  bar.replaceChildren();
  for (let i = m.world * 5; i < m.world * 5 + 5; i++) {
    const btn = document.createElement("button");
    btn.disabled = i > save.next;
    btn.setAttribute("aria-label", "Stage " + (i + 1) + " " + route(i).name);
    btn.setAttribute("aria-pressed", i === stopIndex);
    btn.innerHTML = btn.disabled ? icon("lock") : String(i + 1);
    if (i % 5 === 4) btn.className = "race-stop";
    if (save.badges[i]) btn.classList.add("medal");
    btn.onclick = () => {
      stopIndex = i;
      refresh();
      play("spark");
    };
    bar.append(btn);
  }
  const best = save.tripScores[stopIndex];
  if (m.race)
    $("perk").textContent = [
      "Dash recharges in just 2.4 seconds.",
      "Wider reach for gold rings.",
      "Recover twice as fast after hitting ink.",
    ][hero];
  $("detail").textContent =
    m.name + " · " + duration(m.end) + (best ? " · Best " + number(best) : "");
  $("controls").textContent = m.race
    ? "Bonus race · Steer ↔ through gold rings. Dash past ink."
    : m.index === 0
      ? "Drag or use ↑ ↓ to steer · Collect 40 lights for a star"
      : m.hint + " · Bonus for " + m.target + " " + m.unitName;
  $("go").innerHTML =
    icon("play") +
    (m.race
      ? "Start race"
      : stopIndex === save.next && stopIndex
        ? "Continue"
        : "Take flight");
}
function finishTrip() {
  const g = run,
    m = g.mission,
    last = m.index === totalStages - 1;
  const bonus = m.race ? g.place === 1 : g[m.key] >= m.target;
  const award = m.race ? [5000, 3000, 1500][g.place - 1] : bonus ? 2500 : 0;
  g.score += award;
  save.tripScores[m.index] = Math.max(save.tripScores[m.index] || 0, g.score);
  if (bonus) save.badges[m.index] = true;
  save.next = Math.max(save.next, m.index + 1);
  persist();
  play("spark");
  const next = last ? null : route(m.index + 1);
  const note = m.race
    ? medalNames[g.place - 1] + " place · " + Math.floor(g.distance) + " m"
    : g[m.key] + " / " + m.target + " " + m.unitName;
  const summary = last
    ? "All 40 stages complete · " +
      number(save.tripScores.reduce((a, b) => a + b, 0)) +
      " points"
    : "Up next · " +
      next.name +
      (next.race ? " · Bonus race" : " · " + next.hint);
  modal(
    "win",
    last ? "Skies restored!" : m.race ? "Race complete" : "Flight complete",
    '<div class="panorama" id="view"></div><p>' +
      m.name +
      " · " +
      note +
      (award ? " · +" + number(award) : "") +
      "</p>" +
      '<div class="stats"><span><b>' +
      number(g.score) +
      "</b><small>Score</small></span><span><b>" +
      save.next +
      "/40</b><small>Stages</small></span><span><b>" +
      save.badges.filter(Boolean).length +
      "</b><small>Gold stars</small></span></div>" +
      '<p class="sub">' +
      summary +
      "</p>" +
      primary(last ? "World map" : next.race ? "Start race" : "Next flight") +
      '<div class="actions"><button id="replay">Replay</button><button id="select">Change flier</button><button id="exit">Menu</button></div>',
  );
  panorama($("view"), m);
  $("go").onclick = () => {
    if (last) {
      stopIndex = 0;
      choose();
    } else {
      stopIndex++;
      startGame();
    }
  };
  $("replay").onclick = startGame;
  $("select").onclick = () => {
    if (!last) stopIndex++;
    choose();
  };
  $("exit").onclick = home;
}
function addObjectives(things, m, lane, add) {
  const count = { rings: 12, rescues: 9, breaks: 10, lights: 0 }[m.key];
  for (let i = 0; i < count; i++) {
    const t = ((i + 1) * m.end) / (count + 1),
      center = lane(t);
    const offset = (i % 3 === 0 ? 0 : center > 320 ? -1 : 1) * 68;
    for (let j = things.length - 1; j >= 0; j--) {
      const a = things[j];
      if (Math.abs(a.t - t) < 0.53 && (a.kind === "ink" || a.kind === "light"))
        things.splice(j, 1);
    }
    if (m.key === "breaks")
      add("ink", t, center + (center > 320 ? -112 : 112), 42);
    else add(m.key === "rings" ? "ring" : "friend", t, center + offset, 26);
  }
}
function checkpoint(g) {
  const split = Math.floor(g.t / 30);
  if (split === 0 || split === g.split || g.end - g.t < 14) return;
  g.split = split;
  restartPoint = JSON.stringify({
    ...g,
    particles: [],
    waves: [],
    tags: [],
    tail: [],
  });
}
function retryTrip() {
  run = JSON.parse(restartPoint);
  run.hp = hero === 2 ? 4 : 3;
  run.combo = 0;
  run.cool = 0;
  run.hurt = 2;
  run.dash = 0;
  run.vy = 0;
  setMode("flight");
  charge();
}
