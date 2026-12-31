// Run with `node test.js`. Tests how snakes start, with the real rules and without a server.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const { default: game } = await import("data:text/javascript," + encodeURIComponent(readFileSync(new URL("server.js", import.meta.url), "utf8")));
let seed = 5;
const ctx = { reject(reason) { throw new Error(reason); }, random: () => (seed = seed * 16807 % 2147483647) / 2147483647 };
const ann = { id: "a", name: "Ann" }, bob = { id: "b", name: "Bob" };
const tick = (state, n = 1) => { while (n--) game.onTick(state, 100, ctx); };
const begin = (...players) => { const state = game.setup(ctx); for (const p of players) game.onJoin(state, p, ctx); return state; };
const row = (x, y, dir) => Array.from({ length: 4 }, (_, n) => y * 48 + x - (dir === 1 ? n : -n));

// It waits, then sets off by itself after five seconds.
let state = begin(ann), snake = state.snakes.a, head = snake.body[0];
tick(state, 50);
assert.equal(snake.body[0], head);
tick(state);
assert.notEqual(snake.body[0], head);

// The first turn sets it off at once: 20 steps in the first 4 seconds, then 10 a second.
state = begin(ann); snake = state.snakes.a;
Object.assign(snake, { body: row(6, 5, 1), dir: 1 });
game.onMessage(state, ann, { dir: 1 }, ctx);
tick(state);
assert.equal(snake.body[0], 5 * 48 + 7);
tick(state, 38);
assert.equal(snake.body[0], 5 * 48 + 26);
tick(state, 10);
assert.equal(snake.body[0], 5 * 48 + 36);

// It may turn right round first.
state = begin(ann); snake = state.snakes.a;
Object.assign(snake, { body: row(20, 5, 1), dir: 1 });
game.onMessage(state, ann, { dir: 3 }, ctx);
tick(state);
assert.equal(snake.body[0], 5 * 48 + 16);

// Others pass through a snake that waits, and it dies only once it is solid.
state = begin(ann, bob); snake = state.snakes.a;
const other = state.snakes.b;
Object.assign(snake, { body: row(20, 5, 1), dir: 1 });
Object.assign(other, { body: row(12, 5, 1), dir: 1, wait: 0, slow: 0, ghost: false });
tick(state, 6);
assert.ok(snake.body.length && other.body.length && snake.ghost);
game.onMessage(state, ann, { dir: 2 }, ctx);
tick(state, 20);
assert.ok(snake.body.length && other.body.length);
assert.equal(snake.ghost, false, "Clear of the other, so solid");
Object.assign(snake, { body: row(20, 20, 1), dir: 1, slow: 0 });
Object.assign(other, { body: row(24, 20, 1), dir: 1, slow: 5, half: false }); // Slow, and in the way
tick(state);
assert.equal(snake.body.length, 0);
assert.equal(snake.by, "b");
assert.equal(snake.slow, 10, "A shorter slow start after that");
tick(state, 26);
assert.ok(snake.body.length && snake.wait > 0 && snake.ghost, "It is back, and waits again");
console.log("ok");
