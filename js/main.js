import { KC, KH, save } from "./storage.js";
import { state } from "./state.js";
import { $, topics, initUI } from "./ui.js";
import { renderLists } from "./history.js";
import { initSchedule } from "./schedule.js";
import { render } from "./render.js";
import { connect } from "./mqtt-client.js";

initUI();
initSchedule();

/* configurações */
$("save").onclick = function () {
  state.cfg.url = $("url").value.trim();
  state.cfg.usr = $("usr").value.trim();
  state.cfg.base = $("base").value.trim() || "bomba/grupo01";
  save(KC, state.cfg); // a senha nunca é salva
  state.st = null;
  state.prev = null;
  state.msgs = [];
  state.sent = null;
  state.touched = false;
  $("cfg").classList.remove("open");
  topics();
  connect($("pwd").value);
  render();
  renderLists();
};

$("clr").onclick = function () {
  state.H.log = [];
  save(KH, state.H);
  renderLists();
};

$("url").value = state.cfg.url;
$("usr").value = state.cfg.usr;
$("base").value = state.cfg.base;
topics();
if (!state.cfg.url) $("cfg").classList.add("open");
renderLists();
render();
setInterval(render, 1000);
if (state.cfg.url) {
  if (state.cfg.usr) {
    $("cfg").classList.add("open");
    $("ctext").textContent = "Informe a senha para conectar";
  } else {
    connect("");
  }
}
