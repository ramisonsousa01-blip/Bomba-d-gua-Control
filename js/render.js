import { state, stale } from "./state.js";
import { $ } from "./ui.js";
import { chart } from "./history.js";
import { showApplied } from "./schedule.js";

/* renderização */
export function render() {
  const fail = stale(), dot = $("dot"), ct = $("ctext");
  $("alert").className = state.cfg.url && fail ? "show" : "";
  if (!state.cfg.url) {
    dot.className = "dot";
    ct.textContent = "Não configurado";
  } else if (state.brokerOk && !fail) {
    dot.className = "dot ok";
    ct.textContent = "Conectado · " + state.cfg.base;
  } else if (state.connecting && !state.brokerOk) {
    dot.className = "dot";
    ct.textContent = "Conectando…";
  } else {
    dot.className = "dot bad";
    ct.textContent = state.brokerOk ? "ESP32 sem comunicação" : "Desconectado";
  }
  $("ov1").className = "card" + (fail && state.st ? " stale" : "");
  $("ov2").className = "card" + (fail && state.st ? " stale" : "");
  const tx = $("tankTxt"), ring = $("ring"), g = $("gtxt");
  if (!state.st) {
    tx.textContent = "Aguardando dados";
    tx.className = "big mut";
    g.textContent = "—";
    g.className = "mut";
    $("drop").setAttribute("fill", "#9aa8a0");
    ring.style.strokeDasharray = "0 402";
    $("water").style.transform = "translateY(84px)";
    $("pumpTxt").textContent = "—";
    $("pill").className = "pill";
    $("pico").setAttribute("class", "pico");
    $("reason").textContent = "Aguardando dados";
    $("faultTxt").textContent = "—";
    $("faultTxt").className = "mut";
    ["R", "G"].forEach(function (k) {
      $("led" + k).classList.remove("on");
      $("tag" + k).textContent = "—";
      $("tag" + k).className = "tag";
    });
  } else {
    const w = state.st.water, L = w ? 80 : 18, col = w ? "#1f8f3f" : "#d63a3a";
    tx.textContent = w ? "Reservatório cheio" : "Enchendo reservatório";
    tx.className = "big " + (w ? "ok" : "bad");
    g.textContent = w ? "Cheio" : "Sem água";
    g.className = w ? "ok" : "bad";
    $("drop").setAttribute("fill", w ? "#4ab3e8" : "#d63a3a");
    ring.style.stroke = col;
    ring.style.strokeDasharray = (402 * L / 100) + " 402"; // arco ilustrativo (sensor é binário)
    $("water").style.transform = "translateY(" + (84 - 84 * L / 100) + "px)";
    $("pumpTxt").textContent = state.st.pump ? "Ligada" : "Desligada";
    $("pill").className = "pill" + (state.st.pump ? " on" : "");
    $("pico").setAttribute("class", "pico" + (state.st.pump ? " on" : ""));
    $("reason").textContent = state.st.fault
      ? "Falha: " + state.st.fault
      : state.st.blocked
        ? "Fora do horário permitido"
        : state.st.pump
          ? "Sensor sem água"
          : w
            ? "Água no nível"
            : "Aguardando sensor";
    $("faultTxt").textContent = state.st.fault || "Nenhuma";
    $("faultTxt").className = state.st.fault ? "bad" : "ok";
    [["R", state.st.red], ["G", state.st.green]].forEach(function (p) {
      $("led" + p[0]).classList.toggle("on", p[1]);
      $("tag" + p[0]).textContent = p[1] ? "Aceso" : "Apagado";
      $("tag" + p[0]).className = "tag" + (p[1] ? " on" : "");
    });
  }
  $("cnt").textContent = state.H.count;
  chart();
  showApplied();
}
