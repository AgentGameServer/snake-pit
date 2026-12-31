// Snake Pit. Up to 16 snakes in one pit. Eat to grow, and do not hit anyone. It never ends: join and leave at any time.

const W = 48, H = 32;
const START = 4, MAX_LENGTH = 160, RESPAWN_MS = 2500, FOOD = 14, MAX_FOOD = 160;
// A new snake waits for its first turn, then takes some slow steps, each two ticks long.
const WAIT_MS = 5000, SLOW_FIRST = 20, SLOW_AGAIN = 10;
const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // up, right, down, left

const at = (x, y) => y * W + x;

function spawn(state, snake, ctx) {
  const taken = new Set(Object.values(state.snakes).flatMap((s) => s.body));
  let best = null;
  const heads = Object.values(state.snakes).filter((s) => s.body.length).map((s) => s.body[0]);
  // Try some places and take the one furthest from the other heads.
  for (let i = 0; i < 10; i++) {
    const x = 6 + Math.floor(ctx.random() * (W - 12)), y = 4 + Math.floor(ctx.random() * (H - 8));
    const dir = x < W / 2 ? 1 : 3;
    const body = Array.from({ length: START }, (_, n) => at(x - STEP[dir][0] * n, y));
    if (body.some((c) => taken.has(c))) continue;
    let space = W;
    for (const c of heads) space = Math.min(space, Math.abs((c % W) - x) + Math.abs(Math.floor(c / W) - y));
    if (!best || space > best.space) best = { space, body, dir };
  }
  if (!best) return; // The pit is full. Try again with the next tick.
  Object.assign(snake, { body: best.body, dir: best.dir, turns: [], grow: 0, deadFor: null, wait: WAIT_MS, ghost: true, half: true });
}

function feed(state, ctx) {
  if (state.food.length >= FOOD) return;
  const taken = new Set([...state.food, ...Object.values(state.snakes).flatMap((s) => s.body)]);
  for (let i = 0; i < 20 && state.food.length < FOOD; i++) {
    const cell = Math.floor(ctx.random() * W * H);
    if (!taken.has(cell)) { state.food.push(cell); taken.add(cell); }
  }
}

export default {
  api: 1,
  players: { min: 1, max: 16 },
  tickRate: 10,

  setup(ctx) {
    const state = { snakes: {}, food: [], record: null, tick: 0 };
    feed(state, ctx);
    return state;
  },

  onJoin(state, player, ctx) {
    if (state.snakes[player.id]) return;
    const used = Object.values(state.snakes).map((s) => s.colour);
    let colour = 0;
    while (used.includes(colour)) colour++;
    const snake = { name: player.name, colour, body: [], dir: 1, turns: [], grow: 0, deadFor: null, best: 0, by: null, wait: 0, slow: SLOW_FIRST, half: true, ghost: true };
    state.snakes[player.id] = snake;
    spawn(state, snake, ctx);
  },

  onLeave(state, player) {
    delete state.snakes[player.id];
  },

  onMessage(state, player, msg, ctx) {
    const snake = state.snakes[player.id];
    const dir = msg && msg.dir;
    if (!snake) ctx.reject("You are not in the pit");
    if (!Number.isInteger(dir) || dir < 0 || dir > 3) ctx.reject("Unknown direction");
    if (!snake.body.length) return;
    if (snake.wait > 0) { // The first turn sets it off, and it may turn right round.
      snake.wait = 0;
      if (dir === (snake.dir + 2) % 4) { snake.body.reverse(); snake.dir = dir; }
    }
    // Two turns can wait, so a quick U-turn works.
    const last = snake.turns.length ? snake.turns[snake.turns.length - 1] : snake.dir;
    if (dir % 2 !== last % 2 && snake.turns.length < 2) snake.turns.push(dir);
  },

  onTick(state, dt, ctx) {
    state.tick += 1;
    const all = Object.entries(state.snakes);
    const moving = all.filter(([, s]) => {
      if (!s.body.length) return false;
      if (s.wait > 0) { s.wait -= dt; return false; }
      if (!(s.slow > 0)) return true;
      s.half = !s.half;
      if (s.half) return false;
      s.slow -= 1;
      return true;
    });
    const food = new Set(state.food);

    for (const [, snake] of moving) {
      if (snake.turns.length) snake.dir = snake.turns.shift();
      const head = snake.body[0], x = (head % W) + STEP[snake.dir][0], y = Math.floor(head / W) + STEP[snake.dir][1];
      snake.next = x < 0 || y < 0 || x >= W || y >= H ? -1 : at(x, y);
      if (food.has(snake.next)) snake.grow += 1;
      if (snake.grow > 0 && snake.body.length < MAX_LENGTH) snake.grow -= 1;
      else { snake.body.pop(); snake.grow = Math.min(snake.grow, 1); }
    }

    // Everyone has moved their tail, so now see whose head runs into something.
    const owner = new Map();
    for (const [id, snake] of all) if (!snake.ghost) for (const cell of snake.body) owner.set(cell, id);
    const heads = new Map();
    for (const [, snake] of moving) if (!snake.ghost) heads.set(snake.next, (heads.get(snake.next) || 0) + 1);
    const dead = [];
    for (const [id, snake] of moving) {
      if (snake.next !== -1 && snake.ghost) continue;
      if (snake.next !== -1 && !owner.has(snake.next) && heads.get(snake.next) === 1) continue;
      const by = owner.get(snake.next);
      dead.push(snake);
      snake.by = by && by !== id ? by : null;
    }
    for (const [, snake] of moving) {
      if (!dead.includes(snake)) {
        snake.body.unshift(snake.next);
        food.delete(snake.next);
        snake.best = Math.max(snake.best, snake.body.length);
        if (snake.best > START && (!state.record || snake.best > state.record.length)) state.record = { name: snake.name, length: snake.best };
      }
      delete snake.next;
    }
    for (const snake of dead) {
      // Every other piece becomes food.
      snake.body.forEach((cell, i) => { if (i % 2 === 0 && food.size < MAX_FOOD) food.add(cell); });
      Object.assign(snake, { body: [], turns: [], grow: 0, deadFor: 0, slow: SLOW_AGAIN });
    }
    // Snakes pass through a new one until it has set off and is clear of the others, or its slow steps are over.
    for (const [, snake] of moving) {
      if (!snake.ghost) continue;
      const others = new Set(all.flatMap(([, s]) => (s === snake ? [] : s.body)));
      if (!(snake.slow > 0) || !snake.body.some((cell) => others.has(cell))) snake.ghost = false;
    }
    state.food = [...food];

    for (const [, snake] of all) {
      if (snake.body.length) continue;
      snake.deadFor = (snake.deadFor || 0) + dt;
      if (snake.deadFor >= RESPAWN_MS) spawn(state, snake, ctx);
    }
    feed(state, ctx);
  },

  view(state) {
    return {
      w: W, h: H, tick: state.tick, food: state.food, record: state.record,
      snakes: Object.entries(state.snakes).map(([id, s]) => ({ id, name: s.name, colour: s.colour, body: s.body, dir: s.dir, best: s.best, by: s.by, waiting: s.wait > 0, ghost: !!s.ghost, pace: s.slow > 0 ? 200 : 100 })),
    };
  },
};
