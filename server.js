const http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto"),
  os = require("node:os");
const Night = require("./web/night.js");
const local = process.env.TEST_LOCAL === "1";
const port = Number(process.env.PORT || 47831);
const secret = () => crypto.randomBytes(18).toString("hex");
const master = secret(),
  pin = String(crypto.randomInt(100000, 1000000));
const ips = Object.values(os.networkInterfaces())
  .flat()
  .filter((a) => !a.internal && a.family === "IPv4")
  .map((a) => a.address);
const page = fs.readFileSync(path.join(__dirname, "Lords of Sealand.html"));
const lanPage = page
  .toString()
  .replace("<title>", '<meta name="sealand-lan" content="yes"><title>');
let n = new Night(),
  keys = [];
function handle(o) {
  let i = keys.indexOf(o.token);
  if (i === -1) {
    if (o.pin !== pin && o.pin !== master)
      return { error: "Check your invitation code." };
    if (!keys.length && o.pin !== master)
      return { error: "Waiting for the host to board." };
    if (n.t.phase || keys.length >= 12)
      return { error: "Voyage full or already underway." };
    i = n.add(o.name, o.look);
    keys.push(secret());
  }
  if (!i && o.op === "again" && n.t.phase === 6) {
    const guests = n.p.slice(0, keys.length);
    n = new Night();
    for (let a of guests) n.add(a.name, a.look, a.bot);
  }
  n.input(i, o);
  return {
    ...n.view(i),
    token: keys[i],
    ...(i === 0 ? { invite: pin, lan: ips[0] || "localhost" } : {}),
  };
}
let prev = performance.now();
setInterval(() => {
  let now = performance.now();
  n.tick(Math.min(0.2, (now - prev) * 0.001));
  prev = now;
}, 1000 / 50).unref();
const server = http.createServer((req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  if (req.method === "GET" && ["/", "/practice"].includes(req.url)) {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.end(req.url === "/" ? lanPage : page);
  }
  if (
    req.method !== "POST" ||
    req.url !== "/" ||
    req.headers["x-tender"] !== "1"
  ) {
    res.statusCode = 404;
    return res.end();
  }
  let body = "";
  req.setEncoding("utf8");
  req.on("data", (s) => {
    body += s;
    if (body.length > 32000) req.destroy();
  });
  req.on("end", () => {
    try {
      let o = JSON.parse(body);
      if (!o || typeof o !== "object") throw Error();
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(handle(o)));
    } catch {
      res.statusCode = 400;
      res.end();
    }
  });
});
server.on("error", (e) => {
  console.error(
    e.code === "EADDRINUSE"
      ? "A host is already running. Close that Terminal window first."
      : e.message,
  );
  process.exit(1);
});
server.listen(port, local ? "127.0.0.1" : "0.0.0.0", () => {
  const url = "http://127.0.0.1:" + port + "/#" + master + "-" + pin;
  console.log("Host link (keep private) " + url);
  if (!local)
    for (let ip of ips)
      console.log("Guest link   http://" + ip + ":" + port + "/");
  console.log(
    "Guest code   " +
      pin +
      "   •   Leave this window open. Press Control-C to stop.",
  );
  if (!local && process.argv.includes("--open"))
    require("node:child_process")
      .spawn("/usr/bin/open", [url], { stdio: "ignore" })
      .unref();
});
