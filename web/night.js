/* Shared, authoritative match rules. No DOM or Node dependencies. */
const Sealand = (() => {
  const sites = [
    "Salt trail",
    "Key reader",
    "Cold mirror",
    "Fibre loom",
    "Lift log",
    "Spirit well",
    "Badge clasp",
    "Photo log",
    "Echo glass",
    "Beacon",
    "Sea gate",
    "Ladder",
    "Keepsake",
    "Royal bell",
    "Salt I",
    "Salt II",
    "Salt III",
    "Tender",
    "Photo booth",
    "Service lift",
    "Palace PA",
    "Crane",
    "Confetti",
    "Generator",
  ];
  const weapons = ["Coronation spoon", "Crystal decanter", "Golden sceptre"],
    routes = ["Port stairs", "Service lift", "Starboard stairs"];
  const range = (n) => Array.from({ length: n }, (_, i) => i),
    clean = (s, n) =>
      String(s ?? "")
        .replace(/[^\p{L}\p{N} .,!?_'-]/gu, "")
        .slice(0, n),
    clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
    bit = (i) => 1 << i;
  const roll = (n) => Math.floor(Math.random() * n),
    choose = (xs) => xs[roll(xs.length)];
  function shuffle(xs) {
    for (let i = xs.length - 1; i > 0; i--) {
      let j = roll(i + 1);
      [xs[i], xs[j]] = [xs[j], xs[i]];
    }
    return xs;
  }
  class Night {
    constructor() {
      this.p = [];
      this.s = [];
      this.keys = [];
      this.sockets = [];
      this.focus = -1;
      this.ghost = -1;
      this.killer = -1;
      this.age = 0;
      this.brain = 0;
      this.speed = 1;
      this.history = [];
      this.strikes = 0;
      this.t = {
        p: this.p,
        phase: 0,
        time: 0,
        log: [],
        cards: [],
        ghost: -1,
        held: -1,
        ward: 0,
        repairs: 0,
        seal: 0,
        wrath: 0,
        justice: false,
        banished: false,
        jam: 0,
        dark: 0,
        burst: 0,
        bell: 0,
        result: "",
      };
      this.map();
    }
    map() {
      this.need = this.p.length < 6 ? 3 : this.p.length < 9 ? 4 : 5;
      this.top = 8 + this.need * 3;
      this.sx = [
        -12, 12, -5, 5, -12, 12, -7, 0, 7, 0, 12, -12, 0, 0, -6, 6, 12, 0, 6,
        -6, -12, -6, 6, 12,
      ];
      this.sz = [
        0,
        7,
        7,
        0,
        4,
        0,
        this.top - 1,
        this.top - 1,
        this.top - 1,
        14,
        -7,
        -7,
        0,
        10,
        -7,
        -7,
        14,
        -10,
        14,
        14,
        14,
        4,
        4,
        10,
      ];
      if (this.need >= 4) {
        this.sx.splice(3, 3, -9, 0, 9);
        this.sz.splice(3, 3, 18, 18, 18);
      }
      this.stations = range(24).filter(
        (k) => k >= 9 || k < Math.min(9, this.need * 2),
      );
    }
    add(name, look, bot = false) {
      let i = this.p.length;
      if (i >= 12 || this.t.phase !== 0) throw Error("Sailing closed");
      this.p.push({
        name: clean(name, 18) || "Guest " + (101 + i),
        look: /^[0-5][0-5][0-2][0-3][0-5][01][01][0-2]$/.test(look)
          ? look
          : "02110001",
        bot,
        x: ((i % 4) - 1.5) * 2,
        z: -6 + Math.floor(i / 4) * 2,
        bag: 0,
        score: 0,
        noise: 0,
        vote: -1,
        shine: 0,
        talk: 0,
        stun: 0,
        dead: false,
        aboard: false,
      });
      this.s.push({
        role: "",
        memory: "",
        tip: "",
        story: "",
        shards: 0,
        charges: 0,
        kills: 0,
        cool: 0,
        revenge: 0,
        planted: false,
        strikesLeft: 0,
        haunts: 0,
        seen: 0,
        warder: false,
        wait: 0,
        radio: 0,
        goal: 0,
        known: -1,
        lead: -1,
        voices: [],
        timeout: 10,
        x: 0,
        z: 0,
      });
      this.map();
      return i;
    }
    say(msg) {
      this.t.log.push(msg);
      if (this.t.log.length > 5) this.t.log.shift();
    }
    get ids() {
      return range(this.p.length);
    }
    spirit(i) {
      return this.t.phase >= 3 && (this.p[i].dead || i === this.ghost);
    }
    alive(i) {
      return !this.spirit(i) && !this.p[i].aboard && this.t.held !== i;
    }
    gap(i, j) {
      return Math.hypot(this.p[i].x - this.p[j].x, this.p[i].z - this.p[j].z);
    }
    dist(i, k) {
      return Math.hypot(this.p[i].x - this.sx[k], this.p[i].z - this.sz[k]);
    }
    near(i) {
      let d = 2.2,
        k = -1;
      for (let j of this.stations) {
        let v = this.dist(i, j);
        if (v < d) {
          d = v;
          k = j;
        }
      }
      return k;
    }
    start(count, quick, practice = "") {
      if (this.t.phase) return;
      while (this.p.length < clamp(count | 0, 4, 12)) {
        let j = this.p.length;
        this.add(
          [
            "Pip",
            "Moss",
            "Dot",
            "Skip",
            "Clam",
            "Jet",
            "Pearl",
            "Reef",
            "Sage",
            "Cal",
            "Bess",
            "Sam",
          ][j],
          "" +
            roll(6) +
            roll(6) +
            roll(3) +
            roll(4) +
            (j % 6) +
            roll(2) +
            roll(2) +
            roll(3),
          true,
        );
      }
      this.speed = quick ? 3 : 1;
      let order = shuffle(this.ids);
      if (practice && this.p.slice(1).every((p) => p.bot)) {
        let role = ["Ghost", "Murderer", "Lord"].indexOf(practice);
        if (role >= 0) {
          let j = order.indexOf(0);
          [order[role], order[j]] = [order[j], order[role]];
        }
      }
      [this.ghost, this.killer] = order;
      this.weapon = roll(3);
      this.route = roll(3);
      this.scene = choose([0, 12, 3]);
      for (let i of this.ids)
        this.s[i].story =
          choose([
            "Food critic",
            "Lost heir",
            "Bird watcher",
            "Tax inspector",
          ]) +
          " • " +
          choose([
            "stole towels",
            "forged a title",
            "fears gulls",
            "sleeps in fins",
          ]) +
          " • Cousin of #" +
          (101 + ((i + 1) % this.p.length)) +
          " • Try " +
          sites[18 + roll(5)];
      this.say(
        "Prince Michael / Welcome to Hotel Sealand. Explore before the storm!",
      );
      this.next(1, 90);
    }
    next(phase, secs) {
      this.age = 0;
      this.t.phase = phase;
      this.t.time = secs / this.speed;
    }
    investigate() {
      let { p, t, ghost: h, killer: m, need: n } = this;
      let pool = shuffle(this.ids.filter((i) => i !== h && i !== m));
      this.real = [];
      t.cards = range(Math.min(9, n * 2)).map((k) => {
        let mask = (bit(p.length) - 1) ^ bit(h);
        for (let j = 0; j < Math.ceil(pool.length / n); j++)
          mask &= ~bit(pool[(k + j * n) % pool.length]);
        if (pool.length > 2 && k >= n)
          mask &= ~bit(pool[(k + 1) % pool.length]);
        this.real.push(mask);
        return {
          mask,
          spot: k,
          found: false,
          checkedOut: false,
          detail: [
            weapons[this.weapon] + " residue",
            routes[this.route] + " entry",
            "Whisper at " + sites[this.scene],
          ][k % 3],
        };
      });
      t.scene = this.scene;
      t.ghost = h;
      p[h].x = this.sx[t.scene];
      p[h].z = this.sz[t.scene];
      this.s[h].revenge = ((n * 120 + 480) * 0.55) / this.speed;
      this.s[h].strikesLeft = n - 2;
      if (this.focus >= 0) this.shard(this.focus);
      this.say(
        "Victim #" + (101 + h) + " at " + sites[t.scene] + ". Search the fort.",
      );
      this.next(3, n * 120 + 480);
    }
    proof(i) {
      let a = this.t.cards
        .filter((c) => c.found && c.mask & bit(i))
        .sort((a, b) => Number(b.checkedOut) - Number(a.checkedOut));
      return new Set(a.map((c) => c.spot % 3)).size >= 2 ? a : [];
    }
    advance() {
      let { t, p, ghost: h, killer: m, s } = this;
      switch (t.phase) {
        case 1:
          this.ids.forEach(
            (i) =>
              (s[i].role = i === m ? "Murderer" : i === h ? "Ghost" : "Lord"),
          );
          this.next(2, 36);
          break;
        case 2:
          this.investigate();
          break;
        case 3:
          s[h].revenge = 0;
          if (!t.justice) {
            this.say("Tribunal / One case each. Ties release everyone.");
            this.next(4, 150);
            break;
          }
          this.next(5, 180);
          this.say("Vengeance confirmed. Board the tender!");
          break;
        case 4: {
          let votes = this.ids
            .map((i) => [i, p.filter((a) => !a.dead && a.vote === i).length])
            .sort((a, b) => b[1] - a[1]);
          if (votes[0][1] > votes[1][1]) t.held = votes[0][0];
          this.say(
            t.held < 0
              ? "No detention."
              : "Detained #" +
                  (101 + t.held) +
                  (t.held === m ? " • Murderer confirmed!" : " • Innocent!"),
          );
          this.next(5, 180);
          this.say("Tender inbound! Repair all three gold stations and board.");
          break;
        }
        case 5: {
          let survivors = p.filter((a, i) => i !== m && i !== h && !a.dead),
            lord = survivors.some((a) => a.aboard);
          let end = p[m].aboard
            ? "Murderer escapes"
            : t.justice && survivors.length
              ? lord
                ? "Shared victory • Ghost & Lords"
                : "True Vengeance • Ghost wins"
              : t.held === m && lord
                ? "Justice • Lords win"
                : "Doomed Sealand • Nobody wins";
          let best = (field) =>
            [...p].sort((a, b) => b[field] - a[field])[0].name;
          t.result =
            end +
            "\n" +
            p[m].name +
            " (#" +
            (101 + m) +
            ") struck #" +
            (101 + h) +
            " at " +
            sites[t.scene] +
            " with " +
            weapons[this.weapon] +
            " • " +
            routes[this.route] +
            "\n" +
            this.history.join("  •  ") +
            "\nVotes   " +
            p
              .map((a, i) =>
                a.vote < 0 ? "" : 101 + i + " → " + (101 + a.vote),
              )
              .filter(Boolean)
              .join("   ") +
            "\nMaster detective   " +
            best("score") +
            "     Hotel menace   " +
            best("noise");
          this.next(6, 0);
          break;
        }
      }
    }
    shard(k) {
      let b = this.s[this.ghost],
        mask = this.real[k];
      b.known &= mask;
      b.shards++;
      b.memory +=
        sites[k] +
        " • " +
        this.ids
          .filter((i) => mask & bit(i))
          .map((i) => 101 + i)
          .join(" ") +
        "\n";
      this.history.push("Echo " + (k + 1));
    }
    move(i, x, z, dt) {
      let a = this.p[i];
      if (
        ![1, 3, 4, 5].includes(this.t.phase) ||
        a.stun > 0 ||
        a.aboard ||
        this.t.held === i
      )
        return;
      let v = (dt * (this.spirit(i) ? 7 : 5)) / Math.max(1, Math.hypot(x, z));
      a.x = clamp(a.x + x * v, -15, 15);
      a.z = clamp(a.z + z * v, -11, this.top);
    }
    act(i, op, j = 0, line = "") {
      let { t, p, s, ghost: h, killer: m, need: n } = this,
        a = p[i],
        b = s[i],
        k = this.near(i),
        q = t.phase,
        id = "#" + (101 + i),
        valid =
          Number.isInteger(j) &&
          j >= 0 &&
          j < p.length &&
          j !== i &&
          !this.spirit(j) &&
          !p[j].aboard;
      if (q === 2) {
        if (Number.isInteger(j) && j >= 0 && j < 3) {
          if (i === m && op === "weapon") this.weapon = j;
          if (i === m && op === "route") this.route = j;
          if (i === h && op === "focus") this.focus = j;
        }
        return;
      }
      if (!q || q === 6 || a.aboard || a.stun > 0) return;
      if (op === "chat" && !this.spirit(i) && b.radio <= 0) {
        b.radio = 1.5;
        let deck =
          a.z < -3 ? "Bay" : a.z < 5 ? "Hotel" : a.z < 16 ? "Ops" : "Fort";
        this.say(
          id +
            " / " +
            deck +
            "   " +
            (t.jam > 0 ? "~ static ~" : clean(line, 80)),
        );
        return;
      }
      if (
        q === 4 &&
        op === "vote" &&
        valid &&
        !this.spirit(i) &&
        a.vote < 0 &&
        this.proof(j).length >= n
      ) {
        a.vote = j;
        this.say(id + " filed a case against #" + (101 + j));
        return;
      }
      if (this.spirit(i)) {
        if (b.cool > 0 || t.justice) return;
        if (a.dead || t.banished) {
          if (op === "use" && k >= 0) {
            this.say("Wisp sighting • " + sites[k]);
            b.cool = 10;
            if (t.cards[k]) t.cards[k].found = true;
          }
          return;
        }
        if (
          op === "strike" &&
          valid &&
          this.gap(i, j) < 3 &&
          b.revenge <= 0 &&
          b.strikesLeft > 0 &&
          b.shards >= n &&
          q !== 4
        ) {
          p[j].dead = true;
          s[j].role = "Wisp";
          b.cool = 60 / this.speed;
          t.justice = j === m;
          b.strikesLeft--;
          if (!t.justice) {
            if (!t.wrath) b.strikesLeft++;
            t.wrath++;
            t.ward |= 28;
          }
          this.say(
            t.justice
              ? "True Vengeance! Secure the tender."
              : "Wrath! #" + (101 + j) + " became a Wisp. Salt anchors lit.",
          );
          return;
        }
        if (op === "haunt" && valid && this.gap(i, j) < 4) {
          p[j].stun = 2;
          t.dark = 3;
          t.jam = 6;
          b.cool = 24 / this.speed;
          if (!(b.seen & bit(j))) {
            b.seen |= bit(j);
            this.shard(
              (b.seen.toString(2).split("1").length - 2) % t.cards.length,
            );
          }
          this.say("A chill grips #" + (101 + j));
          return;
        }
        if (op === "use" && t.cards[k]) {
          if (!t.cards[k].found) this.say("Automatic writing • " + sites[k]);
          t.cards[k].found = true;
          if (!(b.haunts & bit(k))) {
            b.haunts |= bit(k);
            this.shard(k);
            b.cool = 6;
            b.tip = "Memory recovered at " + sites[k];
          } else b.tip = "Already remembered. Find another pink site.";
          return;
        }
        if (op === "use" && k >= 12 && k <= 16 && t.ward & bit(k - 12)) {
          t.ward &= ~bit(k - 12);
          b.cool = 30 / this.speed;
          this.say("Ward disturbed!");
        }
        return;
      }
      if (t.held === i) return;
      if (
        op === "kill" &&
        q === 3 &&
        i === m &&
        valid &&
        this.gap(i, j) < 2.5 &&
        b.cool <= 0 &&
        b.charges > 0 &&
        b.planted
      ) {
        p[j].dead = true;
        s[j].role = "Wisp";
        this.history.push("Victim #" + (101 + j));
        b.kills++;
        b.charges--;
        b.cool = 90 / this.speed;
        this.say("Another victim • #" + (101 + j));
        return;
      }
      if (k < 0) return;
      let c = t.cards[k];
      if (i === m && q === 3 && op === "alter" && b.cool <= 0) {
        if (c && !b.planted && !c.checkedOut) {
          b.planted = true;
          b.tip = "Forged " + sites[k] + ". An inspection can expose it.";
          c.mask ^= bit(m);
          c.mask |= bit(
            this.ids.find((l) => l !== m && l !== h && !(c.mask & bit(l))),
          );
          c.found = true;
          this.history.push("Forged " + sites[k]);
          b.cool = 15;
          for (let guest of s) guest.lead = k;
        } else if (k >= 9 && k <= 11 && t.repairs & bit(k - 9)) {
          t.repairs &= ~bit(k - 9);
          b.charges = Math.min(n - 3 - b.kills, b.charges + 1);
          t.dark = 5;
          t.jam = 10;
          b.cool = 60 / this.speed;
          this.say("Fault • " + sites[k]);
          b.tip = "Sabotage complete.";
        } else b.tip = "Choose an unverified clue or a working repair.";
        return;
      }
      if (op !== "use" || b.wait > 0) return;
      b.wait = 0.75;
      b.tip = "";
      if (k >= 18 || k === 13) {
        a.noise++;
        this.say(
          id +
            " • " +
            sites[k] +
            " / " +
            Math.ceil(t.time) +
            "s " +
            (k === 20 ? clean(line, 80) : ""),
        );
        if (k === 19) a.z = -8;
        if (k === 21) {
          a.x = 0;
          a.z = 13;
        }
        if (k === 22) {
          t.burst = 3;
          this.ids
            .filter((l) => this.gap(i, l) < 5)
            .forEach((l) => (p[l].shine = 30));
        }
        if (k === 23) t.dark = 0;
        if (k === 13) t.bell++;
        if (k === 18) {
          a.photo = Math.ceil(t.time);
          b.tip = "Portrait logged at " + a.photo + "s";
        }
      }
      if (q === 1) {
        if (k < 13) b.tip = "The hotel opens after the welcome.";
        return;
      }
      if (c) {
        if (!c.found) {
          if (a.bag && a.bag & (a.bag - 1)) {
            a.bag = 0;
            b.tip = "Both samples archived. Search again.";
            return;
          }
          c.found = true;
          a.score++;
          a.bag |= bit(k);
          this.say(id + " logged " + sites[k]);
          b.tip = "Filed in B. Use again to archive samples.";
        } else if (a.bag) {
          a.bag = 0;
          b.tip = "Archived. Use once more to verify.";
        } else if (!c.checkedOut) {
          c.checkedOut = true;
          if (c.mask !== this.real[k]) {
            c.mask = this.real[k];
            this.say("Forgery exposed • " + sites[k] + " restored");
          } else this.say("Verified • " + sites[k]);
          a.score++;
          b.tip = "Verified in the casebook.";
        } else b.tip = "Already verified.";
      } else if (k < 12) {
        if (!(t.repairs & bit(k - 9))) this.say(id + " restored " + sites[k]);
        t.repairs |= bit(k - 9);
        b.tip = sites[k] + " ready.";
      } else if (k <= 16 && !t.justice && !t.banished) {
        let before = t.ward;
        t.ward |= bit(k - 12);
        b.warder = true;
        if (before !== t.ward) this.say(id + " lit " + sites[k]);
        if (t.ward === 31 && before !== 31)
          this.say("Seal charging • defend all five lights!");
      } else if (k === 17) {
        if (q !== 5) b.tip = "The tender returns at extraction.";
        else if (t.repairs !== 7)
          b.tip = "Restore all three gold stations first.";
        else {
          a.aboard = true;
          this.say(id + " boarded.");
        }
      }
    }
    bot(i, dt) {
      let { t, p, s, killer: m, ghost: h, age, need: n } = this,
        a = p[i],
        b = s[i],
        k = b.goal,
        q = t.phase;
      if (q === 2) {
        if (i === h) this.focus = 0;
        return;
      }
      if (a.aboard || t.held === i) return;
      if (q === 4) {
        if (age > 8 && this.brain <= 0 && a.vote < 0 && this.alive(i)) {
          let choices = this.ids
            .filter(
              (j) => j !== i && !this.spirit(j) && this.proof(j).length >= n,
            )
            .sort((x, y) => this.proof(y).length - this.proof(x).length);
          if (choices.length) {
            let pick = choices[0],
              lead = t.cards[b.lead];
            if (i === m) pick = choices.find((j) => p[j].vote === m) ?? pick;
            else if (
              lead &&
              !lead.checkedOut &&
              roll(100) < (p.length <= 6 ? 29 : 45)
            )
              pick = choices.find((j) => lead.mask & bit(j)) ?? pick;
            this.act(i, "vote", pick);
          }
        }
        return;
      }
      if (q === 5 && this.alive(i))
        k = b.goal =
          t.repairs === 7
            ? 17
            : [9, 10, 11].find((l) => !(t.repairs & bit(l - 9)));
      if (
        q === 3 &&
        i === m &&
        b.planted &&
        b.charges > 0 &&
        age > 200 / this.speed
      ) {
        for (let j of this.ids) if (this.gap(i, j) < 2) this.act(i, "kill", j);
      }
      if (
        q === 3 &&
        i === h &&
        !t.justice &&
        !t.banished &&
        b.shards >= n &&
        b.revenge <= 0 &&
        t.time < 125 / this.speed &&
        b.cool <= 0
      ) {
        let prey = this.ids
          .filter((j) => !this.spirit(j) && b.known & bit(j))
          .sort((x, y) => this.gap(i, x) - this.gap(i, y))[0];
        if (prey !== undefined) {
          this.move(i, p[prey].x - a.x, p[prey].z - a.z, dt);
          this.act(i, "strike", prey);
          return;
        }
      }
      if (this.dist(i, k) > 1.2) {
        this.move(
          i,
          (this.sx[k] - a.x) * 0.42,
          (this.sz[k] - a.z) * 0.42,
          dt * 0.55,
        );
        return;
      }
      if (this.brain > 0 || b.wait > 0) return;
      if (i === m && q === 3 && age > 4) this.act(i, "alter");
      let review = q === 3 && t.cards[k]?.found && !this.spirit(i);
      if (
        (q !== 3 || age > 20) &&
        !(i === m && q === 3) &&
        (!review || !roll(40))
      )
        this.act(i, "use");
      if (
        q === 3 &&
        i !== m &&
        !this.spirit(i) &&
        !t.justice &&
        age > (p.length === 4 ? 430 : 365) / this.speed &&
        !roll(p.length <= 6 ? p.length - 2 : p.length) &&
        !t.banished
      ) {
        b.goal = 12 + roll(5);
        b.wait = 3;
        return;
      }
      b.goal =
        q === 1
          ? 18 + roll(5)
          : this.spirit(i)
            ? roll(n)
            : !roll(4)
              ? 9 + roll(3)
              : roll(t.cards.length);
      b.wait = (10 + roll(18)) / this.speed;
    }
    tick(dt) {
      let { t, p, s } = this;
      if (!t.phase || t.phase === 6) return;
      this.age += dt;
      t.time -= dt;
      this.brain -= dt;
      for (let prop of ["dark", "jam", "burst"])
        t[prop] = Math.max(0, t[prop] - dt);
      for (let i of this.ids) {
        let a = p[i],
          b = s[i];
        for (let prop of ["shine", "talk", "stun"])
          a[prop] = Math.max(0, a[prop] - dt);
        for (let prop of ["cool", "revenge", "wait", "radio", "timeout"])
          b[prop] = Math.max(0, b[prop] - dt);
        if (!b.timeout) a.bot = true;
        if (a.bot) this.bot(i, dt);
        else if (b.timeout > 9.5) this.move(i, b.x, b.z, dt);
      }
      if (this.brain <= 0) this.brain = 1;
      if (t.ward === 31 && !t.justice && !t.banished) {
        t.seal += (dt * s.filter((b) => b.warder).length * this.speed) / 30;
        if (t.seal >= 1) {
          t.banished = true;
          s[this.ghost].role = "Wisp";
          this.say("Ghost banished!");
        }
      }
      if (
        t.time <= 0 ||
        (t.phase === 4 &&
          this.age > 6 &&
          this.ids.every((i) => !this.alive(i) || p[i].vote >= 0)) ||
        (t.phase === 5 && this.age > 6 && !this.ids.some((i) => this.alive(i)))
      )
        this.advance();
    }
    input(i, o) {
      let b = this.s[i],
        a = this.p[i],
        t = this.t;
      b.timeout = 10;
      a.bot = false;
      b.x = Math.sign(Number(o.x) || 0);
      b.z = Math.sign(Number(o.z) || 0);
      if (i === 0 && o.op === "start" && t.phase === 0)
        this.start(o.j, o.line === "quick", o.practice);
      else if (i === 0 && o.op === "next") this.advance();
      else if (o.op) this.act(i, o.op, o.j, o.line);
      if (
        typeof o.audio === "string" &&
        o.audio.length <= 16000 &&
        /^[a-zA-Z0-9+/]+={0,2}$/.test(o.audio) &&
        [1, 3, 4, 5].includes(t.phase) &&
        !this.spirit(i) &&
        !a.aboard
      ) {
        a.talk = 0.3;
        for (let j of this.ids)
          if (
            j !== i &&
            !this.p[j].bot &&
            this.s[j].voices.length < 10 &&
            (t.phase === 4 || this.gap(i, j) < 9)
          )
            this.s[j].voices.push(i + "|" + o.audio);
      }
    }
    view(id) {
      let { s, t, sites: unused, sx, sz } = this;
      let { voices, known, lead, x, z, goal, timeout, ...me } = s[id];
      const publicState = {
        ...t,
        cards: t.cards.map((c) =>
          c.found ? { ...c } : { spot: c.spot, mask: 0, found: false },
        ),
        p: t.p.map((a, i) =>
          this.spirit(i) && !this.spirit(id) ? { ...a, x: 0, z: 0 } : { ...a },
        ),
      };
      if (t.phase === 2 && id === this.killer)
        Object.assign(publicState, { weapon: this.weapon, route: this.route });
      return {
        t: publicState,
        id,
        me,
        sites,
        sx,
        sz,
        voices: voices.splice(0),
        focus: id === this.ghost ? this.focus : -1,
      };
    }
  }
  return Night;
})();
if (typeof module !== "undefined") module.exports = Sealand;
