"use strict";
const COLOURS = ["#b8e04a", "#ff6f59", "#5cc8ff", "#ffd23f", "#c792ff", "#4be0b0", "#ff9ad5", "#ff9f40", "#8aa8ff", "#e8f1a0", "#f25f8b", "#7be36c", "#64e3ea", "#e0b08a", "#d7d7f5", "#ffb3a7"];
const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const canvas = el("pit"), pen = canvas.getContext("2d");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
let view = null, me = null;
const steps = new Map(); // When each snake last moved, and how long that step takes

// --- Drawing. Each snake slides from where it was towards where it is, so its steps look smooth. ---
function frame(now) {
  requestAnimationFrame(frame);
  if (!view) return;
  const wide = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2));
  if (canvas.width !== wide) { canvas.width = wide; canvas.height = Math.round(wide * view.h / view.w); }
  const u = canvas.width / view.w;
  const spot = (cell) => [((cell % view.w) + .5) * u, (Math.floor(cell / view.w) + .5) * u];

  pen.fillStyle = "#3b2115";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.fillStyle = "#42261a";
  for (let y = 0; y < view.h; y++) for (let x = y % 2; x < view.w; x += 2) pen.fillRect(x * u, y * u, u, u);

  for (const cell of view.food) {
    const [x, y] = spot(cell);
    pen.fillStyle = "#ffefe0";
    pen.beginPath(); pen.arc(x, y, u * .3, 0, 7); pen.fill();
    pen.fillStyle = "#ff6f59";
    pen.beginPath(); pen.arc(x, y, u * .19, 0, 7); pen.fill();
  }

  pen.lineCap = pen.lineJoin = "round";
  for (const snake of view.snakes) {
    if (!snake.body.length) continue;
    const step = steps.get(snake.id), part = still || !step ? 1 : Math.max(0, Math.min(1, (now - step.since) / step.pace));
    pen.globalAlpha = snake.ghost ? .55 : 1;
    const points = snake.body.map(spot), [dx, dy] = STEP[snake.dir];
    const head = points[0], neck = points[1] ?? head, tail = points.at(-1), before = points.at(-2) ?? tail;
    const from = [neck[0] + (head[0] - neck[0]) * part, neck[1] + (head[1] - neck[1]) * part];
    // The tail has already left its last place, so draw it catching up.
    const end = [tail[0] + (tail[0] - before[0]) * (1 - part), tail[1] + (tail[1] - before[1]) * (1 - part)];
    const path = new Path2D();
    path.moveTo(...from);
    for (const p of points.slice(1)) path.lineTo(...p);
    path.lineTo(...end);
    pen.strokeStyle = "#1c0f09"; pen.lineWidth = u * .98; pen.stroke(path);
    pen.strokeStyle = COLOURS[snake.colour % 16]; pen.lineWidth = u * .74; pen.stroke(path);
    for (const side of [-1, 1]) {
      const x = from[0] + dx * u * .12 - dy * side * u * .2, y = from[1] + dy * u * .12 + dx * side * u * .2;
      pen.fillStyle = "#fff"; pen.beginPath(); pen.arc(x, y, u * .16, 0, 7); pen.fill();
      pen.fillStyle = "#1c0f09"; pen.beginPath(); pen.arc(x + dx * u * .06, y + dy * u * .06, u * .09, 0, 7); pen.fill();
    }
    pen.globalAlpha = 1;
    pen.font = `700 ${Math.max(11, u * .8)}px "Trebuchet MS", sans-serif`;
    pen.textAlign = "center";
    pen.fillStyle = "#fbe9d8";
    pen.fillText(snake.id === me ? "You" : snake.name, Math.min(canvas.width - u * 2, Math.max(u * 2, from[0])), from[1] < u * 2 ? from[1] + u * 1.7 : from[1] - u * .9);
  }
}

function render(m) {
  for (const snake of m.view.snakes) {
    const was = view?.snakes.find((s) => s.id === snake.id);
    if (!was?.body.length || !snake.body.length || snake.waiting) steps.delete(snake.id); // It has just appeared, so there is nothing to slide from.
    else if (was.body[0] !== snake.body[0]) steps.set(snake.id, { since: performance.now(), pace: snake.pace });
  }
  view = m.view; me = m.me;
  const mine = view.snakes.find((s) => s.id === me), by = mine?.by && view.snakes.find((s) => s.id === mine.by);
  const text = mine?.waiting ? "Swipe or press an arrow to go" : !mine || mine.body.length ? "" : by ? `You ran into ${by.name}` : "Ouch! Back in a moment";
  if (el("message").textContent !== text) el("message").textContent = text;
  el("record").textContent = view.record ? `Longest: ${view.record.name}, ${view.record.length}` : "";
}

// --- Steering ---
const steer = (dir) => { if (Room.live) Room.move({ dir }); };
const KEYS = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, KeyW: 0, KeyD: 1, KeyS: 2, KeyA: 3 };
addEventListener("keydown", (e) => {
  const dir = KEYS[e.code];
  if (dir === undefined || e.metaKey || e.ctrlKey || e.altKey || e.target.tagName === "INPUT") return;
  e.preventDefault();
  if (!e.repeat) steer(dir);
});
for (const button of document.querySelectorAll("[data-dir]")) {
  button.onpointerdown = (e) => { e.preventDefault(); steer(Number(button.dataset.dir)); };
  button.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") steer(Number(button.dataset.dir)); };
}
let start = null;
canvas.onpointerdown = (e) => { start = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); canvas.focus(); };
canvas.onpointermove = (e) => {
  if (!start) return;
  const dx = e.clientX - start[0], dy = e.clientY - start[1];
  if (Math.hypot(dx, dy) < 22) return;
  steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
  start = [e.clientX, e.clientY]; // So one long swipe can turn more than once
};
canvas.onpointerup = canvas.onpointercancel = () => { start = null; };

requestAnimationFrame(frame);
Room.start({ min: 1, render, colour: (id, m) => COLOURS[m.view.snakes.find((s) => s.id === id)?.colour % 16] });
