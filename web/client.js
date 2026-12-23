function safeStore(name) {
  try {
    const store = window[name];
    store.setItem("sealand-test", "1");
    store.removeItem("sealand-test");
    return store;
  } catch {
    return {
      getItem(k) {
        return this[k];
      },
      setItem(k, v) {
        this[k] = v;
      },
      removeItem(k) {
        delete this[k];
      },
    };
  }
}
const sessionStore = safeStore("sessionStorage"),
  wardrobeStore = safeStore("localStorage");
const standalone = !document.querySelector("meta[name=sealand-lan]");
let offline = standalone,
  room = null;
const world = makeFort(document.getElementById("world"));
let tracking = -1;
let localNight = offline ? new Sealand() : null,
  practice = "",
  lastTick = performance.now(),
  paused = false;
function localRequest(o) {
  if (!localNight.p.length) localNight.add(o.name, o.look);
  if (o.op === "again" && localNight.t.phase === 6) {
    localNight = new Sealand();
    localNight.add(o.name, o.look);
  }
  localNight.input(0, { ...o, practice });
  return { ...localNight.view(0), token: "practice" };
}
if (standalone)
  setInterval(() => {
    let now = performance.now();
    if (!paused)
      (room?.host ? room.game : localNight)?.tick(
        Math.min(0.15, (now - lastTick) * 0.001),
      );
    lastTick = now;
  }, 20);
const $ = (id) => document.getElementById(id),
  c = $("sea"),
  ctx = c.getContext("2d"),
  pop = $("popup"),
  book = $("case"),
  notice = $("alert"),
  chat = $("chat"),
  colors = ["#ef665a", "#e9ae47", "#64c8ab", "#568bea", "#bd8fe4", "#ee82ad"],
  skins = ["#ffe3b7", "#f3ba8c", "#ce895c", "#9a573e", "#61382f", "#432f35"],
  phases = [
    "Guest list",
    "Royal welcome",
    "Blackout",
    "Investigation",
    "Tribunal",
    "Extraction",
    "The morning paper",
  ],
  badges = "♠♥♦♣★☾☀◆▲✿✦⚓",
  titles = ["Lord", "Lady", "Mx", "Duke", "Dame", "Captain"];
let [master, pin, lan] = location.hash.slice(1).split("-"),
  token = sessionStore.ticket || "",
  look = (wardrobeStore.look || "02110001").split("").map(Number),
  v,
  t,
  a,
  me,
  id,
  keys = {},
  queue = [],
  mode = "",
  last = -1,
  near = -1,
  target = -1,
  count = 4,
  quick = true,
  muted = {},
  ac,
  voice = [],
  mic,
  zoom = 1,
  latest = {},
  busy = false,
  off = 0;
const set = (el, html) => {
    if (latest[el.id] !== html) {
      el.innerHTML = html;
      latest[el.id] = html;
    }
  },
  btn = (label, cmd, on = "") =>
    `<button class="${on}" onclick="${cmd}">${label}</button>`,
  act = (op, j = 0, line = "") => {
    queue.push({ op, j, line });
    tone(380, 0.07);
  },
  sendChat = () => {
    if (chat.value) act("chat", 0, chat.value);
    chat.value = "";
    chat.blur();
  };
function tone(f, d) {
  if (!ac) return;
  let osc = ac.createOscillator(),
    g = ac.createGain();
  osc.frequency.value = f;
  osc.connect(g).connect(ac.destination);
  g.gain.value = 0.065;
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + d);
  osc.start();
  osc.stop(ac.currentTime + d);
}
function menu() {
  set(
    pop,
    `<small>⚓　North Sea　•　${standalone ? "Hotel Sealand" : "Private sailing"}</small><h1>Lords of Sealand</h1>Solve the murder. Survive the haunting. Catch the boat.<canvas id=preview width=240 height=236></canvas><div id=wardrobe></div><p><input id=name maxlength=10 placeholder="Guest name" value=""><input id=pin size=8 placeholder="Invite code" ${master ? "hidden" : ""}></p>${standalone ? btn("Play solo", "join()", "gold") + btn("Host online", "online(true)") + btn("Join online", "$('joinbox').hidden=false;$('roomcode').focus()") + '<div hidden id=joinbox><input id=roomcode size=16 maxlength=16 placeholder="Room code">' + btn("Connect", "online(false)", "gold") + "</div>" : btn(master ? "Open the guest list" : "Board the tender", "join()", "gold")}<p style="font-size:12px;color:#bcd4df">${standalone ? "Solo works offline. Online rooms use PeerJS signalling and Google STUN to connect trusted friends directly." : "Keyboard and mouse   •   Private LAN room"}</p>`,
  );
  $("name").value = wardrobeStore.guest || "";
  outfit();
}
function outfit() {
  $("wardrobe").innerHTML = [
    "Title",
    "Skin",
    "Eyes",
    "Hair",
    "Coat",
    "Beard",
    "Glasses",
    "Hat",
  ]
    .map((x, i) =>
      btn(
        x + " · " + (i ? look[i] + 1 : titles[look[i]]),
        `look[${i}]=(look[${i}]+1)%${[6, 6, 3, 4, 6, 2, 2, 3][i]};outfit()`,
      ),
    )
    .join("");
}
if (standalone) {
  master = "solo";
  token = "";
}
if (!/^\d{6}$/.test(pin)) pin = "";
if (!/^[0-9.]+$/.test(lan)) lan = "";
let request = {};
async function online(host) {
  let code = host
    ? ""
    : $("roomcode")
        .value.toUpperCase()
        .replace(/[^A-Z0-9]/g, "");
  if (!host && !code) return;
  if (!host && code.length !== 12) {
    notice.textContent = "Room codes have 12 characters.";
    return;
  }
  ac = ac || new AudioContext();
  ac.resume();
  pop.querySelectorAll("button").forEach((b) => (b.disabled = true));
  notice.textContent = "Connecting to the harbour…";
  try {
    const r = new SailingRoom(code, (msg) => (notice.textContent = msg));
    await r.open();
    room = r;
    offline = false;
    join();
  } catch (e) {
    notice.textContent = e.message;
    pop.querySelectorAll("button").forEach((b) => (b.disabled = false));
  }
}
function join() {
  ac = ac || new AudioContext();
  ac.resume();
  wardrobeStore.look = look.join("");
  wardrobeStore.guest = $("name").value.trim() || "Gull";
  request = {
    pin: master || $("pin").value.trim(),
    look: wardrobeStore.look,
    name: titles[look[0]] + " " + wardrobeStore.guest,
  };
  poll();
}
async function poll() {
  if (busy) return;
  busy = true;
  const down = (x, y) =>
    document.activeElement !== chat && !mode && (keys[x] || keys[y]) ? 1 : 0;
  let cmd = queue.shift() || {};
  try {
    let data;
    if (room)
      data = await room.exchange({
        ...request,
        x: down("d", "arrowright") - down("a", "arrowleft"),
        z: down("w", "arrowup") - down("s", "arrowdown"),
        audio: voice.shift() || "",
        ...cmd,
      });
    else if (offline)
      data = localRequest({
        ...request,
        token,
        x: down("d", "arrowright") - down("a", "arrowleft"),
        z: down("w", "arrowup") - down("s", "arrowdown"),
        ...cmd,
      });
    else {
      let res = await fetch("/", {
        method: "POST",
        headers: { "X-Tender": "1" },
        body: JSON.stringify({
          ...request,
          token,
          x: down("d", "arrowright") - down("a", "arrowleft"),
          z: down("w", "arrowup") - down("s", "arrowdown"),
          audio: voice.shift() || "",
          ...cmd,
        }),
      });
      data = await res.json();
      if (data.invite) {
        pin = data.invite;
        lan = data.lan;
      }
    }
    if (data.error) {
      if (room) {
        room.closed = true;
        room.peer.destroy();
        room = null;
        offline = true;
        pop.querySelectorAll("button").forEach((b) => (b.disabled = false));
      }
      sessionStore.removeItem("ticket");
      token = "";
      notice.textContent = data.error;
      busy = false;
      menu();
      return;
    }
    // Peer hosts supply display text. Never interpret their messages as markup.
    if (room && !room.host) {
      const plain = (value) =>
        typeof value === "string"
          ? value
              .replaceAll("&", "&amp;")
              .replaceAll("<", "&lt;")
              .replaceAll(">", "&gt;")
          : value;
      data.t.p.forEach((p) => (p.name = plain(p.name)));
      data.t.cards.forEach((c) => (c.detail = plain(c.detail)));
      data.t.log = data.t.log.map(plain);
      data.t.result = plain(data.t.result);
      data.t.p.forEach((p) => (p.activity = plain(p.activity)));
      for (let k of ["story", "tip", "memory", "role", "witness"])
        data.me[k] = plain(data.me[k]);
      data.sites = data.sites.map(plain);
    }
    v = data;
    token = v.token;
    if (!standalone) sessionStore.ticket = token;
    t = v.t;
    id = v.id;
    a = t.p[id];
    me = v.me;
    notice.textContent = "";
    for (let sample of v.voices || [])
      try {
        playVoice(sample);
      } catch {}
    if (t.phase === 0) off = 0;
    if (t.bell > off) {
      tone(988, 1.8);
      off = t.bell;
    }
    if (last !== t.phase) {
      tracking = -1;
      last = t.phase;
      mode = last === 4 ? "case" : "";
      tone(523, 0.45);
      setTimeout(() => tone(784, 0.8), 150);
    }
    ui();
  } catch (e) {
    notice.textContent = "Link interrupted • retrying  " + e.message;
  }
  busy = false;
  setTimeout(poll, 45);
}
let playAt = {};
function playVoice(sample) {
  if (!ac) return;
  let [i, data] = sample.split("|");
  if (muted[i]) return;
  let raw = atob(data),
    buf = ac.createBuffer(1, raw.length, 12000),
    channel = buf.getChannelData(0);
  for (let j = 0; j < raw.length; j++)
    channel[j] = (raw.charCodeAt(j) - 128) / 128;
  let src = ac.createBufferSource();
  src.buffer = buf;
  src.connect(ac.destination);
  let at = Math.max(ac.currentTime, playAt[i] || 0);
  src.start(at);
  playAt[i] = at + buf.duration;
}
async function enableMic() {
  if (!navigator.mediaDevices)
    return window.alert(
      "Voice requires a secure browser context. Use the text radio on LAN HTTP.",
    );
  if (mic) {
    mic.mediaStream.getTracks().forEach((track) => track.stop());
    mic.disconnect();
    mic = null;
    voice = [];
    return;
  }
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    window.alert("Microphone unavailable. Text radio is still available.");
    return;
  }
  mic = ac.createMediaStreamSource(stream);
  let proc = ac.createScriptProcessor(4096, 1, 1);
  mic.connect(proc);
  proc.connect(ac.destination);
  proc.onaudioprocess = (e) => {
    if (
      !stream.active ||
      !keys.v ||
      document.activeElement === chat ||
      voice.length > 3 ||
      !t ||
      ![1, 3, 4, 5].includes(t.phase) ||
      me.role === "Ghost" ||
      me.role === "Wisp" ||
      a.aboard
    )
      return;
    let input = e.inputBuffer.getChannelData(0),
      raw = "";
    for (let i = 0; i < input.length; i += ac.sampleRate / 12000)
      raw += String.fromCharCode(
        Math.min(255, Math.max(0, 128 + input[Math.floor(i)] * 127)),
      );
    voice.push(btoa(raw));
  };
}
let taskSite = -1,
  taskSteps = [],
  taskIndex = 0,
  taskMessage = "",
  lastTip = "",
  tipUntil = 0;
function dial(value) {
  if (taskSteps[taskIndex] !== value) {
    taskMessage = "Wrong contact. Start from the left.";
    taskIndex = 0;
    return;
  }
  if (++taskIndex === taskSteps.length) {
    act("use");
    mode = "";
    return;
  }
  taskMessage = "Contact locked.";
}
function useSite() {
  if (near < 0 || paused || mode) return;
  if (
    t.phase >= 3 &&
    !a.dead &&
    id !== t.ghost &&
    ((near >= 9 && near <= 11 && !complete(near)) || t.fault === near)
  ) {
    taskSite = near;
    taskIndex = 0;
    taskMessage = "";
    taskSteps = Array.from({ length: 3 }, () => Math.floor(Math.random() * 4));
    mode = "repair";
    return;
  }
  if (t.phase >= 3 && near < 9 && !a.dead && id !== t.ghost && me.wait <= 0) {
    taskSite = near;
    act("use");
    mode = "evidence";
    if (near === tracking) tracking = -1;
    return;
  }

  if (near === 19) {
    toggle("lift");
    return;
  }
  if (near === tracking) tracking = -1;
  if (near === 20 && !offline) {
    let msg = prompt("Broadcast to the fort");
    if (msg !== null) act("use", 0, msg);
  } else act("use");
}
function toggle(x) {
  mode = mode === x ? "" : x;
  ui();
}
onblur = () => (keys = {});
onkeyup = (e) => (keys[e.key.toLowerCase()] = false);
onkeydown = (e) => {
  if (!t || e.repeat) return;
  let k = e.key.toLowerCase();
  if (document.activeElement === chat) {
    if (k === "enter") sendChat();
    if (k === "escape") chat.blur();
    return;
  }
  keys[k] = true;
  if (t.phase === 0 || t.phase === 2 || t.phase === 6) return;
  if (k === "enter" && !offline && !chat.disabled) {
    e.preventDefault();
    chat.focus();
  }
  if (mode === "repair" && /^[1-4]$/.test(k)) dial(Number(k) - 1);
  if (k === "escape") toggle(mode);
  if (!paused && !mode && k === "shift")
    act(me.role === "Ghost" ? "slip" : "sprint");
  if (!paused && !mode && k === "r" && me.role === "Ghost") act("pulse");
  if (k === "p" && offline) paused = !paused;
  if (k === "b") toggle("case");
  if (k === "m") toggle("map");
  if (k === "h") toggle("help");
  if (k === "e" && mode === "evidence" && me.wait <= 0) act("use");
  else if (k === "e" && !mode && !paused) useSite();
  if (k === "q") zoom = zoom === 1 ? 1.6 : 1;
};
const label = (i) => badges[i] + " " + (101 + i) + " " + t.p[i].name,
  mask = (m) =>
    t.p
      .map((p, i) => (m & (1 << i) ? 101 + i : ""))
      .filter(Boolean)
      .join(" · "),
  dist = (x, z) => Math.hypot(x - a.x, z - a.z),
  valid = (k) =>
    k >= 9 ||
    k < t.cards.length ||
    (t.phase < 3 && k < Math.min(9, need() * 2)),
  need = () => (t.p.length < 6 ? 3 : t.p.length < 9 ? 4 : 5);
function complete(k) {
  return k < 9
    ? t.cards[k]?.found
    : k < 12
      ? t.repairs & (1 << (k - 9))
      : k < 17
        ? t.ward & (1 << (k - 12))
        : false;
}
function stationColor(k) {
  return k < 9
    ? "#ffadcb"
    : k < 12
      ? "#ffd580"
      : k < 17
        ? "#70f5da"
        : "#f7f3d9";
}
function mini(...args) {
  Hotel.overlay(...args);
}
function ui() {
  let q = t.phase,
    h = id === 0,
    ghost = me.role === "Ghost",
    m = me.role === "Murderer",
    spirit = ghost || me.role === "Wisp",
    n = need(),
    clock = Math.ceil(t.time),
    name = label(id);
  $("stage").hidden = q === 0 || q === 2 || q === 6;
  if (q === 0) {
    paused = false;
    set(book, "");
    set(
      pop,
      `<small>Royal tender　/　${t.p.length} guest${t.p.length === 1 ? "" : "s"}</small><h2>All aboard</h2>${offline ? "Practise with bots. Choose your role or let fate decide.\n" + ["", "Lord", "Murderer", "Ghost"].map((r) => btn(r || "Random", `practice='${r}'`, practice === r ? "on" : "")).join("") + "\n" : room ? (h ? 'Share the game link or file and this room code.\n<b style="font-size:23px;letter-spacing:3px">' + room.code + "</b>\nKeep this tab open.\n" : "Connected to the host.\n") : h ? "Guest code　<b>" + (pin || "see host") + "</b>\n" + (lan ? "Share http://" + lan + ":" + location.port + " and this code." : "Share your LAN address and this code.") + "\n" : ""}${t.p.map((p, i) => label(i) + (i === id ? "  • You" : "")).join("\n")}\n${h ? btn("−", "count=Math.max(4,count-1)") + " " + Math.max(count, t.p.length) + " seats " + btn("+", "count=Math.min(12,count+1)") + btn(quick ? "Quick • 7–10 min" : "Full • 21–25 min", "quick=!quick") + "\n" + btn("Sail with bots in spare seats", `act('start',count,quick?'quick':'full')`, "gold") : "Waiting for the host to sail…"}`,
    );
    return;
  }
  if (q === 2) {
    set(book, "");
    set(
      pop,
      `<small>Storm warning　/　${clock}s</small><h1>Lights out</h1>${m ? "You are the Murderer. Choose the weapon and exit that will leave traces. Frame a guest, then escape." : ghost ? "You become the Ghost. Select one memory before time runs out. Track the killer and take revenge." : "You are a Lord. After the blackout, follow the gold arrow to search for evidence. Identify the killer, then escape."}\n${(m ? ["Spoon", "Decanter", "Sceptre"] : ghost ? ["Touch", "Sound", "Reflection"] : []).map((x, i) => btn(x, `act('${m ? "weapon" : "focus"}',${i})`, (m ? t.weapon : v.focus) === i ? "on" : "")).join("")}\n${m ? ["Port", "Lift", "Starboard"].map((x, i) => btn(x, `act('route',${i})`, t.route === i ? "on" : "")).join("") : ""}`,
    );
    return;
  }
  if (q === 6) {
    set(book, "");
    set(
      pop,
      "<small>Hotel Sealand　/　Dawn edition</small><h2>" +
        t.result.replace("\n", "</h2>\n") +
        "\n" +
        (h
          ? btn("Another voyage", `act('again')`, "gold")
          : "Waiting for the host…"),
    );
    return;
  }
  set(pop, "");
  let k = (near = -1),
    best = 2.2;
  v.sites.forEach((s, j) => {
    let d = dist(v.sx[j], v.sz[j]);
    if (valid(j) && d < best) {
      best = d;
      k = near = j;
    }
  });
  target = -1;
  best = 3;
  t.p.forEach((p, j) => {
    let d = dist(p.x, p.z);
    if (
      Sealand.room(p.x, p.z) === Sealand.room(a.x, a.z) &&
      j !== id &&
      j !== t.ghost &&
      !p.dead &&
      !p.aboard &&
      d < best
    ) {
      target = j;
      best = d;
    }
  });
  set(
    $("bar"),
    `<b>⚓　${phases[q]}　${Math.floor(clock / 60)}:${String(clock % 60).padStart(2, "0")}</b><span style="flex:1">${name}　${me.role}</span>${btn("B　Case", "toggle('case')")}${btn("M　Map", "toggle('map')")}${btn("Help", "toggle('help')")}${offline ? btn(paused ? "Resume" : "P　Pause", "paused=!paused") : btn(mic ? "Hold V" : "Mic", "enableMic()")}${h ? btn("Advance", "if(confirm('End this phase early for everyone?'))act('next')") : ""}`,
  );
  Hotel.panel();
  if (me.tip !== lastTip) {
    lastTip = me.tip;
    tipUntil = performance.now() + 3800;
  }
  if (mode === "fault" && (!m || me.cool > 0 || t.fault)) mode = "";
  if (mode === "lift" && near !== 19) mode = "";
  if (mode === "evidence" && a.dead) mode = "";
  set(
    $("events"),
    t.log
      .filter(
        (x) =>
          !Object.keys(muted).some(
            (i) => muted[i] && x.startsWith("#" + (101 + Number(i)) + " /"),
          ),
      )
      .slice(-3)
      .join("<br>"),
  );
  chat.disabled = spirit || a.aboard;
  chat.hidden = offline;
  chat.nextElementSibling.hidden = offline;
  $("use").hidden = !!mode || a.aboard || t.held === id || (ghost && t.justice);
  set(
    $("use"),
    (me.tip && performance.now() < tipUntil && !a.aboard
      ? '<div style="background:#0f223b;padding:4px 12px;border-radius:8px">' +
        me.tip +
        "</div>"
      : "") +
      (k >= 0
        ? btn("E　" + Hotel.action(k), "useSite()", "gold") +
          (m &&
          q === 3 &&
          !me.cool &&
          k < 12 &&
          (k >= 9 ? complete(k) : !me.planted && !t.cards[k].checkedOut)
            ? btn(k < 9 ? "Forge" : "Sabotage", "act('alter')")
            : "")
        : "") +
      (target >= 0 && q >= 3
        ? ghost
          ? btn("Haunt " + (101 + target), `act('haunt',${target})`) +
            (me.shards >= n && me.revenge <= 0 && me.strikesLeft > 0 && q !== 4
              ? btn(
                  "Strike " + (101 + target),
                  `act('strike',${target})`,
                  "gold",
                )
              : "")
          : m && me.charges > 0 && q === 3
            ? btn("Strike " + (101 + target), `act('kill',${target})`)
            : ""
        : ""),
  );
  if (mode === "repair") {
    if (near !== taskSite || a.dead || (complete(taskSite) && !t.fault)) {
      mode = "";
      set(book, "");
      return;
    }
    const contacts = ["◆  1", "●  2", "▲  3", "✦  4"];
    set(
      book,
      btn("Close ×", "toggle('repair')") +
        "<p><small>ENGINEERING　/　" +
        Hotel.place(taskSite) +
        "</small></p><h2>Reconnect the " +
        v.sites[taskSite].toLowerCase() +
        '</h2><p>Press the numbered switches in the order shown.</p><div class="contacts">' +
        taskSteps
          .map(
            (l, j) =>
              '<span class="' +
              (j < taskIndex ? "lit" : j === taskIndex ? "now" : "") +
              '">' +
              contacts[l] +
              "</span>",
          )
          .join("") +
        "</div>" +
        contacts.map((c, j) => btn(c, "dial(" + j + ")")).join("") +
        "<p>" +
        taskMessage +
        "</p>",
    );
    return;
  }
  if (mode === "evidence") {
    const card = t.cards[taskSite];
    if (!card?.found) {
      set(book, btn("Close ×", "toggle('evidence')") + "<p>Inspecting…</p>");
      return;
    }
    const stories = [
      "A glass lies on its side. The stained linen caught a powder from the ceremonial display.",
      "A key was used after the lights went out. Only these guests could open the cabinet.",
      "The mirror clouds over. Numbers appear in the frost, then fade.",
      "A torn cuff caught on the workbench. Its weave matches these guests’ jackets.",
      "The emergency lift kept a partial record during the blackout.",
      "A patch of cold air surrounds the suitcases. A whisper repeats these numbers.",
      "A brass clasp lies under the bed. The engraving matches a small batch of badges.",
      "A camera flash caught someone at the door. Only part of the badge is legible.",
      "A dark reflection points to a row of room numbers.",
    ];
    set(
      book,
      "<small>" +
        Hotel.place(taskSite) +
        "　/　" +
        (card.checkedOut ? "VERIFIED" : "RECORDED") +
        "</small><h2>" +
        v.sites[taskSite] +
        "</h2><p>" +
        stories[taskSite] +
        "</p><b>" +
        card.detail +
        '</b><div class="matches">' +
        t.p
          .map((p, i) =>
            card.mask & (1 << i) ? "<span>" + label(i) + "</span>" : "",
          )
          .join("") +
        "</div><p>" +
        (card.checkedOut
          ? "The killer is on this list. Compare it with the other lists in B."
          : "This clue may be forged. Verify here or compare room numbers in B.") +
        "</p>" +
        (!card.checkedOut
          ? btn(
              me.wait > 0 ? "Inspecting…" : "Verify clue",
              "if(me.wait<=0)act('use')",
            )
          : "") +
        btn("Back to hotel", "toggle('evidence')", "gold"),
    );
    return;
  }
  if (mode === "lift") {
    set(
      book,
      btn("Close ×", "toggle('lift')") +
        "<h2>Royal lift</h2><p>Choose a floor</p>" +
        Hotel.decks
          .map(
            (name, f) =>
              "<div class=row><b>F" +
              (1 + f) +
              " · " +
              name +
              "</b><span>" +
              Hotel.names.slice(f * 4, f * 4 + 4).join(" · ") +
              "</span>" +
              (f === Sealand.floor(a.z)
                ? "You are here"
                : btn(
                    Hotel.target >= 0 && f === Hotel.floor(Hotel.target)
                      ? "Go to objective"
                      : "Travel",
                    `act('lift',${f});toggle('lift')`,
                    Hotel.target >= 0 && f === Hotel.floor(Hotel.target)
                      ? "gold"
                      : "",
                  )) +
              "</div>",
          )
          .join(""),
    );
    return;
  }
  if (mode === "fault") {
    set(
      book,
      btn("Close ×", "toggle('fault')") +
        "<h2>Sabotage</h2><p>Cut one system for 35 seconds. Guests can stop it early on F3. Your abilities recharge after 65 seconds.</p>" +
        btn("Cut power", "act('fault',23);toggle('fault')", "danger") +
        btn("Jam radio", "act('fault',9);toggle('fault')", "danger"),
    );
    return;
  }
  if (mode === "help") {
    set(
      book,
      btn("Close ×", "toggle('help')") +
        '<h2>Hotel handbook</h2><div style="text-align:left"><p><b>WASD or arrows</b> move. Press <b>E</b> near a station, <b>Q</b> for a close look, <b>M</b> for directions and <b>B</b> for evidence. Escape closes panels.</p><p><b>Lords</b> need a correct detention or true vengeance and a Lord on the tender. Interact with pink sites. Each list contains the killer’s room unless forged. Use E again to verify a card. Use E at the central lift to change floors. Finish your optional errand for a single Shift sprint. Visits appear in the casebook. At the Tribunal, file one theory from compatible cards. Most votes wins. Ties release everyone.</p><p><b>Murderer</b> can forge one unverified card and sabotage gold repairs. At six or more guests, forge and sabotage to earn a close-range strike. Board unrestrained to win.</p><p><b>Ghost</b> can haunt nearby guests or reveal pink sites. Compare private memories in B. R tracks movement. Hold a direction and press Shift to lunge through a corridor wall. This reveals you briefly. Once charged, strike the killer before they board. A mistake activates the salt anchors. Wisps can reveal clues with E.</p><p><b>Ward</b> the fort with the teal keepsake, bell and three salt anchors. When all five are lit, the seal starts charging. The Ghost can extinguish them.</p><p><b>Escape</b> requires the beacon, sea gate and ladder. Press E at the tender during extraction. The ship leaves when all free guests board or time expires.</p></div>',
    );
    return;
  }
  if (mode === "map") {
    let map =
      btn("Close ×", "toggle('map')") +
      '<h2>Hotel directory</h2><p>Choose a destination to track it. North is up.</p><div style="display:grid;grid-template-columns:repeat(3,1fr)">';
    v.sites.forEach((name, k) => {
      if (!valid(k)) return;
      let done = complete(k),
        type =
          k < 9
            ? "Clue"
            : k < 12
              ? "Repair"
              : k < 17
                ? "Ward"
                : k === 17
                  ? "Escape"
                  : "Toy";
      map += btn(
        '<span style="color:' +
          stationColor(k) +
          '">' +
          (done ? "✓ " : type + " · ") +
          "</span>" +
          name +
          '<br><small style="letter-spacing:0">' +
          Hotel.place(k) +
          "</small>",
        `tracking=${k};toggle('map')`,
        tracking === k ? "on" : "",
      );
    });
    set(
      book,
      map + "</div>" + btn("Clear destination", "tracking=-1;toggle('map')"),
    );
    return;
  }
  if (mode !== "case") {
    set(book, "");
    return;
  }
  let html =
    btn("Close ×", "toggle('case')") +
    "<h2>Royal casebook</h2>" +
    (q >= 3
      ? "<p><b>Victim · " +
        label(t.ghost) +
        "　 /　" +
        Hotel.place(t.scene) +
        "</b></p>"
      : "") +
    me.story +
    (me.witness ? "<p><b>" + me.witness + "</b></p>" : "") +
    "<p>" +
    (ghost
      ? me.memory.replaceAll("\n", "<br>")
      : "Find the room common to all reliable lists. Use Verify clue at a site to check its list. A forgery can mislead you.") +
    "</p>";
  t.cards.forEach((c, k) => {
    if (c.found)
      html +=
        "<div class=row><b>" +
        (k + 1) +
        " " +
        v.sites[k] +
        (c.checkedOut ? " ✓" : "") +
        "</b><span>" +
        ["Physical", "Systems", "Spectral"][k % 3] +
        " • " +
        c.detail +
        "</span><span>" +
        mask(c.mask) +
        "</span></div>";
  });
  html +=
    "<p>Tribunal requires " +
    n +
    " compatible cards from two lanes. One vote each. Ties release everyone.</p>";
  t.p.forEach((p, i) => {
    let cards = t.cards
        .map((c, j) => (c.found && c.mask & (1 << i) ? j : -1))
        .filter((j) => j >= 0)
        .sort(
          (x, y) =>
            Number(t.cards[y].checkedOut) - Number(t.cards[x].checkedOut),
        ),
      ok = cards.length >= n && new Set(cards.map((k) => k % 3)).size >= 2;
    html +=
      "<div class=row><span>" +
      label(i) +
      (p.bot ? " • bot" : "") +
      (p.activity
        ? '<br><span style="font-size:12px;color:#85dedc">' +
          p.activity +
          "</span>"
        : "") +
      "</span><span>" +
      (i === t.ghost || p.dead
        ? "Spirit"
        : cards.length + (cards.length === 1 ? " match" : " matches")) +
      "</span>" +
      (i === id
        ? "You"
        : p.bot
          ? ""
          : btn(muted[i] ? "Unmute" : "Mute", `muted[${i}]=!muted[${i}]`)) +
      (q === 4 &&
      ok &&
      i !== id &&
      !spirit &&
      !p.dead &&
      i !== t.ghost &&
      a.vote < 0
        ? btn(
            "File " +
              cards
                .slice(0, n)
                .map((k) => k + 1)
                .join("+"),
            `act('vote',${i})`,
            "gold",
          )
        : "") +
      "</div>";
  });
  set(book, html);
}
function rect(g, x, y, w, h, r, col) {
  g.fillStyle = col;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}
function oval(g, x, y, w, h, col) {
  g.fillStyle = col;
  g.beginPath();
  g.ellipse(x, y, w, h, 0, 0, 7);
  g.fill();
}
function doll(g, L, wave, talk, spirit) {
  let [title, skin, eye, hair, coat, beard, spec, hat] = L,
    ink = "#162033",
    face = skins[skin],
    suit = spirit ? "#81fff4" : colors[coat];
  g.save();
  oval(g, 0, 0, 23, 6, "#00132b55");
  g.translate(0, -3 - Math.abs(wave) * 4);
  for (let s of [-1, 1]) {
    oval(g, s * 10, 3 * s * wave, 8, 5, ink);
    oval(g, s * 21, -16 + wave * s * 5, 6, 8, face);
  }
  let grad = g.createRadialGradient(-8, -30, 3, 1, -20, 25);
  grad.addColorStop(0, "#fff");
  grad.addColorStop(0.35, suit);
  grad.addColorStop(1, spirit ? "#2eafcf" : "#492c50");
  oval(g, 0, -19, 23, 20, grad);
  g.save();
  g.translate(0, -14);
  g.rotate(-0.42);
  rect(g, -19, -3, 38, 5, 2, "#ffd36b");
  g.restore();
  oval(g, 10, -16, 4, 4, "#fff3c8");
  oval(g, 0, -34, 21, 19, face);
  if (+hair) {
    for (let i = -2; i <= 2; i++)
      oval(
        g,
        i * 8,
        -50 + i * i * 1.2,
        7,
        5 + Number(hair),
        ["", ink, "#954c34", "#eba543"][hair],
      );
  }
  if (+beard) oval(g, 0, -23, 13, 8, "#723e30");
  for (let s of [-1, 1]) {
    oval(g, s * 9, -34, 2 + Number(eye), 4, ink);
    oval(g, s * 9 + 1, -36, 1, 1, "white");
    if (+spec) {
      g.strokeStyle = ink;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(s * 9, -34, 8, 0, 7);
      g.stroke();
    }
  }
  oval(g, 0, -26, 4, talk ? 5 : 1.5, ink);
  if (+hat === 1) {
    rect(g, -17, -59, 34, 8, 4, "#ffcf54");
    for (let i = -1; i <= 1; i++) oval(g, i * 13, -60, 4, 6, "#ffdf63");
  }
  if (+hat === 2) {
    rect(g, -18, -55, 36, 5, 2, ink);
    rect(g, -11, -70, 22, 18, 4, ink);
    rect(g, -11, -60, 22, 5, 1, suit);
  }
  g.restore();
}
let points = {};
function draw(ms) {
  requestAnimationFrame(draw);
  let w = (c.width = innerWidth),
    h = (c.height = innerHeight),
    g = ctx,
    u = ms * 0.001,
    unit = Math.max(24, Math.min(w / 29, h / 17)) * zoom,
    xx = a ? a.x : Math.sin(u * 0.2) * 8,
    zz = a ? a.z : 3;
  let X = (x) => w * 0.5 + (x - xx) * unit,
    Y = (z) => h * 0.55 - (z - zz) * unit * 0.68;
  if (world) {
    world.render(ms, v, look, zoom, g, w, h, near, label);
    if (me?.chill || me?.scent > 0) {
      let aura = g.createRadialGradient(
        w * 0.5,
        h * 0.5,
        h * 0.22,
        w * 0.5,
        h * 0.5,
        w * 0.63,
      );
      aura.addColorStop(0, "#1aedee00");
      aura.addColorStop(1, me.chill ? "#83eaffaa" : "#801564b0");
      g.fillStyle = aura;
      g.fillRect(0, 0, w, h);
    }
    if (t?.phase === 2) rect(g, 0, 0, w, h, 0, "#020815fe");
  } else {
    let bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#163650");
    bg.addColorStop(1, "#167581");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    for (let j = 0; j < 180; j++)
      rect(
        g,
        (j * 137 + u * 11) % w,
        ((j * 317) % h) + Math.sin(u + j) * 4,
        14 + (j % 30),
        3,
        2,
        "#90fff32b",
      );
    let base = a ? Sealand.floor(a.z) * 40 : 0;
    let top = 10;
    Y = (z) => h * 0.55 - (z + base - zz) * unit * 0.68;
    for (let [lo, hi, col] of [
      [5, top, "#39536a"],
      [-3, 5, "#71465a"],
      [-11, -3, "#34616b"],
    ]) {
      rect(g, X(-16), Y(hi), unit * 32, Y(lo) - Y(hi) + 15, 10, "#142840");
      rect(g, X(-16), Y(hi), unit * 32, Y(lo) - Y(hi), 10, col);
      for (let i = lo; i < hi; i++)
        rect(g, X(-16), Y(i), 32 * unit, 2, 0, "#07152235");
      for (let i = -15; i <= 15; i += 3)
        rect(g, X(i), Y(hi), unit * 2, 3, 1, "#eabd7155");
      g.font = "900 " + unit + "px system-ui";
      g.fillStyle = "#ffffff12";
      g.textAlign = "center";
      g.fillText(
        lo === 5 ? "OPERATIONS" : lo === -3 ? "HOTEL SEALAND" : "TENDER BAY",
        X(0),
        Y((lo + hi) / 2),
      );
    }
    for (let s of [-15, 15])
      for (let j = -10; j < top; j += 3) {
        rect(g, X(s) - 4, Y(j) - 22, 8, 25, 3, "#17283b");
        oval(g, X(s), Y(j) - 22, 6, 6, "#ffdb87");
      }
    let boat =
      Y(t && t.phase >= 2 && t.phase < 5 ? -22 : -12) + Math.sin(u * 2) * 5;
    rect(g, X(-3), boat, unit * 6, unit * 1.5, unit * 0.7, "#eb7655");
    rect(g, X(-2.8), boat - 5, unit * 5.6, unit, unit * 0.45, "#ffeaca");
    rect(g, X(-1), boat - 14, unit * 2, unit, 8, "#296483");
    function tag(x, y, str, col) {
      g.font = "bold 13px system-ui";
      let tw = g.measureText(str).width + 18;
      rect(g, x - tw / 2, y - 17, tw, 24, 7, "#081c30e6");
      g.fillStyle = col;
      g.fillText(str, x, y);
    }
    Y = (z) => h * 0.55 - (z - zz) * unit * 0.68;
    if (t && t.phase !== 2 && t.phase !== 0) {
      for (let d of [-1, 1]) {
        for (let l of [-1, 1])
          for (let [cx, len] of [
            [3.7, 7.4],
            [13.4, 5.6],
          ])
            rect(
              g,
              X(cx * l) - (unit * len) / 2,
              Y(base + 2 * d),
              unit * len,
              6,
              1,
              "#ffdb99",
            );
        rect(
          g,
          X(0),
          Y(base + (d > 0 ? 10 : -2)),
          6,
          unit * 8 * 0.68,
          0,
          "#ffdb99",
        );
      }
      v.sites.forEach((s, k) => {
        if (!valid(k) || Hotel.floor(k) !== base / 40) return;
        let x = X(v.sx[k]),
          y = Y(v.sz[k]),
          col =
            k < 9
              ? "#ffa6c5"
              : k < 12
                ? "#ffcf69"
                : k < 17
                  ? "#6ce9dc"
                  : "#fff2cc",
          done =
            k < 9
              ? t.cards[k]?.found
              : k < 12
                ? t.repairs & (1 << (k - 9))
                : k < 17
                  ? t.ward & (1 << (k - 12))
                  : false;
        oval(g, x, y, 31, 12, k === near ? col : "#04162755");
        rect(g, x - 16, y - 27, 32, 28, 6, "#102337");
        rect(g, x - 15, y - 29, 30, 7, 3, col);
        g.font = "bold 17px system-ui";
        g.fillStyle = col;
        g.fillText(done ? "✓" : "?⌁✧♢⌁✧♢⌁✧⚡⚙≡♥♛•••⚓◉↕♫⚙★⚡"[k], x, y - 4);
        tag(x, y - 38, (done ? "✓ " : "") + s, col);
      });
      t.p
        .map((p, i) => ({ ...p, i }))
        .sort((p, q) => q.z - p.z)
        .forEach((p) => {
          let i = p.i,
            sp = p.dead || i === t.ghost;
          if (p.aboard || (sp && id !== i && !a.dead && t.ghost !== id)) return;
          let pt = points[i] || [p.x, p.z],
            d = Math.hypot(pt[0] - p.x, pt[1] - p.z);
          pt[0] += (p.x - pt[0]) * 0.32;
          pt[1] += (p.z - pt[1]) * 0.32;
          points[i] = pt;
          let x = X(pt[0]),
            y = Y(pt[1]);
          g.save();
          g.translate(x, y);
          g.scale(unit / 41, unit / 41);
          if (i === id) oval(g, 0, 0, 29, 9, "#ffdd7799");
          if (sp) g.globalAlpha = 0.75;
          doll(
            g,
            p.look.split(""),
            Math.sin(u * (d > 0.04 ? 14 : 3)) * (d > 0.04 ? 1 : 0.22),
            p.talk > 0,
            sp,
          );
          g.restore();
          tag(
            x,
            y - unit * 2,
            (p.shine > 0 ? "✦ " : "") + label(i),
            i === id ? "#ffdc71" : "white",
          );
        });
      if (t.dark > 0) rect(g, 0, 0, w, h, 0, "#020d22bd");
      if (t.burst > 0)
        for (let j = 0; j < 140; j++)
          rect(
            g,
            (j * 347) % w,
            (j * 211 + ms * 0.24) % h,
            6,
            9,
            1,
            colors[j % 6],
          );
    } else if (t && t.phase === 2) rect(g, 0, 0, w, h, 0, "#020815f9");
  }
  if (
    t &&
    t.phase >= 3 &&
    t.phase <= 5 &&
    t.dark <= 0 &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    g.strokeStyle = "#cfe7ff40";
    g.lineWidth = 1;
    g.beginPath();
    for (let i = 0; i < 116; i++) {
      let x = (w * 2 + i * 171.17 - ((u * 107) % w)) % w,
        y = (i * 31.7 + u * 462) % h;
      g.moveTo(x, y);
      g.lineTo(x - 3, y + 12);
    }
    g.stroke();
  }
  mini(g, w, h, u);
  if ($("preview")) {
    let b = $("preview").getContext("2d");
    b.clearRect(0, 0, 240, 236);
    b.save();
    b.translate(120, 212);
    b.scale(2.8, 2.8);
    doll(b, look, Math.sin(u * 4) * 0.6, false, false);
    b.restore();
  }
}
menu();
requestAnimationFrame(draw);
if (token) join();
