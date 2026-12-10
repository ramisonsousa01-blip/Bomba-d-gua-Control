import { state } from "./state.js";

export function $(i) {
  return document.getElementById(i);
}

export function fmt(t) {
  return new Date(t).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
}

export function topics() {
  const b = state.cfg.base.replace(/\/+$/, "");
  $("t1").textContent = b + "/state";
  $("t2").textContent = b + "/online";
  $("t3").textContent = b + "/config";
}

export function initUI() {
  /* abertura e navegação */
  $("hlogo").src = $("slogo").src;
  setTimeout(function () {
    $("splash").classList.add("hide");
  }, 2400);
  $("splash").onclick = function () {
    this.classList.add("hide");
  };
  $("tabs").onclick = function (e) {
    const b = e.target.closest("button");
    if (!b) return;
    [].forEach.call(document.querySelectorAll(".view"), function (v) {
      v.classList.toggle("on", v.id === "v-" + b.dataset.t);
    });
    [].forEach.call($("tabs").children, function (x) {
      x.classList.toggle("on", x === b);
    });
    window.scrollTo(0, 0);
  };
  $("gear").onclick = function () {
    $("cfg").classList.toggle("open");
  };
}
