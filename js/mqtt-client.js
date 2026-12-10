import { state } from "./state.js";
import { $ } from "./ui.js";
import { ev, track, renderLists } from "./history.js";
import { pcfg, syncForm } from "./schedule.js";
import { render } from "./render.js";

/* MQTT sobre WebSocket */
export function connect(pwd) {
  if (state.client) {
    try {
      state.client.end(true);
    } catch (e) {}
    state.client = null;
  }
  state.brokerOk = false;
  state.espOnline = null;
  state.lastLive = 0;
  if (!state.cfg.url) {
    render();
    return;
  }
  if (!/^wss?:\/\//i.test(state.cfg.url)) {
    $("ctext").textContent = "URL deve começar com ws:// ou wss://";
    return;
  }
  state.connecting = true;
  state.connAt = Date.now();
  try {
    state.client = mqtt.connect(state.cfg.url, {
      username: state.cfg.usr || undefined,
      password: pwd || undefined,
      clientId: "web-" + Math.random().toString(16).slice(2, 10),
      reconnectPeriod: 3000,
      connectTimeout: 10000,
      clean: true
    });
  } catch (e) {
    state.connecting = false;
    render();
    return;
  }
  const base = state.cfg.base.replace(/\/+$/, "");
  state.client.on("connect", function () {
    state.brokerOk = true;
    state.connecting = false;
    state.connAt = Date.now();
    state.client.subscribe([base + "/state", base + "/online"]);
    render();
  });
  state.client.on("close", function () {
    if (state.brokerOk) ev("Conexão com o broker perdida");
    state.brokerOk = false;
    render();
  });
  state.client.on("error", render);
  state.client.on("message", function (topic, payload, pkt) {
    const s = payload.toString();
    state.msgs.unshift({ t: Date.now(), x: topic.slice(base.length + 1) + ": " + s.slice(0, 140) });
    state.msgs = state.msgs.slice(0, 30);
    if (topic === base + "/online") {
      const on = s.trim() === "1";
      if (state.espOnline !== null && on !== state.espOnline) {
        ev(on ? "ESP32 conectou" : "ESP32 desconectou");
      }
      state.espOnline = on;
      if (!pkt.retain) state.lastLive = Date.now();
    } else if (topic === base + "/state") {
      let j;
      try {
        j = JSON.parse(s);
      } catch (e) {
        renderLists();
        return; // JSON inválido é ignorado
      }
      if (!j || typeof j !== "object") return;
      state.st = {
        water: !!j.water,
        pump: !!j.pump,
        red: !!j.red,
        green: !!j.green,
        fault: typeof j.fault === "string" && j.fault ? j.fault : "",
        blocked: !!j.blocked,
        clock: typeof j.clock === "string" ? j.clock.slice(0, 5) : "",
        cfg: pcfg(j.cfg)
      };
      if (!pkt.retain) state.lastLive = Date.now();
      track(state.st);
      syncForm();
    }
    render();
    renderLists();
  });
}
