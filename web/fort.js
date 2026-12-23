// One scene for solo, LAN and hosted sessions. Canvas fallback runs on machines without WebGL.
function makeFort(canvas) {
  if (typeof THREE === "undefined") return null;
  const T = THREE;
  let renderer;
  try {
    renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(1.6, devicePixelRatio || 1));
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(48, 1, 0.1, 180);
  const sky = "#6886aa",
    ink = "#162641",
    teal = "#42efce",
    white = "#fff1d3",
    gold = "#ffc25a",
    red = "#ed5652",
    pink = "#ff82b0",
    lilac = "#bbb4ff";
  scene.background = new T.Color(sky);
  scene.fog = new T.FogExp2(sky, 0.021);
  const sun = new T.DirectionalLight("#ffe5c0", 2.45),
    ambient = new T.HemisphereLight("#feefff", "#8db2dc", 1.8),
    rim = new T.DirectionalLight("#9bd7ff", 1.6);
  sun.position.set(-9, 18, 10);
  rim.position.set(2, 6, -10);
  scene.add(sun, rim, ambient);
  const materials = new Map(),
    boxG = new T.BoxGeometry(),
    ballG = new T.SphereGeometry(1, 20, 14),
    cylG = new T.CylinderGeometry(0.5, 0.5, 1, 20),
    ringG = new T.TorusGeometry(1, 0.11, 8, 32);
  function group(parent, x = 0, y = 0, z = 0) {
    let obj = new T.Group();
    parent.add(obj);
    obj.position.set(x, y, z);
    return obj;
  }
  function mat(c) {
    if (typeof c !== "string") return c;
    if (!materials.has(c))
      materials.set(
        c,
        c.startsWith("!")
          ? new T.MeshBasicMaterial({ color: c.slice(1) })
          : new T.MeshStandardMaterial({ color: c, roughness: 0.49 }),
      );
    return materials.get(c);
  }
  function piece(root, g, c, x, y, z, w, h, d) {
    let m = new T.Mesh(g, mat(c));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    root.add(m);
    return m;
  }
  const box = (r, c, ...args) => piece(r, boxG, c, ...args),
    ball = (r, c, ...args) => piece(r, ballG, c, ...args),
    cyl = (r, c, x, y, z, w, h) => piece(r, cylG, c, x, y, z, w, h, w),
    ring = (r, c, x, y, z, w) => piece(r, ringG, c, x, y, z, w, w, w);
  function painted(w, h, draw) {
    let c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"), w, h);
    let texture = new T.CanvasTexture(c);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }
  const shade = new T.MeshBasicMaterial({
    map: painted(128, 128, (g) => {
      let a = g.createRadialGradient(64, 64, 18, 64, 64, 64);
      a.addColorStop(0, "#09102a95");
      a.addColorStop(1, "#09102a00");
      g.fillStyle = a;
      g.fillRect(0, 0, 128, 128);
    }),
    transparent: true,
    depthWrite: false,
  });
  const plane = new T.PlaneGeometry();
  function shadow(r, x, y, z, size) {
    let a = piece(r, plane, shade, x, y + 0.028, z, size, size, 1);
    a.rotation.x = -Math.PI / 2;
    return a;
  }
  function sign(r, text, x, y, z, w, h) {
    const tex = painted(1024, 160, (g, W, H) => {
      g.fillStyle = "#12253d";
      g.fillRect(0, 0, W, H);
      g.strokeStyle = "#e9b86d";
      g.lineWidth = 5;
      g.strokeRect(9, 9, W - 18, H - 18);
      g.fillStyle = "#ffe0a1";
      g.textAlign = "center";
      g.font = "bold 86px Georgia";
      g.fillText(text, 512, 111, 965);
    });
    return piece(
      r,
      plane,
      new T.MeshBasicMaterial({ map: tex }),
      x,
      y,
      z,
      w,
      h,
      1,
    );
  }
  let ocean = new T.PlaneGeometry(155, 155, 95, 95);
  ocean.rotateX(-Math.PI / 2);
  const water = new T.Mesh(
    ocean,
    new T.MeshPhongMaterial({
      color: "#176682",
      flatShading: true,
      shininess: 45,
      specular: "#5191bb",
    }),
  );
  scene.add(water);
  water.position.y = -2.5;
  const foam = Array.from({ length: 85 }, (_, j) =>
    ball(
      scene,
      j % 3 ? "#599eb2" : "#afd8de",
      Math.sin(j * 26) * 49,
      -2.3,
      Math.cos(j * 39) * 44,
      0.6 + (j % 3) * 0.5,
      0.055,
      0.11,
    ),
  );
  let boat = group(scene, 0, -1, 14);
  ball(boat, red, 0, 0, 0, 4.9, 1, 2.18);
  ball(boat, white, 0, 0.46, 0, 4.82, 0.97, 2.12);
  box(boat, ink, 0, 1.36, 0, 4.8, 1.12, 2.1);
  box(boat, white, 0, 1.99, 0, 5.3, 0.2, 2.43);
  for (let j = -2; j <= 2; j++) {
    box(boat, "!#ffce76", j * 0.89, 1.44, 1.07, 0.67, 0.61, 0.05);
    box(boat, "!#ffce76", j * 0.89, 1.44, -1.07, 0.67, 0.61, 0.05);
  }
  cyl(boat, red, 0.8, 2.48, 0, 0.63, 0.9);
  cyl(boat, ink, 0.8, 2.9, 0, 0.72, 0.18);
  cyl(boat, white, -0.45, 2.8, 0, 0.095, 1.85);
  box(boat, red, -0.05, 3.44, 0, 0.8, 0.45, 0.05);
  function height(z) {
    if (inGame) return 0;
    return (
      Math.max(0, Math.min(1, (z + 4) * 0.5)) +
      Math.max(0, Math.min(1.25, (z - 4) * 0.625)) +
      Math.max(0, Math.min(1, (z - 16) * 0.5))
    );
  }
  let inGame = false;
  const ground = group(scene),
    stations = group(scene),
    extras = group(scene);
  const plank = new Map();
  function floorMaterial(color) {
    if (!plank.has(color)) {
      let map = painted(1024, 64, (g, w, h) => {
        g.fillStyle = color;
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#08172925";
        g.fillRect(0, 0, w, 3);
        for (let i = 0; i < w; i += 128) {
          g.fillStyle = "#06152a29";
          g.fillRect(i, 0, 2, h);
          for (let j = 0; j < 2; j++) g.fillRect(i + 7, 14 + 34 * j, 3, 3);
        }
        for (let i = 0; i < 100; i++) {
          g.fillStyle = "#ffffff0a";
          g.fillRect(
            Math.random() * w,
            Math.random() * h,
            25 + Math.random() * 90,
            1,
          );
        }
      });
      plank.set(color, new T.MeshStandardMaterial({ map, roughness: 0.68 }));
    }
    return plank.get(color);
  }
  for (let j = -11; j <= 23; j++) {
    let col =
      j < -3 ? "#6b8797" : j < 5 ? "#af7366" : j < 17 ? "#627990" : "#667477";
    let a = box(
      ground,
      floorMaterial(col),
      0,
      height(j) - 0.17,
      -j,
      32,
      0.33,
      1.01,
    );
    a.rotation.x = Math.atan(height(j + 0.5) - height(j - 0.5));
    a.scale.z /= Math.cos(a.rotation.x);
    for (let s of [-1, 1]) {
      let y = height(j);
      box(ground, ink, s * 15.75, y - 2, -j, 0.6, 3.9, 1.02);
      let bar = box(ground, gold, s * 15.56, y + 0.82, -j, 0.095, 0.095, 1.3);
      bar.rotation.x = a.rotation.x;
      if (j % 2 === 0) {
        cyl(ground, ink, s * 15.56, y + 0.4, -j, 0.15, 1);
        ball(ground, "!#ffdf8b", s * 15.56, y + 0.97, -j, 0.145, 0.18, 0.145);
      }
      if (j >= -2 && j <= 3)
        box(ground, gold, s * 2.09, y + 0.025, -j, 0.095, 0.035, 1);
    }
    if (j >= -2 && j <= 3)
      box(ground, "#9a3759", 0, height(j) + 0.01, -j, 4.1, 0.02, 1.02);
  }
  for (let z of [-3, 5, 17])
    for (let side of [-1, 1]) {
      const x = side * 9;
      box(ground, ink, x, height(z) - 0.25, -z, 12, 0.53, 1.9);
      for (let f = -3; f <= 3; f++)
        box(
          ground,
          "#d3a26d",
          x,
          height(z + f * 0.3),
          -z - f * 0.3,
          12,
          0.1,
          0.33,
        );
    }
  for (let s of [-1, 1]) {
    for (let z of [-9, -2, 3, 9, 16, 20]) {
      let post = group(ground, s * 15, height(z), -z);
      cyl(post, ink, 0, 1.54, 0, 0.12, 3.1);
      cyl(post, gold, 0, 0.27, 0, 0.27, 0.54);
      cyl(post, ink, 0, 2.98, 0, 0.56, 0.12);
      cyl(post, "!#ffe6a1", 0, 3.3, 0, 0.41, 0.54);
      ball(post, ink, 0, 3.62, 0, 0.34, 0.19, 0.34);
      if (z === -2 || z === 9) {
        ring(post, red, -s * 0.25, 0.88, 0, 0.45);
        ring(post, white, -s * 0.25, 0.88, 0, 0.35);
      }
    }
    for (let z of [-10, 2, 12]) {
      let a = group(ground, 14.6 * s, height(z), -z);
      cyl(a, "#b45b43", 0, 0.38, 0, 0.82, 0.75);
      for (let j = 0; j < 7; j++) {
        let ang = (j * Math.PI * 2) / 7;
        ball(
          a,
          "#317966",
          Math.cos(ang) * 0.26,
          0.98,
          Math.sin(ang) * 0.26,
          0.17,
          0.48,
          0.18,
        ).rotation.z = -Math.cos(ang) * 0.8;
      }
    }
  }
  function hotel(z) {
    extras.clear();
    for (let s of [-1, 1]) {
      box(extras, "#ffdfab", 8 * s, 4.82, -z - 1.4, 16, 4.3, 2.3);
      box(extras, "#e15752", 8 * s, 7.12, -z - 1.4, 16, 0.35, 2.7);
      box(extras, ink, 8 * s, 6.53, -z - 0.1, 16, 0.19, 0.52);
      for (let i = 1; i <= 6; i++) {
        let x = 2.4 * i * s;
        box(extras, ink, x, 4.96, -z - 0.2, 1.55, 2.19, 0.32);
        box(extras, "!#ffd982", x, 4.98, -z + 0.01, 1.33, 1.92, 0.08);
        box(extras, ink, x, 4.98, -z + 0.07, 0.075, 1.92, 0.05);
        for (let j = -2; j <= 2; j++)
          box(
            extras,
            j % 2 ? red : white,
            x + j * 0.36,
            6,
            -z + 0.19,
            0.36,
            0.16,
            0.82,
          ).rotation.x = 0.35;
      }
      cyl(extras, white, 14 * s, 8, -z, 0.11, 6.5);
      box(extras, red, 14 * s + 1, 10.46, -z, 2, 1, 0.085);
      for (let i = 0; i < 8; i++) {
        let x = s * (2 * i + 0.7);
        ball(
          extras,
          i % 2 ? "!#ffaf67" : "!#ffef95",
          x,
          7.8 + 0.017 * (x - s * 7) ** 2,
          -z,
          0.125,
          0.17,
          0.125,
        );
      }
    }
    sign(extras, "H O T E L   S E A L A N D", 0, 7.76, -z + 0.6, 12, 1.85);
  }
  const levels = [],
    partitions = [],
    marks = [],
    bulbs = [];
  function buildLevel(f) {
    const deck = group(scene),
      base = f * 40;
    levels.push(deck);
    const wood = ["#724935", "#573943", "#233547"][f],
      panel = ["#247575", "#35446f", "#46677a"][f],
      carpet = ["#972e48", "#57418a", "#255867"][f];
    const lit = "!#ffd792";
    function wall(r, x, y, z, w, h, d) {
      box(r, panel, x, y, z, w, h, d);
      box(r, wood, x, 0.45, z, w + 0.03, 0.9, d + 0.03);
      for (const a of [0.1, 0.94, h - 0.08])
        box(r, gold, x, a, z, w + 0.05, 0.062, d + 0.065);
    }
    box(deck, ink, 0, -0.62, 0, 32, 1.14, 21.5);
    for (let j = -10; j <= 10; j++)
      box(
        deck,
        floorMaterial(f === 2 ? "#536573" : "#a86e51"),
        0,
        -0.051,
        j,
        31.8,
        0.1,
        1.003,
      );
    box(deck, carpet, 0, 0.009, 0, 31, 0.018, 3.3);
    for (let side of [-1, 1]) {
      for (let step of [1.4, 1.54])
        box(deck, gold, 0, 0.025, side * step, 31, 0.012, 0.04);
      for (let x = -14; x <= 14; x += 2)
        box(
          deck,
          "#f1c890",
          x,
          0.026,
          side * 1.22,
          0.13,
          0.01,
          0.13,
        ).rotation.y = 0.78;
      const mid = group(deck, 0, 0, side * 6.4);
      wall(mid, 0, 1.36, 0, 0.18, 2.72, 8.3);
      for (let direction of [-1, 1]) {
        const x = direction * 8,
          z = side * 6.45,
          room = group(deck, x, 0, z);
        const code = f * 4 + (side > 0 ? 2 : 0) + (direction > 0 ? 1 : 0);
        const color = [
          "#af3a47",
          "#185d68",
          "#365472",
          "#984e39",
          "#63509a",
          "#823952",
          "#197874",
          "#37598b",
          "#316476",
          "#38645e",
          "#434357",
          "#46627d",
        ][code];
        box(room, color, 0, 0.014, 0, 12, 0.022, 5.7);
        for (let j of [-1, 1]) {
          box(room, gold, 0, 0.028, j * 2.68, 11.7, 0.012, 0.048);
          box(room, gold, 5.84 * j, 0.028, 0, 0.04, 0.012, 5.4);
        }
        const partition = group(deck, 0, 0, side * 2.25);
        partitions.push({ partition, side });
        wall(partition, 3.64 * direction, 1.39, 0, 7.25, 2.78, 0.24);
        wall(partition, 13.35 * direction, 1.39, 0, 5.26, 2.78, 0.24);
        for (let j of [-1, 1]) {
          box(
            partition,
            wood,
            9 * direction + j * 1.74,
            1.54,
            0,
            0.22,
            3.08,
            0.42,
          );
          box(
            partition,
            lit,
            9 * direction + j * 1.74,
            1.62,
            0.22,
            0.1,
            1.22,
            0.07,
          );
          box(
            deck,
            gold,
            9 * direction + j * 1.74,
            0.065,
            side * 2.25,
            0.19,
            0.13,
            0.72,
          );
        }
        box(partition, wood, 9 * direction, 3.04, 0, 3.7, 0.24, 0.46);
        sign(partition, Hotel.names[code], direction * 4, 1.79, 0.18, 5, 0.86);
        box(deck, carpet, direction * 9, 0.033, side * 2.48, 3.1, 0.023, 2.38);
        for (let j of [-1, 1])
          box(
            deck,
            gold,
            direction * 9 + j * 1.47,
            0.054,
            side * 2.48,
            0.065,
            0.015,
            2.4,
          );
        // Window bays, brass rails and cutaway walls.
        if (side < 0) {
          wall(room, 0, 1.8, -4, 15.9, 3.6, 0.25);
          for (let j of [-5, 0, 5]) {
            box(room, wood, j, 2.18, -3.8, 3.36, 2.34, 0.2);
            box(room, "!#80b5d1", j, 2.18, -3.67, 3.08, 2.08, 0.06);
            box(room, ink, j, 2.18, -3.62, 0.09, 2.14, 0.08);
            box(room, ink, j, 2.18, -3.62, 3.1, 0.09, 0.08);
            for (let u of [-1, 1])
              box(room, carpet, j + 1.52 * u, 2, -3.46, 0.43, 2.84, 0.34);
          }
        } else box(room, wood, 0, 0.3, 4, 15.9, 0.6, 0.33);
        for (let j of [-1, 1]) {
          const pot = group(room, j * 6.5, 0, side * 2.67);
          cyl(pot, wood, 0, 0.39, 0, 0.75, 0.8);
          cyl(pot, gold, 0, 0.79, 0, 0.81, 0.07);
          for (let l = -1; l <= 1; l++)
            ball(
              pot,
              l ? "#237056" : "#46a268",
              l * 0.22,
              1.24,
              0,
              0.21,
              0.61,
              0.17,
            ).rotation.z = -l * 0.45;
        }
        if (code === 0 || code === 1 || code === 5) {
          // Dining room, lounge and private club
          for (let j of [-1, 1]) {
            const table = group(room, j * 2.9, 0, -1.92);
            cyl(table, wood, 0, 0.52, 0, 0.51, 1);
            cyl(table, white, 0, 1, 0, 1.98, 0.12);
            cyl(table, gold, 0, 1.31, 0, 0.12, 0.6);
            ball(table, lit, 0, 1.68, 0, 0.09, 0.21, 0.09);
            for (let b of [-1, 1]) {
              cyl(table, "#fbfbec", b * 0.58, 1.085, 0, 0.52, 0.05);
              box(table, wood, b * 1.35, 0.42, 0, 0.8, 0.8, 0.82);
              box(table, carpet, b * 1.67, 0.92, 0, 0.2, 1.1, 0.86);
            }
          }
        } else if (code === 4 || code === 6) {
          const bed = group(room, -direction * 4, 0, 0);
          box(bed, wood, 0, 0.35, 0, 3.7, 0.7, 4.7);
          box(bed, white, 0, 0.79, 0, 3.6, 0.36, 4.55);
          box(bed, wood, 0, 1, -2.28, 3.75, 2, 0.22);
          box(bed, carpet, 0, 1, 0.73, 3.63, 0.15, 2.95);
          box(bed, gold, 0, 1.09, 1.59, 3.65, 0.05, 0.14);
          for (let j of [-1, 1])
            ball(bed, white, j * 0.79, 1.11, -1.37, 0.74, 0.23, 0.5);
        } else if (f === 2) {
          for (let j of [-1, 1]) {
            const pipe = group(room, j * 3.5, 0, side * 2.8);
            cyl(pipe, ink, 0, 1, 0, 1.64, 2);
            for (let y of [0.3, 1.75, 2])
              cyl(pipe, y === 2 ? teal : gold, 0, y, 0, 1.69, 0.09);
            ring(pipe, red, 0, 1.13, 0.88, 0.37);
          }
          for (let l = -3; l <= 3; l++)
            box(
              room,
              l % 2 ? gold : ink,
              l * 0.45,
              0.043,
              side * 2,
              0.45,
              0.02,
              0.6,
            ).rotation.y = 0.18;
        } else {
          for (let l = -1; l <= 1; l++) {
            box(room, wood, l * 1.85, 0.64, side * 2.35, 1.8, 1.26, 1.08);
            for (let j of [0.35, 0.88])
              box(room, gold, l * 1.85, j, side * 2.35 + 0.55, 0.5, 0.1, 0.06);
            box(room, white, l * 1.85, 1.3, side * 2.35, 1.87, 0.09, 1.2);
          }
        }
        for (let u of [-1, 1]) {
          let lamp = group(room, 5 * u, 0, side * 2.6);
          cyl(lamp, gold, 0, 0.94, 0, 0.08, 1.83);
          cyl(lamp, lit, 0, 1.95, 0, 0.66, 0.58);
          cyl(lamp, ink, 0, 0.05, 0, 0.54, 0.1);
        }
      }
    }
    for (let d of [-1, 1])
      for (let z of [-6.36, 6.36]) wall(deck, 15.8 * d, 1.18, z, 0.18, 2.36, 8);
    const lift = group(deck, 0, 0, -1.84);
    box(lift, ink, 0, 1.62, 0, 3.45, 3.24, 0.8);
    for (let d of [-1, 1]) {
      box(lift, "#997852", d * 0.69, 1.4, 0.49, 1.33, 2.7, 0.16);
      box(lift, gold, d * 1.42, 1.4, 0.56, 0.09, 2.8, 0.12);
    }
    sign(lift, "L I F T    /    0" + (f + 1), 0, 3.1, 0.54, 3.42, 0.59);
    for (let j of [-1, 1])
      for (let x of [-13, -6, 6, 13]) {
        box(deck, wood, x, 0.14, j * 1.91, 0.29, 0.27, 0.28);
        ball(deck, lit, x, 0.41, j * 1.91, 0.13, 0.22, 0.13);
      }
    const trace = group(deck);
    marks.push(trace);
    for (let i = 0; i < 22; i++) {
      let an = (i * Math.PI) / 11;
      box(
        trace,
        white,
        Math.cos(an) * 0.99,
        0.064,
        Math.sin(an) * 0.65,
        0.18,
        0.04,
        0.086,
      ).rotation.y = -an;
    }
    for (let d of [-1, 1]) {
      box(trace, white, d * 0.63, 0.08, 0.78, 0.29, 0.05, 0.48);
      ball(trace, white, d * 1.08, 0.08, 0, 0.26, 0.04, 0.16);
    }
    for (let j = 0; j < 4; j++)
      box(
        trace,
        j % 2 ? ink : gold,
        1.32 + j * 0.36,
        0.08,
        -0.65,
        0.36,
        0.08,
        0.26,
      );
  }
  for (let f = 0; f < 3; f++) buildLevel(f);
  const torch = new T.PointLight("#ffe6b5", 16, 7);
  scene.add(torch);

  let mapKey = 0,
    props = [];
  function prop(k, x, z) {
    let a = group(stations, x, height(z), -z),
      col = k < 9 ? pink : k < 12 ? gold : k < 17 ? teal : white;
    shadow(a, 0, 0.01, 0, 2.8);
    let circle = ring(a, "!" + col, 0, 0.055, 0, 0.91);
    circle.rotation.x = -Math.PI / 2;
    if (k === 17) {
      for (let j = -1; j <= 1; j++)
        box(a, white, j * 0.68, 0.36, 0, 0.17, 0.78, 0.17);
      ring(a, red, 0, 0.84, 0, 0.47);
      return a;
    }
    if (k === 19 || k === 18) {
      box(a, ink, 0, 1.1, 0, 1.7, 2.2, 1);
      box(a, k === 19 ? "#6485a3" : "#c24354", 0, 1, 0.55, 1.45, 1.9, 0.15);
      for (let j = -3; j <= 3; j++)
        box(
          a,
          j % 2 === 0 ? white : red,
          j * 0.26,
          2.2,
          0.25,
          0.26,
          0.27,
          1.59,
        );
      box(a, ink, 0, 1.17, 0.68, 0.92, 0.67, 0.11);
      cyl(a, white, 0, 1.17, 0.78, 0.48, 0.2).rotation.x = Math.PI / 2;
      return a;
    }
    cyl(a, ink, 0, 0.36, 0, 1.05, 0.74);
    cyl(a, col, 0, 0.71, 0, 1.14, 0.13);
    cyl(a, gold, 0, 0.11, 0, 1.1, 0.06);
    let g = group(a, 0, 1.2, 0);
    if (k === 13) {
      ball(g, gold, 0, 0.04, 0, 0.36, 0.43, 0.36);
      cyl(g, gold, 0, -0.22, 0, 0.9, 0.13);
      ring(g, ink, 0, 0.51, 0, 0.12);
    } else if (k === 9 || k === 20) {
      cyl(g, ink, 0, 0.3, 0, 0.11, 1.4);
      ball(g, "!#ff7259", 0, 1, 0, 0.22, 0.22, 0.22);
      for (let i = 0; i < 3; i++)
        box(g, white, 0, i * 0.27, 0, 1 - i * 0.18, 0.09, 0.08);
    } else if (k === 11) {
      for (let i = -1; i <= 1; i += 2)
        cyl(g, gold, i * 0.34, 0.2, 0, 0.11, 1.27);
      for (let j = -1; j < 3; j++)
        box(g, white, 0, j * 0.31, 0, 0.66, 0.09, 0.11);
    } else if (k === 10 || k === 23) {
      ring(g, gold, 0, 0.1, 0, 0.45);
      for (let j = 0; j < 3; j++)
        box(g, ink, 0, 0.1, 0, 1.15, 0.085, 0.12).rotation.z =
          (j * Math.PI) / 3;
    } else if (k === 21) {
      box(g, gold, 0, 0.45, 0, 0.21, 1.79, 0.21);
      box(g, gold, 0.55, 1.3, 0, 1.31, 0.22, 0.21);
      cyl(g, ink, 1, 0.74, 0, 0.05, 1.08);
      ring(g, ink, 1, 0.11, 0, 0.18);
    } else if (k === 22) {
      cyl(g, red, 0, 0.15, 0, 0.54, 1.11).rotation.z = -0.65;
    } else if (k >= 14) {
      for (let j = -1; j <= 1; j++)
        box(g, white, j * 0.23, -0.06, 0, 0.27, 0.73, 0.27).rotation.z =
          -j * 0.31;
    } else if (k === 12) {
      ball(g, red, -0.16, 0.12, 0, 0.26, 0.29, 0.25);
      ball(g, red, 0.16, 0.12, 0, 0.26, 0.29, 0.25);
      box(g, red, 0, 0, 0, 0.5, 0.5, 0.4).rotation.z = 0.78;
    } else if (k % 3 === 1) {
      box(g, ink, 0, 0.08, 0, 0.91, 0.78, 0.39);
      box(g, "!" + teal, 0, 0.1, 0.21, 0.74, 0.56, 0.07);
      for (let j = -1; j <= 1; j++)
        box(g, ink, 0, 0.13 * j + 0.1, 0.26, 0.48, 0.035, 0.04);
    } else if (k % 3 === 2) {
      ball(g, "#8ccbec", 0, 0.19, 0, 0.4, 0.56, 0.12);
      ring(g, gold, 0, 0.19, 0.02, 0.43).scale.y = 0.59;
    } else {
      box(g, white, 0, 0.02, 0, 0.65, 0.72, 0.08).rotation.z = 0.22;
      ring(g, ink, 0.18, 0.23, 0.14, 0.25);
      box(g, ink, 0.4, -0.05, 0.14, 0.09, 0.42, 0.1).rotation.z = 0.7;
    }
    return a;
  }
  let guests = [],
    bodies = [];
  function guest(a, spirit, i) {
    const l = a.look.split("").map(Number),
      skin = spirit ? "#8af2e0" : skins[l[1]],
      coat = spirit ? "#66cfe7" : colors[l[4]],
      hair = [ink, ink, "#934727", "#e09945"][l[3]];
    let root = group(scene),
      body = group(root);
    shadow(root, 0, 0, 0, 1.97);
    let feet = [],
      arms = [];
    ball(body, coat, 0, 0.71, 0, 0.71, 0.65, 0.58);
    ball(body, skin, 0, 1.35, 0, 0.67, 0.635, 0.64);
    ball(body, gold, 0, 0.66, 0.32, 0.68, 0.11, 0.29).rotation.z = -0.42;
    ball(body, gold, 0.29, 0.58, 0.59, 0.115, 0.115, 0.047);
    for (let j of [-1, 1]) {
      feet.push(ball(root, ink, j * 0.31, 0.16, 0.1, 0.25, 0.165, 0.34));
      arms.push(ball(body, skin, j * 0.689, 0.67, 0, 0.177, 0.24, 0.185));
      ball(body, ink, j * 0.25, 1.41, 0.599, 0.06 + l[2] * 0.016, 0.123, 0.05);
      ball(body, white, j * 0.25 - 0.022, 1.46, 0.641, 0.03, 0.032, 0.018);
      ball(body, "#ea8a7a", j * 0.385, 1.266, 0.516, 0.09, 0.048, 0.036);
      if (l[6]) ring(body, ink, j * 0.24, 1.4, 0.68, 0.222);
    }
    if (l[6]) box(body, ink, 0, 1.41, 0.68, 0.12, 0.04, 0.05);
    if (l[3])
      for (let j = -3; j <= 3; j++)
        ball(
          body,
          hair,
          j * 0.18,
          1.894 - j * j * 0.03,
          0.13,
          0.19,
          0.155 + 0.019 * l[3],
          0.405,
        );
    if (l[5]) ball(body, hair, 0, 1.11, 0.524, 0.365, 0.232, 0.116);
    const mouth = ball(body, ink, 0, 1.184, 0.652, 0.098, 0.033, 0.028);
    if (l[7] === 1) {
      cyl(body, gold, 0, 2.01, 0, 0.96, 0.22);
      for (let j = 0; j < 7; j++) {
        let x = Math.sin(j * 0.897),
          z = Math.cos(j * 0.897);
        ball(body, gold, x * 0.4, 2.145, z * 0.4, 0.085, 0.169, 0.085);
      }
      ball(body, red, 0, 2.03, 0.47, 0.065, 0.083, 0.038);
    }
    if (l[7] === 2) {
      cyl(body, ink, 0, 2, 0, 1.14, 0.1);
      cyl(body, ink, 0, 2.26, 0, 0.8, 0.52);
      cyl(body, red, 0, 2.12, 0, 0.81, 0.1);
    }
    if (spirit) {
      let halo = ring(body, "!" + teal, 0, 2.49, 0, 0.38);
      halo.rotation.x = Math.PI / 2;
    }
    if (a.dead) root.scale.setScalar(0.56);
    let idRing = ring(root, "!" + gold, 0, 0.07, 0, 0.81);
    idRing.rotation.x = Math.PI / 2;
    root.position.set(a.x, height(a.z), -a.z);
    return {
      root,
      body,
      feet,
      arms,
      mouth,
      idRing,
      key: a.look + spirit + a.dead,
    };
  }
  const phantom = group(scene);
  const vapor = new T.MeshBasicMaterial({
    transparent: true,
    color: 0x90f6ff,
    opacity: 0.35,
    depthWrite: false,
  });
  ball(phantom, vapor, 0, 1.7, 0, 0.68, 0.72, 0.68);
  ball(phantom, vapor, 0, 1.07, 0, 0.61, 0.6, 0.58);
  for (let j of [-1, 1])
    ball(phantom, "!#dfffff", j * 0.23, 1.8, 0.62, 0.065, 0.13, 0.065);
  const glints = Array.from({ length: 52 }, (_, i) =>
    box(scene, "!" + [gold, pink, teal][i % 3], 0, 0, 0, 0.1, 0.14, 0.07),
  );
  let w = 0,
    h = 0,
    last = 0;
  function render(ms, v, look, zoom, g, W, H, near, label) {
    let u = ms * 0.001,
      dt = Math.min(0.12, u - last);
    last = u;
    if (w !== W || h !== H) {
      w = W;
      h = H;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    const t = v?.t,
      q = t?.phase || 0,
      id = v?.id ?? 0,
      menu = !q || q === 6,
      who = t?.p[id],
      top = !t || t.p.length < 6 ? 17 : t.p.length < 9 ? 20 : 23;
    inGame = !menu;
    const floor = who ? Sealand.floor(who.z) : 0,
      base = floor * 40;
    ground.visible = extras.visible = menu;
    levels.forEach((level, i) => (level.visible = i === floor && !menu));
    partitions.forEach(({ partition, side }) => {
      const local = (who?.z || 0) - base;
      partition.scale.y =
        side > 0 ? (local < -2 ? 1 : 0.12) : local > 2 ? 0.12 : 1;
    });
    marks.forEach((trace, f) => {
      trace.visible = q >= 3 && Sealand.floor(v.sz[t.scene]) === f;
      if (trace.visible)
        trace.position.set(
          v.sx[t.scene] + (v.sx[t.scene] < 0 ? 1.9 : -1.9),
          0,
          -v.sz[t.scene] + base + 1,
        );
    });
    if (mapKey !== top || (v && !props.length)) {
      mapKey = top;
      hotel(top);
      stations.clear();
      props = [];
      if (v)
        v.sites.forEach((s, k) => {
          if (k !== 19 && (k >= 9 || k < Math.min(9, 2 * ((top - 8) / 3))))
            props[k] = prop(k, v.sx[k], v.sz[k] - Sealand.floor(v.sz[k]) * 40);
        });
    }
    props.forEach((o, k) => {
      o.visible = Sealand.floor(v.sz[k]) === floor;
      o.position.y = 0;
    });
    torch.visible = !menu;
    torch.intensity = t?.dark > 0 ? 25 : 4;
    if (who) torch.position.set(who.x, 2, -who.z + base);
    for (let j of ground.children) j.visible = -j.position.z <= top;
    const pos = ocean.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i),
        z = pos.getZ(i);
      pos.setY(
        i,
        0.17 * Math.sin(u * 1.5 + x * 0.82 + z * 0.4) +
          0.11 * Math.cos(u * 1.7 + z * 0.88),
      );
    }
    pos.needsUpdate = true;
    if (Math.floor(ms / 60) % 2 === 0) ocean.computeVertexNormals();
    foam.forEach((a, j) => {
      a.position.y = -2.39 + 0.11 * Math.sin(j + u * 1.6);
      a.scale.x = 1.1 + 0.9 * Math.sin(j + u);
    });
    boat.visible = menu || (floor === 0 && (q === 1 || q === 5));
    boat.rotation.y = menu ? 0 : Math.PI / 2;
    boat.position.x = menu ? 0 : 18;
    boat.position.z = menu ? 14.29 : 0;
    boat.position.y = -1.4 + Math.sin(u * 1.74) * 0.13;
    boat.rotation.z = Math.sin(u * 1.5) * 0.045;
    sun.intensity = t?.dark > 0 ? 0.17 : q >= 3 && q <= 5 ? 1.73 : 2.42;
    ambient.intensity = t?.dark > 0 ? 0.45 : 1.72;
    stations.visible = !menu && q !== 2;
    let spirit = t && (who.dead || id === t.ghost),
      anchor;
    for (let i = 0; i < 12; i++) {
      let a = t?.p[i],
        o = guests[i];
      if (!a || menu) {
        if (o) o.root.visible = false;
        continue;
      }
      let dead = a.dead || i === t.ghost;
      if (!o || o.key !== a.look + dead + a.dead) {
        if (o) scene.remove(o.root);
        o = guests[i] = guest(a, dead, i);
      }
      o.root.visible =
        (i === id ||
          spirit ||
          Sealand.room(who.x, who.z) === Sealand.room(a.x, a.z)) &&
        (!dead || spirit) &&
        !a.aboard &&
        Sealand.floor(a.z) === floor;
      let p = o.root.position,
        dx = a.x - p.x,
        dz = -a.z + base - p.z,
        move = Math.min(1, Math.hypot(dx, dz) * 3),
        f = 1 - Math.exp(-dt * 16);
      if (Math.abs(dz) > 15) f = 1;
      p.x += dx * f;
      p.z += dz * f;
      p.y = height(-p.z) + (dead ? 0.4 + 0.14 * Math.sin(u * 3) : 0);
      if (move > 0.18) {
        let angle = Math.atan2(dx, dz) - o.root.rotation.y;
        o.root.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * f;
      }
      let wave = Math.sin(u * 14) * move;
      o.body.position.y = Math.abs(wave) * 0.12;
      o.body.scale.y = 1 + 0.019 * Math.sin(u * 4 + i) + 0.04 * wave;
      o.feet[0].position.z = 0.1 + 0.23 * wave;
      o.feet[1].position.z = 0.1 - 0.23 * wave;
      o.arms[0].position.z = -0.3 * wave;
      o.arms[1].position.z = 0.3 * wave;
      o.mouth.scale.y = a.talk > 0 ? 0.105 : 0.035;
      o.idRing.visible = i === id;
      if (i === id) anchor = p;
    }
    if (menu) {
      camera.position.set(20 + Math.sin(u * 0.14) * 4, 14, 29);
      camera.lookAt(0, 2, -3);
      scene.fog.density = 0.018;
    } else {
      let z = zoom === 1 ? 1 : 0.58;
      camera.position.set(anchor.x, anchor.y + 12.65 * z, anchor.z + 10.4 * z);
      camera.lookAt(anchor.x, anchor.y + 0.49, anchor.z - 0.45);
      scene.fog.density = 0.021;
    }
    glints.forEach((o, j) => {
      o.visible = t?.burst > 0;
      if (o.visible) {
        let d = 3 - t.burst;
        o.position.set(
          6 + Math.cos(j) * d * 2,
          2 + 4 * Math.sin(d * 1.05) + Math.cos(j * 11),
          -4 + Math.sin(j) * d * 2,
        );
        o.rotation.x = u * 5 + j;
        o.rotation.z = u + j;
      }
    });
    phantom.visible = false;
    if (
      !menu &&
      t.ghost >= 0 &&
      !spirit &&
      t.p[t.ghost].glint > 0 &&
      Sealand.floor(t.p[t.ghost].z) === floor
    ) {
      phantom.visible = true;
      let gh = t.p[t.ghost];
      phantom.position.set(gh.x, 0.16 * Math.sin(12 * u), base - gh.z);
      vapor.opacity = 0.27 + 0.14 * Math.sin(u * 17);
    }
    renderer.render(scene, camera);
    if (menu) {
      let curtain = g.createLinearGradient(0, 0, 0, h);
      curtain.addColorStop(0, "#07183326");
      curtain.addColorStop(1, "#05152e8c");
      g.fillStyle = curtain;
      g.fillRect(0, 0, w, h);
      return;
    }
    let placed = [];
    function tag(pos, text, color, offset, priority = false) {
      let at = pos.clone();
      at.y += offset;
      at.project(camera);
      if (at.z > 1) return;
      let x = ((at.x + 1) * w) / 2,
        y = ((1 - at.y) * h) / 2;
      g.font = "bold 13px system-ui";
      let len = g.measureText(text).width + 16;
      if (x < 0 || x > w || y < 80 || y > h - 12) return;
      for (
        let n = 0;
        n < 4 &&
        placed.some(
          ([a, b, l]) =>
            Math.abs(x - a) < (len + l) / 2 && Math.abs(y - b) < 24,
        );
        n++
      )
        y -= 25;
      placed.push([x, y, len]);
      g.fillStyle = priority ? "#102941" : "#08182ed9";
      g.beginPath();
      g.roundRect(x - len / 2, y - 14, len, 23, 8);
      g.fill();
      g.fillStyle = color;
      g.textAlign = "center";
      g.fillText(text, x, y + 2);
    }
    guests.forEach((o, i) => {
      if (
        o.root.visible &&
        (i === id ||
          Sealand.room(who.x, who.z) === Sealand.room(t.p[i].x, t.p[i].z))
      )
        tag(
          o.root.position,
          (t.p[i].shine > 0 ? "✦ " : "") + label(i),
          id === i ? gold : white,
          2.65,
          true,
        );
    });
    if (Math.hypot(who.x, who.z - base) < 9)
      tag(
        new T.Vector3(0, 0, -1.8),
        "↕   LIFT    •    F" + (floor + 1),
        gold,
        3.65,
      );
    props.forEach((o, k) => {
      if (
        !o.visible ||
        (Sealand.room(who.x, who.z) !== Sealand.room(v.sx[k], v.sz[k]) &&
          k !== 17)
      )
        return;
      if (
        (o.position.distanceTo(anchor) > 14 && zoom === 1) ||
        (zoom !== 1 && o.position.distanceTo(anchor) > 8)
      )
        return;
      let done =
        k < 9
          ? t.cards[k]?.found
          : k < 12
            ? t.repairs & (1 << (k - 9))
            : k < 17
              ? t.ward & (1 << (k - 12))
              : false;
      tag(
        o.position,
        (k === near ? "E  " : done ? "✓ " : "") +
          (q >= 3 && t.scene === k ? "Crime scene" : v.sites[k]),
        k < 9 ? "#ffabcd" : k < 12 ? gold : k < 17 ? teal : white,
        k >= 18 ? 2.65 : 2.22,
      );
    });
    if (t.dark > 0) {
      let a = g.createRadialGradient(
        w * 0.5,
        h * 0.57,
        60,
        w * 0.5,
        h * 0.57,
        w * 0.42,
      );
      a.addColorStop(0, "#07102b00");
      a.addColorStop(1, "#07102be6");
      g.fillStyle = a;
      g.fillRect(0, 0, w, h);
    }
  }
  return { render };
}
