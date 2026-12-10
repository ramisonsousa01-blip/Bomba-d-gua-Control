import { KH, save } from "./storage.js";
import { state } from "./state.js";
import { $, fmt } from "./ui.js";

export function ev(x) {
  state.H.log.unshift({ t: Date.now(), x: x });
  state.H.log = state.H.log.slice(0, 100);
  save(KH, state.H);
  renderLists();
}

export function track(n) {
  const last = state.H.pump[state.H.pump.length - 1];
  if (!state.prev) {
    if (!last || last.v !== n.pump) {
      state.H.pump.push({ t: Date.now(), v: n.pump });
      state.H.pump = state.H.pump.slice(-41);
    }
  } else {
    if (n.water !== state.prev.water) {
      ev(n.water ? "Sensor detectou água" : "Sensor sem água");
    }
    if (n.pump !== state.prev.pump) {
      ev(n.pump ? "Bomba ligou" : "Bomba desligou");
      state.H.pump.push({ t: Date.now(), v: n.pump });
      state.H.pump = state.H.pump.slice(-41);
      if (n.pump) state.H.count++;
    }
    if (n.fault && n.fault !== state.prev.fault) {
      ev("Falha: " + n.fault);
    }
    if (!n.fault && state.prev.fault) {
      ev("Falha encerrada");
    }
    save(KH, state.H);
  }
  state.prev = n;
}

export function chart() {
  const p = state.H.pump.slice(-40), x0 = 44, x1 = 312, yOn = 22, yOff = 78;
  let o = "";
  o += '<text x="4" y="' + (yOn + 3) + '">Ligada</text><text x="4" y="' + (yOff + 3) + '">Desligada</text>';
  o += '<line x1="' + x0 + '" x2="' + x1 + '" y1="' + yOn + '" y2="' + yOn + '" stroke="#dfe5e1"/><line x1="' + x0 + '" x2="' + x1 + '" y1="' + yOff + '" y2="' + yOff + '" stroke="#dfe5e1"/>';
  if (!p.length) {
    o += '<text x="160" y="54" text-anchor="middle">Sem dados ainda</text>';
  } else {
    const n = p.length, dx = n > 1 ? (x1 - x0) / n : (x1 - x0);
    let d = "";
    p.forEach(function (q, i) {
      const x = x0 + i * dx, y = q.v ? yOn : yOff;
      d += (i ? "L" + x + " " + (p[i - 1].v ? yOn : yOff) + " " : "M" + x + " " + y + " ") + "L" + x + " " + y + " ";
    });
    d += "L" + x1 + " " + (p[n - 1].v ? yOn : yOff);
    o += '<path d="' + d + "L" + x1 + " " + yOff + "L" + x0 + " " + yOff + 'Z" fill="#1f8f3f" fill-opacity=".12"/><path d="' + d + '" fill="none" stroke="#1f8f3f" stroke-width="2.5" stroke-linejoin="round"/>';
    o += '<text x="' + x0 + '" y="104">' + fmt(p[0].t).slice(0, 11) + '</text><text x="' + x1 + '" y="104" text-anchor="end">' + fmt(p[n - 1].t).slice(0, 11) + "</text>";
  }
  $("chart").innerHTML = o;
}

export function fill(id, arr, empty) {
  const u = $(id);
  u.innerHTML = "";
  if (!arr.length) {
    const l = document.createElement("li");
    l.className = "mut";
    l.textContent = empty;
    u.appendChild(l);
    return;
  }
  arr.forEach(function (e) {
    const l = document.createElement("li"), t = document.createElement("time");
    t.textContent = fmt(e.t);
    l.appendChild(t);
    l.appendChild(document.createTextNode(e.x));
    u.appendChild(l);
  });
}

export function renderLists() {
  fill("log", state.H.log, "Nenhum evento registrado");
  fill("msgs", state.msgs, "Aguardando mensagens");
}
