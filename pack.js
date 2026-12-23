const fs = require("node:fs");
const read = (file) => fs.readFileSync("web/" + file, "utf8");
let html = read("index.html");
const scripts = [
  "three.min.js",
  "peerjs.min.js",
  "night.js",
  "rooms.js",
  "guide.js",
  "fort.js",
  "client.js",
]
  .map(
    (file) =>
      "<script>\n" +
      read(file).replace(/<\/script/gi, "<\\/script") +
      "\n</script>",
  )
  .join("\n");
fs.writeFileSync(
  "Lords of Sealand.html",
  html.replace(
    "<!--bundle-->",
    () =>
      scripts +
      "\n<!-- Three.js\n" +
      read("THREE-LICENSE.txt") +
      "\nPeerJS\n" +
      read("PEER-LICENSE.txt") +
      "-->",
  ),
);
fs.mkdirSync("docs", { recursive: true });
fs.copyFileSync("Lords of Sealand.html", "docs/index.html");
