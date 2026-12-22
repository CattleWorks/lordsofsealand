import assert from "node:assert/strict";
const [master, pin] = process.argv[2].split("-");
const url = "http://127.0.0.1:47831/";
const post = async (body) => {
  let r = await fetch(url, {
    method: "POST",
    headers: { "X-Tender": "1" },
    body: JSON.stringify(body),
  });
  assert.equal(r.status, 200);
  return r.json();
};
assert.match(await (await fetch(url)).text(), /Lords of Sealand/);
assert.ok((await post({ pin: "wrong" })).error);
let players = [];
for (let i = 0; i < 4; i++) {
  let v = await post({
    pin: i ? pin : master,
    name: "Player" + i,
    look: "01010101",
  });
  assert.equal(v.id, i);
  players.push(v.token);
}
const action = (op, j = 0, i = 0) => post({ token: players[i], op, j });
await action("start", 4);
await action("next");
let roles = await Promise.all(players.map((token) => post({ token })));
assert.deepEqual(roles.map((r) => r.me.role).sort(), [
  "Ghost",
  "Lord",
  "Lord",
  "Murderer",
]);
assert.ok(roles.every((v) => v.t.ghost === -1 && !("killer" in v.t)));
await action(
  "focus",
  1,
  roles.findIndex((r) => r.me.role === "Ghost"),
);
let game = await action("next");
assert.ok(game.t.cards.every((c) => !c.mask));
await action("next");
await action("next");
let end = await action("next");
assert.equal(end.t.phase, 6);
assert.equal((await action("again")).t.phase, 0);
console.log(
  "Four clients passed, roles masked, full phase cycle and rematch OK",
);
