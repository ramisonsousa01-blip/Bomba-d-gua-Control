import { KC, KH, load } from "./storage.js";

export const STALE = 15000;

export const state = {
  cfg: { url: "", usr: "", base: "bomba/grupo01" },
  H: { log: [], pump: [], count: 0 },
  msgs: [], // só em memória
  sent: null,
  sentAt: 0,
  touched: false,
  client: null,
  brokerOk: false,
  connecting: false,
  connAt: 0,
  lastLive: 0,
  espOnline: null,
  st: null,
  prev: null
};

const c = load(KC);
if (c && typeof c === "object") {
  state.cfg = Object.assign(state.cfg, c);
}

const h = load(KH);
if (h && Array.isArray(h.log) && Array.isArray(h.pump)) {
  state.H = h;
  state.H.count = +state.H.count || 0;
}

export function stale() {
  if (!state.cfg.url) return false;
  if (!state.brokerOk || state.espOnline === false) return true;
  return Date.now() - Math.max(state.lastLive, state.connAt) > STALE;
}
