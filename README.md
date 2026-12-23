# Lords of Sealand

Open [Lords of Sealand](https://cattleworks.github.io/lordsofsealand/) in a desktop browser. To play offline, download [the bundled game](docs/index.html) and open the file locally. The [play guide](How%20to%20play.txt) covers controls, online invitations and win conditions. The HTML is self-contained for solo play and can also be served as a static file. Online rooms require internet access. The optional LAN server is independent of PeerJS.

## Same-network fallback

Use **Host on LAN.command** on the host Mac or run `node server.js` from this directory with Node.js 20 or newer. Open the private host link printed in Terminal. Give guests the guest address and six-digit code. Keep Terminal open. Control-C stops the server. LAN uses plain HTTP on TCP port 47831 for trusted local networks. Keep the port private. Browser microphone access may be unavailable over LAN HTTP. Text radio works without microphone permission.

## Development

- **web/night.js** implements the rules and bot decisions. **web/rooms.js** handles direct connections. **web/fort.js** renders the 3D scene. **web/client.js** provides input, interface, audio and the Canvas fallback.
- Run `node pack.js` after edits to regenerate the standalone HTML file and the Pages entry point in `docs`. Bundled Three.js 0.160.1 and PeerJS 1.5.5 include their licenses. No npm install or Unity tooling is required.
- Run `node Tests/hotel.js` to check navigation and abilities. Run `node Tests/rules.js` for seeded cases, endings and bot simulations. Start a disposable server with `TEST_LOCAL=1 node server.js` and pass the fragment after the host link's # to `node Tests/network.mjs` to test four simulated clients. The test consumes the room.

This private playtest uses a compact fort. The host is trusted. There is no account system or persistent reporting service.
