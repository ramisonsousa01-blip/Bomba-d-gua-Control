import { state } from "./state.js";
import { $ } from "./ui.js";

/* ajustes remotos (horário e limites) */
export function mm(v) {
  return ("0" + Math.floor(v / 60)).slice(-2) + ":" + ("0" + (v % 60)).slice(-2);
}

export function tm(s) {
  const m = /^(\d\d):(\d\d)$/.exec(s || "");
  return m ? (+m[1]) * 60 + (+m[2]) : null;
}

export function num(v, a, b) {
  v = +v;
  return v === v && v >= a && v <= b ? Math.round(v) : null;
}

export function pcfg(c) {
  if (!c || typeof c !== "object") return null;
  const o = { sched: !!c.sched, start: num(c.start, 0, 1439), end: num(c.end, 0, 1439) };
  return o.start === null || o.end === null ? null : o;
}

export function same(a, b) {
  return a.sched === b.sched && a.start === b.start && a.end === b.end;
}

export function syncForm() {
  // preenche o formulário com o que o ESP32 informou (só se ainda não editado)
  if (!state.st || !state.st.cfg || state.touched) return;
  const c = state.st.cfg;
  $("fSched").checked = c.sched;
  $("fStart").value = mm(c.start);
  $("fEnd").value = mm(c.end);
}

export function showApplied() {
  const c = state.st && state.st.cfg, s = $("cfgStatus");
  $("apply").disabled = !state.brokerOk;
  $("appliedTxt").textContent = !c
    ? "Aguardando dados"
    : c.sched
      ? "Horário permitido: " + mm(c.start) + " às " + mm(c.end)
      : "Sem limite de horário (funciona 24 h)";
  $("clockTxt").textContent = !state.st ? "—" : state.st.clock || "sem hora";
  if (state.sent && c && same(state.sent, c)) {
    state.sent = null;
    state.touched = false;
    s.textContent = "Confirmado pelo ESP32";
    s.className = "ok";
  } else if (state.sent) {
    const late = Date.now() - state.sentAt > 15000;
    s.textContent = late ? "Sem confirmação do ESP32" : "Enviado, aguardando confirmação…";
    s.className = late ? "bad" : "mut";
  }
}

export function initSchedule() {
  $("v-auto").addEventListener("input", function () {
    state.touched = true;
  });
  $("apply").onclick = function () {
    const s = $("cfgStatus");
    const o = { sched: $("fSched").checked, start: tm($("fStart").value), end: tm($("fEnd").value) };
    if (o.start === null || o.end === null) {
      s.textContent = "Informe o horário de início e de fim.";
      s.className = "bad";
      return;
    }
    if (o.sched && o.start === o.end) {
      s.textContent = "Início e fim não podem ser iguais.";
      s.className = "bad";
      return;
    }
    if (!state.client || !state.brokerOk) {
      s.textContent = "Sem conexão com o broker.";
      s.className = "bad";
      return;
    }
    state.client.publish(
      state.cfg.base.replace(/\/+$/, "") + "/config",
      JSON.stringify(o),
      { qos: 1, retain: true },
      function (err) {
        if (err) {
          state.sent = null;
          s.textContent = "Falha ao enviar.";
          s.className = "bad";
        }
      }
    );
    state.sent = o;
    state.sentAt = Date.now();
    s.textContent = "Enviado, aguardando confirmação…";
    s.className = "mut";
  };
}
