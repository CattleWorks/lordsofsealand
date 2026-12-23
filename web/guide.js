const Hotel = {
  decks: ["Royal reception", "Guest quarters", "Operations"],
  names: [
    "Dining room",
    "Royal bar",
    "Boat bay",
    "Baggage hall",
    "Library",
    "Chapel",
    "Suite 101",
    "Photo studio",
    "Engine room",
    "Sea gate",
    "Radio room",
    "Workshop",
  ],
  room(x, z) {
    let r = Sealand.room(x, z),
      f = Sealand.floor(z);
    return r
      ? this.names[f * 4 + (Math.abs(r) === 2 ? 2 : 0) + (x > 0 ? 1 : 0)]
      : this.decks[f] + " hall";
  },
  floor(k) {
    return Sealand.floor(v.sz[k]);
  },
  place(k) {
    return "F" + (1 + this.floor(k)) + " · " + this.room(v.sx[k], v.sz[k]);
  },
  action(k) {
    if (k === 19) return "Choose floor";
    if (t.phase === 1 && k < 13) return "Opens after blackout";
    if (t.fault && t.fault === k) return "Stop sabotage";
    if (k === 17) return t.phase === 5 ? "Board the tender" : "Check departure";
    if (me.role === "Wisp") return "Signal the living";
    if (me.role === "Ghost" && k >= 9 && !(k >= 12 && k <= 16 && complete(k)))
      return "No haunting here";
    if (k < 9 && t.phase >= 3)
      return me.role === "Ghost"
        ? "Read memory"
        : !t.cards[k].found
          ? k === t.scene
            ? "Examine the body"
            : "Inspect " + v.sites[k]
          : t.cards[k].checkedOut
            ? "Read verified clue"
            : "Verify " + v.sites[k];
    if (k >= 9 && k < 12)
      return (complete(k) ? "Check " : "Repair ") + v.sites[k];
    if (k >= 12 && k <= 16 && t.phase >= 3)
      return (me.role === "Ghost" ? "Disrupt " : "Light ") + v.sites[k];
    return v.sites[k];
  },
  goal() {
    const q = t.phase,
      m = me.role === "Murderer",
      ghost = me.role === "Ghost",
      n = need(),
      cards = t.cards.filter((c) => c.found),
      repair = [9, 10, 11].filter((k) => !complete(k));
    const nearest = (list) =>
      list.sort((i, j) => dist(v.sx[i], v.sz[i]) - dist(v.sx[j], v.sz[j]))[0];
    if (a.aboard) return ["Safe aboard", "Wait for departure."];
    if (t.held === id)
      return ["Detained", "You cannot board. Watch the final escape."];
    if (q === 1 && me.visited)
      return me.claimed
        ? [
            "Checked in",
            "Your sprint is ready. Meet the other guests before the lights fail.",
          ]
        : [
            "Your hotel errand",
            "Use E at " +
              v.sites[me.itinerary] +
              " for one sprint. Your visit is logged in B.",
            me.itinerary,
          ];
    if (q === 1)
      return [
        "Explore the hotel",
        "Move with WASD. Follow the arrow to the lift. Press E to travel. Roles are assigned at blackout.",
        19,
      ];
    if (t.justice && ghost)
      return [
        "Vengeance complete",
        "The killer is dead. The Lords must still escape.",
      ];
    if (me.role === "Wisp")
      return [
        "Help the survivors",
        "Press E near evidence to reveal it to the living.",
        nearest(t.cards.filter((c) => !c.found).map((c) => c.spot)),
      ];
    if (q === 4)
      return ghost
        ? ["Tribunal in session", "You can strike again during extraction."]
        : a.vote < 0
          ? [
              "File your accusation",
              "Open B and choose a suspect with " +
                n +
                " matching clues. Ties free everyone.",
            ]
          : [
              "Vote locked",
              "You accused #" + (101 + a.vote) + ". Await the verdict.",
            ];
    if (ghost) {
      if (me.shards < n)
        return [
          "Rebuild your memory",
          "Press E at pink sites or haunt nearby guests. Compare names in B.",
          nearest(
            t.cards
              .filter((c) => !(me.haunts & (1 << c.spot)))
              .map((c) => c.spot),
          ),
        ];
      if (me.revenge > 0)
        return [
          "Protect your revenge",
          "Compare your memories in B. Disrupt lit teal wards before the seal closes.",
          [12, 13, 14, 15, 16].find(complete),
        ];
      return me.strikesLeft
        ? [
            "Hunt the killer",
            "Approach the guest common to your memories. Use Strike before they board.",
          ]
        : ["No strikes left", "Reveal evidence for the living."];
    }
    if (q === 5)
      return repair.length
        ? [
            "Prepare the tender",
            "Press E to restore the remaining gold systems.",
            nearest(repair),
          ]
        : [
            "Escape now",
            "Press E at the tender at the east end of the F1 hall.",
            17,
          ];
    if (m) {
      if (!me.planted && t.cards.some((c) => !c.checkedOut))
        return [
          "Plant misleading evidence",
          "At a pink site select Forge. Convince the Lords to accuse someone else.",
          nearest(t.cards.filter((c) => !c.checkedOut).map((c) => c.spot)),
        ];
      return [
        "Escape suspicion",
        "Sabotage remotely or break a working gold system in person. Avoid detention and board the tender.",
        nearest([9, 10, 11].filter(complete)),
      ];
    }
    if (t.fault)
      return [
        "Stop the sabotage",
        "Use E at the damaged system or wait for emergency power.",
        t.fault,
      ];
    if (!t.justice && !t.cards[t.scene].found)
      return [
        "Examine the crime scene",
        "Follow the arrow. Press E at the outline to record your first clue.",
        t.scene,
      ];
    if (!t.justice && cards.length < n + 1)
      return [
        "Build the case",
        "Search pink sites with E. Each list includes the killer unless forged. Compare them in B.",
        nearest(t.cards.filter((c) => !c.found).map((c) => c.spot)),
      ];
    if (repair.length)
      return [
        "Restore the escape route",
        "Repair the three gold systems with E. Everyone needs a way off the fort.",
        nearest(repair),
      ];
    if (t.justice)
      return [
        "Tender ready",
        "Wait for extraction at the end of the investigation.",
        17,
      ];
    let unchecked = cards.filter((c) => !c.checkedOut);
    if (unchecked.length)
      return [
        "Check for a forgery",
        "Press E again at recorded sites to verify their room lists.",
        nearest(unchecked.map((c) => c.spot)),
      ];
    return [
      "Prepare your accusation",
      "Compare the evidence in B. Discuss suspects before the Tribunal or light teal wards to banish the Ghost.",
    ];
  },
  target: -1,
  panel() {
    const [title, desc, next] = this.goal(),
      floor = Sealand.floor(a.z),
      q = t.phase;
    this.target = tracking >= 0 ? tracking : (next ?? -1);
    const k = this.target;
    const focus =
      k >= 0
        ? '<div class="focus"><small>' +
          (tracking < 0 ? "Next stop" : "Pinned  ·  M to change") +
          "</small><br>" +
          this.place(k) +
          "<br><b>" +
          v.sites[k] +
          "</b></div>"
        : "";
    const ghost = me.role === "Ghost",
      killer = me.role === "Murderer";
    let status =
      q === 1
        ? "Q  Zoom　 M  Map　 H  Help"
        : (ghost
            ? "Memories " +
              me.shards +
              "/" +
              need() +
              (me.revenge > 0
                ? " · Strike in " + Math.ceil(me.revenge) + "s"
                : "")
            : killer
              ? "Forgery " +
                (me.planted ? "used" : "ready") +
                " · " +
                me.charges +
                " kills ready"
              : "Clues " +
                t.cards.filter((c) => c.found).length +
                "/" +
                t.cards.length) +
          "<br>Repairs " +
          [9, 10, 11].filter(complete).length +
          "/3　Ward " +
          (t.banished
            ? "sealed"
            : t.justice
              ? "ended"
              : t.ward === 31
                ? Math.round(t.seal * 100) + "%"
                : [12, 13, 14, 15, 16].filter(complete).length + "/5");
    if (ghost && !t.justice && q !== 4)
      status +=
        '<div class="powers">' +
        btn(
          me.pulseWait > 0
            ? "Pulse " + Math.ceil(me.pulseWait) + "s"
            : "R  Pulse",
          "act('pulse')",
        ) +
        btn(
          me.leapWait > 0
            ? "Lunge " + Math.ceil(me.leapWait) + "s"
            : "Shift  Lunge",
          "act('slip')",
        ) +
        '</div><span class="note">Pulse tracks movement. Lunge through a doorway wall and briefly become visible.</span>';
    if (me.chill) status += '<p class="cold">Cold breath · Ghost nearby</p>';
    if (me.witness) status += "<p>" + me.witness + "</p>";
    if (!ghost && me.role !== "Wisp" && q >= 3 && !a.aboard)
      status += a.perk
        ? "<p>Shift · Sprint ready</p>"
        : !me.claimed
          ? '<p class="note">Optional · Visit ' +
            v.sites[me.itinerary] +
            " for a sprint.</p>"
          : "";
    if (me.cool > 0)
      status += "<br>Ability ready in " + Math.ceil(me.cool) + "s";
    if (killer && q === 3 && !me.cool && !t.fault)
      status += "<br>" + btn("Sabotage", "toggle('fault')", "danger");
    set(
      $("side"),
      "<small>F" +
        (floor + 1) +
        "　/　" +
        this.room(a.x, a.z) +
        "</small><h3>" +
        title +
        "</h3>" +
        desc +
        focus +
        '<div class="counts">' +
        status +
        "</div>",
    );
    const pulse =
      me.scent > 0
        ? "Pulse · " +
          (me.ripples
            .map((j) => "#" + (101 + j) + " F" + (Sealand.floor(t.p[j].z) + 1))
            .join("   ") || "No movement")
        : "";
    const scene =
      q >= 3
        ? "#" + (101 + t.ghost) + " murdered · " + this.place(t.scene)
        : "";
    set(
      $("bulletin"),
      pulse
        ? pulse
        : t.fault
          ? "⚠ " +
            (t.fault === 23 ? "POWER CUT" : "RADIO JAM") +
            " · " +
            this.place(t.fault) +
            " · " +
            Math.ceil(t.fuse) +
            "s"
          : q === 3
            ? scene
            : q === 5
              ? "Tender departing · Board before zero"
              : q === 1
                ? "Grand opening · Storm approaching"
                : "Royal Tribunal · One vote per guest",
    );
    $("bulletin").hidden = !!mode;
  },
  overlay(g, w, h, u) {
    if (!t || ![1, 3, 4, 5].includes(t.phase) || mode) return;
    const k = this.target,
      base = 40 * Sealand.floor(a.z);
    let step = k >= 0 ? Sealand.waypoint(a, v.sx[k], v.sz[k]) : null;
    if (step && near !== k && !a.aboard) {
      let dx = step[0] - a.x,
        dz = step[1] - a.z;
      if (Math.hypot(dx, dz) > 0.55) {
        g.save();
        g.translate(w * 0.5, h * 0.52);
        g.rotate(Math.atan2(dx, dz));
        g.translate(0, -Math.min(100, h * 0.138));
        g.beginPath();
        g.moveTo(0, -13);
        g.lineTo(13, 11);
        g.lineTo(0, 5);
        g.lineTo(-13, 11);
        g.closePath();
        g.fillStyle = "#ffe48a";
        g.fill();
        g.strokeStyle = "#513128";
        g.lineWidth = 2;
        g.stroke();
        g.restore();
      }
    }
    if (w < 850) return;
    let x = w - 209,
      y = 90,
      X = (l) => x + 97 + l * 5.65,
      Y = (l) => y + 99 - (l - base) * 5.7;
    rect(g, x, y, 194, 189, 15, "#081c30ee");
    g.textAlign = "center";
    g.font = "bold 12px system-ui";
    g.fillStyle = "#fff2da";
    g.fillText(
      "F" + (1 + base / 40) + "   " + this.decks[base / 40] + "    ↑",
      x + 97,
      y + 22,
    );
    rect(g, x + 8, y + 39, 178, 121, 4, "#314a62");
    for (let j of [-1, 1]) {
      rect(g, X(0) - 1, Y(base + j * 6) - 22, 2, 44, 0, "#98acc4");
      for (let l of [-1, 1])
        rect(g, X(8 * l) - 43, Y(base + j * 2) - 1, 87, 2, 0, "#98acc4");
      for (let l of [-1, 1])
        rect(g, X(9 * l) - 9, Y(base + j * 2) - 2, 18, 4, 0, "#314a62");
    }
    v.sites.forEach((s, i) => {
      if (valid(i) && this.floor(i) === base / 40) {
        g.globalAlpha = complete(i) ? 0.4 : 1;
        oval(g, X(v.sx[i]), Y(v.sz[i]), 3.5, 3.5, stationColor(i));
        g.globalAlpha = 1;
      }
    });
    let via = k >= 0 && this.floor(k) !== base / 40,
      mark = via ? 19 : k;
    if (mark >= 0) {
      g.strokeStyle = "#ffcc6d";
      g.lineWidth = 2;
      g.beginPath();
      g.arc(X(v.sx[mark]), Y(v.sz[mark]), 7 + Math.sin(u * 4), 0, 7);
      g.stroke();
    }
    for (let j of me.ripples || []) {
      let p = t.p[j];
      if (Sealand.floor(p.z) * 40 === base) {
        oval(
          g,
          X(p.x),
          Y(p.z),
          6 + Math.sin(u * 8),
          6 + Math.sin(u * 8),
          "#fa557d",
        );
        g.fillStyle = "#fff";
        g.fillText(101 + j, X(p.x), Y(p.z) - 9);
      }
    }
    oval(g, X(a.x), Y(a.z), 5, 5, "#071824");
    oval(g, X(a.x), Y(a.z), 3.5, 3.5, "white");
    g.fillStyle = "#ffda85";
    g.fillText(
      via
        ? "Lift → F" + (1 + this.floor(k))
        : k >= 0
          ? v.sites[k]
          : "M  ·  Choose destination",
      x + 97,
      y + 178,
    );
  },
};
