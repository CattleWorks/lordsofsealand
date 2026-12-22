// Direct browser rooms. Only Host online / Join online contact the signalling service.
class SailingRoom {
  constructor(code, onStatus) {
    this.host = !code;
    this.status = onStatus;
    this.seats = new Map();
    this.code =
      code ||
      Array.from(
        crypto.getRandomValues(new Uint8Array(12)),
        (b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32],
      ).join("");
    this.name = "sealand-private-" + this.code.toLowerCase();
    this.ticket =
      sessionStore.getItem(this.name) ||
      Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
        b.toString(16).padStart(2, "0"),
      ).join("");
    sessionStore.setItem(this.name, this.ticket);
  }
  open() {
    return new Promise((resolve, reject) => {
      let ready = false;
      const fail = (msg) => {
        if (ready) {
          this.status(msg);
          return;
        }
        clearTimeout(timer);
        this.closed = true;
        this.peer?.destroy();
        reject(Error(msg));
      };
      const timer = setTimeout(
        () => fail("No peer connection. Check the code or use LAN."),
        18000,
      );
      const done = () => {
        clearTimeout(timer);
        ready = true;
        resolve();
      };
      const guestId = "sealand-guest-" + this.ticket;
      const peer = (this.peer = new Peer(this.host ? this.name : guestId, {
        secure: true,
        debug: 0,
        config: { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] },
      }));
      peer.on("error", (e) => {
        if (!this.closed)
          fail(
            e.type === "peer-unavailable"
              ? "Room not found. Check the code."
              : "Connection problem. Try LAN or reopen the file.",
          );
      });
      peer.on("open", () => {
        if (this.host) {
          done();
          return;
        }
        const channel = (this.channel = peer.connect(this.name, {
          reliable: true,
          serialization: "json",
        }));
        channel.on("open", done);
        channel.on("data", (d) => {
          if (this.pending) {
            this.pending(d);
            this.pending = null;
          }
        });
        channel.on("close", () =>
          fail("Host disconnected. Reopen the file to reconnect."),
        );
        channel.on("error", () => fail("Peer connection failed. Try LAN."));
      });
      if (this.host)
        peer.on("connection", (channel) => {
          let seat = -1;
          channel.on("data", (o) => {
            if (!o || typeof o !== "object" || !channel.open) return;
            const n = this.game;
            if (!n) {
              channel.send({ error: "Waiting for host" });
              return;
            }
            if (seat < 0) {
              if (this.seats.has(channel.peer))
                seat = this.seats.get(channel.peer);
              else if (n.t.phase || n.p.length >= 12) {
                channel.send({ error: "Voyage full or already started." });
                return;
              } else {
                seat = n.add(o.name, o.look);
                this.seats.set(channel.peer, seat);
              }
            }
            n.input(seat, o);
            channel.send(n.view(seat));
          });
        });
    });
  }
  exchange(o) {
    if (this.host) {
      if (!this.game) {
        this.game = new Sealand();
        this.game.add(o.name, o.look);
      }
      if (o.op === "again" && this.game.t.phase === 6) {
        const list = this.game.p.slice(0, this.seats.size + 1);
        this.game = new Sealand();
        list.forEach((a) => this.game.add(a.name, a.look, a.bot));
      }
      this.game.input(0, { ...o, practice: "" });
      return this.game.view(0);
    }
    if (!this.channel?.open)
      throw Error("Host disconnected. Reopen the file to reconnect.");
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.pending = null;
        reject(Error("Waiting for the host"));
      }, 4000);
      this.pending = (d) => {
        clearTimeout(timeout);
        resolve(d);
      };
      this.channel.send(o);
    });
  }
}
