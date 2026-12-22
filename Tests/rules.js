const assert = require("node:assert/strict"),
  Night = require("../web/night.js");
let seed = 282170;
Math.random = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
function make(count, bot = false) {
  let n = new Night();
  for (let i = 0; i < count; i++) n.add("Guest " + i, "01211011", bot);
  n.start(count, true);
  n.advance();
  n.advance();
  return n;
}
function go(n, i, k) {
  n.p[i].x = n.sx[k];
  n.p[i].z = n.sz[k];
  assert.equal(n.near(i), k);
}
for (let j = 0; j < 900; j++) {
  let n = make(4 + (j % 9)),
    { t, killer: m, ghost: h } = n,
    l = n.ids.find((i) => i !== m && i !== h);
  for (let k of n.stations) go(n, l, k);
  assert.ok(n.view(l).t.cards.every((c) => !c.mask));
  assert.equal(
    t.cards.reduce((v, c) => v & c.mask, -1),
    1 << m,
  );
  for (let c of t.cards) c.found = true;
  let k = j % t.cards.length;
  go(n, m, k);
  n.act(m, "alter");
  assert.ok(n.s[m].planted && n.proof(m).length >= n.need);
  go(n, l, k);
  n.act(l, "use");
  assert.equal(t.cards[k].mask, n.real[k]);
  n.advance();
  n.act(l, "vote", m);
  n.act(l, "vote", l);
  n.advance();
  assert.equal(t.held, m);
}
console.log(
  "900 cases, masks, station coverage, forgery, verification and votes passed.",
);
for (let mode = 0; mode < 5; mode++) {
  let n = make(4),
    { t, killer: m, ghost: h } = n,
    l = n.ids.find((i) => i !== m && i !== h);
  let messages = t.log.length;
  n.act(h, "chat", 0, "hidden");
  assert.equal(messages, t.log.length);
  if (mode < 2) {
    for (let k = 0; k < 3; k++) {
      go(n, h, k);
      n.act(h, "use");
      n.tick(6.1);
    }
    go(n, h, 0);
    go(n, m, 0);
    n.act(h, "strike", m);
    assert.equal(t.justice, false);
    n.s[h].revenge = 0;
    n.act(h, "strike", m);
    assert.ok(t.justice);
  } else if (mode === 2) {
    for (let k = 12; k <= 16; k++) {
      go(n, l, k);
      n.act(l, "use");
      n.tick(1);
    }
    n.tick(10);
    assert.ok(t.banished);
  } else if (mode === 3) {
    for (let c of t.cards) c.found = true;
    n.advance();
    n.act(l, "vote", m);
  }
  while (t.phase < 5) n.advance();
  let captain = mode === 2 ? m : l;
  go(n, captain, 17);
  n.act(captain, "use");
  assert.ok(!n.p[captain].aboard);
  if (mode !== 1 && mode !== 4) {
    for (let k = 9; k < 12; k++) {
      n.tick(1);
      go(n, captain, k);
      n.act(captain, "use");
    }
    n.tick(1);
    go(n, captain, 17);
    n.act(captain, "use");
    assert.ok(n.p[captain].aboard);
  }
  n.advance();
  assert.equal(
    t.result.split(" ")[0],
    ["Shared", "True", "Murderer", "Justice", "Doomed"][mode],
  );
}
console.log("Five outcomes passed");
console.log("Seats   Justice   Murderer   Shared   True   Doomed");
for (let count of [4, 5, 6, 8, 9, 12]) {
  let stats = [0, 0, 0, 0, 0];
  for (let j = 0; j < 80; j++) {
    let n = new Night();
    n.add("Host", "02110001", true);
    n.start(count, true);
    for (let i = 0; i < 3000 && n.t.phase < 6; i++) n.tick(0.2);
    assert.equal(n.t.phase, 6);
    stats[
      ["Justice", "Murderer", "Shared", "True", "Doomed"].indexOf(
        n.t.result.split(" ")[0],
      )
    ]++;
  }
  console.log(count, ...stats);
}
