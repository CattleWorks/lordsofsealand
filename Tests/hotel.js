const assert = require("node:assert/strict"),
  Night = require("../web/night.js");
let n = new Night();
for (let j = 0; j < 12; j++) n.add("Guest", "");
n.start(12, true);
n.advance();
n.advance();
const h = n.ghost,
  m = n.killer,
  l = n.ids.find((j) => j !== h && j !== m),
  a = n.p[l];
for (let k of n.stations)
  for (let j of n.stations) {
    a.x = n.sx[j];
    a.z = n.sz[j];
    for (let step = 0; step < 300 && n.dist(l, k) > 1.2; step++)
      n.navigate(l, n.sx[k], n.sz[k], 0.05);
    assert.ok(n.dist(l, k) <= 1.2, "Route " + j + " to " + k);
  }
a.x = 5;
a.z = 0;
for (let i = 0; i < 12; i++) n.move(l, 0, 1, 0.1);
assert.equal(a.z, 2);
n.act(l, "lift", 1);
assert.equal(a.z, 2);
a.x = 0;
a.z = 0;
n.act(l, "lift", 2);
assert.equal(a.z, 80);
n.act(l, "fault", 23);
assert.ok(!n.t.fault);
n.act(m, "fault", 23);
assert.equal(n.t.fault, 23);
a.x = n.sx[23];
a.z = n.sz[23];
n.act(l, "use");
assert.equal(n.t.dark, 0);
n.act(m, "fault", 9);
assert.ok(!n.t.fault);
n.s[m].cool = 0;
n.act(m, "fault", 9);
assert.equal(n.t.jam, 35);
a.x = n.sx[9];
a.z = n.sz[9];
n.s[l].wait = 0;
n.act(l, "use");
assert.equal(n.t.jam, 0);
let ghost = n.p[h];
ghost.x = 5;
ghost.z = 0;
a.x = 6;
a.z = 0;
n.move(l, 1, 0, 0.05);
n.act(h, "pulse");
assert.ok(n.view(h).me.ripples.includes(l));
assert.equal(n.view(l).t.p[h].x, 0);
n.act(h, "slip");
assert.equal(n.view(l).t.p[h].x, 5);
n.move(h, 0, 1, 0.2);
assert.ok(ghost.z > 2);
let k = n.s[l].itinerary;
a.x = n.sx[k];
a.z = n.sz[k];
n.s[l].wait = 0;
n.act(l, "use");
assert.ok(a.perk);
n.act(l, "sprint");
assert.ok(!a.perk && a.boost > 0);
console.log(
  "576 routes, doorway collision, lift, sabotage, repair, stalking, exposure and sprint passed",
);
