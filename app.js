(function(){
"use strict";
var $=function(i){return document.getElementById(i)};
var KC="bomba.cfg",KH="bomba.hist",STALE=15000;
var cfg={url:"",usr:"",base:"bomba/grupo01"};
var H={log:[],pump:[],count:0};
var msgs=[];                                   // só em memória
var sent=null,sentAt=0,touched=false;
var client=null,brokerOk=false,connecting=false,connAt=0,lastLive=0,espOnline=null,st=null,prev=null;

function load(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
var c=load(KC);if(c&&typeof c==="object")cfg=Object.assign(cfg,c);
var h=load(KH);if(h&&Array.isArray(h.log)&&Array.isArray(h.pump)){H=h;H.count=+H.count||0}
function fmt(t){return new Date(t).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit"})}
function ev(x){H.log.unshift({t:Date.now(),x:x});H.log=H.log.slice(0,100);save(KH,H);renderLists()}

/* abertura e navegação */
$("hlogo").src=$("slogo").src;
setTimeout(function(){$("splash").classList.add("hide")},2400);
$("splash").onclick=function(){this.classList.add("hide")};
$("tabs").onclick=function(e){var b=e.target.closest("button");if(!b)return;
  [].forEach.call(document.querySelectorAll(".view"),function(v){v.classList.toggle("on",v.id==="v-"+b.dataset.t)});
  [].forEach.call($("tabs").children,function(x){x.classList.toggle("on",x===b)});window.scrollTo(0,0)};

/* MQTT sobre WebSocket */
function connect(pwd){
  if(client){try{client.end(true)}catch(e){}client=null}
  brokerOk=false;espOnline=null;lastLive=0;
  if(!cfg.url){render();return}
  if(!/^wss?:\/\//i.test(cfg.url)){$("ctext").textContent="URL deve começar com ws:// ou wss://";return}
  connecting=true;connAt=Date.now();
  try{client=mqtt.connect(cfg.url,{username:cfg.usr||undefined,password:pwd||undefined,clientId:"web-"+Math.random().toString(16).slice(2,10),reconnectPeriod:3000,connectTimeout:10000,clean:true})}
  catch(e){connecting=false;render();return}
  var base=cfg.base.replace(/\/+$/,"");
  client.on("connect",function(){brokerOk=true;connecting=false;connAt=Date.now();client.subscribe([base+"/state",base+"/online"]);render()});
  client.on("close",function(){if(brokerOk)ev("Conexão com o broker perdida");brokerOk=false;render()});
  client.on("error",render);
  client.on("message",function(topic,payload,pkt){
    var s=payload.toString();
    msgs.unshift({t:Date.now(),x:topic.slice(base.length+1)+": "+s.slice(0,140)});msgs=msgs.slice(0,30);
    if(topic===base+"/online"){
      var on=s.trim()==="1";
      if(espOnline!==null&&on!==espOnline)ev(on?"ESP32 conectou":"ESP32 desconectou");
      espOnline=on;if(!pkt.retain)lastLive=Date.now();
    }else if(topic===base+"/state"){
      var j;try{j=JSON.parse(s)}catch(e){renderLists();return}   // JSON inválido é ignorado
      if(!j||typeof j!=="object"){return}
      st={water:!!j.water,pump:!!j.pump,red:!!j.red,green:!!j.green,fault:typeof j.fault==="string"&&j.fault?j.fault:"",blocked:!!j.blocked,clock:typeof j.clock==="string"?j.clock.slice(0,5):"",cfg:pcfg(j.cfg)};
      if(!pkt.retain)lastLive=Date.now();
      track(st);syncForm();
    }
    render();renderLists();
  });
}
function track(n){
  var last=H.pump[H.pump.length-1];
  if(!prev){if(!last||last.v!==n.pump){H.pump.push({t:Date.now(),v:n.pump});H.pump=H.pump.slice(-41)}}
  else{
    if(n.water!==prev.water)ev(n.water?"Sensor detectou água":"Sensor sem água");
    if(n.pump!==prev.pump){ev(n.pump?"Bomba ligou":"Bomba desligou");H.pump.push({t:Date.now(),v:n.pump});H.pump=H.pump.slice(-41);if(n.pump)H.count++}
    if(n.fault&&n.fault!==prev.fault)ev("Falha: "+n.fault);
    if(!n.fault&&prev.fault)ev("Falha encerrada");
    save(KH,H);
  }
  prev=n;
}

/* renderização */
function stale(){
  if(!cfg.url)return false;
  if(!brokerOk||espOnline===false)return true;
  return Date.now()-Math.max(lastLive,connAt)>STALE;
}
function render(){
  var fail=stale(),dot=$("dot"),ct=$("ctext");
  $("alert").className=cfg.url&&fail?"show":"";
  if(!cfg.url){dot.className="dot";ct.textContent="Não configurado"}
  else if(brokerOk&&!fail){dot.className="dot ok";ct.textContent="Conectado · "+cfg.base}
  else if(connecting&&!brokerOk){dot.className="dot";ct.textContent="Conectando…"}
  else{dot.className="dot bad";ct.textContent=brokerOk?"ESP32 sem comunicação":"Desconectado"}
  $("ov1").className="card"+(fail&&st?" stale":"");$("ov2").className="card"+(fail&&st?" stale":"");
  var tx=$("tankTxt"),ring=$("ring"),g=$("gtxt");
  if(!st){
    tx.textContent="Aguardando dados";tx.className="big mut";g.textContent="—";g.className="mut";$("drop").setAttribute("fill","#9aa8a0");
    ring.style.strokeDasharray="0 402";$("water").style.transform="translateY(84px)";
    $("pumpTxt").textContent="—";$("pill").className="pill";$("pico").setAttribute("class","pico");$("reason").textContent="Aguardando dados";$("faultTxt").textContent="—";$("faultTxt").className="mut";
    ["R","G"].forEach(function(k){$("led"+k).classList.remove("on");$("tag"+k).textContent="—";$("tag"+k).className="tag"});
  }else{
    var w=st.water,L=w?80:18,col=w?"#1f8f3f":"#d63a3a";
    tx.textContent=w?"Reservatório cheio":"Enchendo reservatório";tx.className="big "+(w?"ok":"bad");
    g.textContent=w?"Cheio":"Sem água";g.className=w?"ok":"bad";$("drop").setAttribute("fill",w?"#4ab3e8":"#d63a3a");
    ring.style.stroke=col;ring.style.strokeDasharray=(402*L/100)+" 402";   // arco ilustrativo (sensor é binário)
    $("water").style.transform="translateY("+(84-84*L/100)+"px)";
    $("pumpTxt").textContent=st.pump?"Ligada":"Desligada";$("pill").className="pill"+(st.pump?" on":"");$("pico").setAttribute("class","pico"+(st.pump?" on":""));
    $("reason").textContent=st.fault?"Falha: "+st.fault:st.blocked?"Fora do horário permitido":st.pump?"Sensor sem água":w?"Água no nível":"Aguardando sensor";
    $("faultTxt").textContent=st.fault||"Nenhuma";$("faultTxt").className=st.fault?"bad":"ok";
    [["R",st.red],["G",st.green]].forEach(function(p){$("led"+p[0]).classList.toggle("on",p[1]);$("tag"+p[0]).textContent=p[1]?"Aceso":"Apagado";$("tag"+p[0]).className="tag"+(p[1]?" on":"")});
  }
  $("cnt").textContent=H.count;chart();showApplied();
}
function chart(){
  var p=H.pump.slice(-40),x0=44,x1=312,yOn=22,yOff=78,o="";
  o+='<text x="4" y="'+(yOn+3)+'">Ligada</text><text x="4" y="'+(yOff+3)+'">Desligada</text>';
  o+='<line x1="'+x0+'" x2="'+x1+'" y1="'+yOn+'" y2="'+yOn+'" stroke="#dfe5e1"/><line x1="'+x0+'" x2="'+x1+'" y1="'+yOff+'" y2="'+yOff+'" stroke="#dfe5e1"/>';
  if(!p.length)o+='<text x="160" y="54" text-anchor="middle">Sem dados ainda</text>';
  else{
    var n=p.length,dx=n>1?(x1-x0)/n:(x1-x0),d="";
    p.forEach(function(q,i){var x=x0+i*dx,y=q.v?yOn:yOff;d+=(i?"L"+x+" "+(p[i-1].v?yOn:yOff)+" ":"M"+x+" "+y+" ")+"L"+x+" "+y+" "});
    d+="L"+x1+" "+(p[n-1].v?yOn:yOff);
    o+='<path d="'+d+'L'+x1+' '+yOff+'L'+x0+' '+yOff+'Z" fill="#1f8f3f" fill-opacity=".12"/><path d="'+d+'" fill="none" stroke="#1f8f3f" stroke-width="2.5" stroke-linejoin="round"/>';
    o+='<text x="'+x0+'" y="104">'+fmt(p[0].t).slice(0,11)+'</text><text x="'+x1+'" y="104" text-anchor="end">'+fmt(p[n-1].t).slice(0,11)+'</text>';
  }
  $("chart").innerHTML=o;
}
function fill(id,arr,empty){
  var u=$(id);u.innerHTML="";
  if(!arr.length){var l=document.createElement("li");l.className="mut";l.textContent=empty;u.appendChild(l);return}
  arr.forEach(function(e){var l=document.createElement("li"),t=document.createElement("time");t.textContent=fmt(e.t);l.appendChild(t);l.appendChild(document.createTextNode(e.x));u.appendChild(l)});
}
function renderLists(){fill("log",H.log,"Nenhum evento registrado");fill("msgs",msgs,"Aguardando mensagens")}
function topics(){var b=cfg.base.replace(/\/+$/,"");$("t1").textContent=b+"/state";$("t2").textContent=b+"/online";$("t3").textContent=b+"/config"}

/* ajustes remotos (horário e limites) */
function mm(v){return("0"+Math.floor(v/60)).slice(-2)+":"+("0"+v%60).slice(-2)}
function tm(s){var m=/^(\d\d):(\d\d)$/.exec(s||"");return m?(+m[1])*60+(+m[2]):null}
function num(v,a,b){v=+v;return v===v&&v>=a&&v<=b?Math.round(v):null}
function pcfg(c){
  if(!c||typeof c!=="object")return null;
  var o={sched:!!c.sched,start:num(c.start,0,1439),end:num(c.end,0,1439)};
  return(o.start===null||o.end===null)?null:o;
}
function same(a,b){return a.sched===b.sched&&a.start===b.start&&a.end===b.end}
function syncForm(){          // preenche o formulário com o que o ESP32 informou (só se ainda não editado)
  if(!st||!st.cfg||touched)return;var c=st.cfg;
  $("fSched").checked=c.sched;$("fStart").value=mm(c.start);$("fEnd").value=mm(c.end);
}
function showApplied(){
  var c=st&&st.cfg,s=$("cfgStatus");
  $("apply").disabled=!brokerOk;
  $("appliedTxt").textContent=!c?"Aguardando dados":c.sched?"Horário permitido: "+mm(c.start)+" às "+mm(c.end):"Sem limite de horário (funciona 24 h)";
  $("clockTxt").textContent=!st?"—":st.clock||"sem hora";
  if(sent&&c&&same(sent,c)){sent=null;touched=false;s.textContent="Confirmado pelo ESP32";s.className="ok";}
  else if(sent){var late=Date.now()-sentAt>15000;s.textContent=late?"Sem confirmação do ESP32":"Enviado, aguardando confirmação…";s.className=late?"bad":"mut"}
}
$("v-auto").addEventListener("input",function(){touched=true});
$("apply").onclick=function(){
  var s=$("cfgStatus"),o={sched:$("fSched").checked,start:tm($("fStart").value),end:tm($("fEnd").value)};
  if(o.start===null||o.end===null){s.textContent="Informe o horário de início e de fim.";s.className="bad";return}
  if(o.sched&&o.start===o.end){s.textContent="Início e fim não podem ser iguais.";s.className="bad";return}
  if(!client||!brokerOk){s.textContent="Sem conexão com o broker.";s.className="bad";return}
  client.publish(cfg.base.replace(/\/+$/,"")+"/config",JSON.stringify(o),{qos:1,retain:true},function(err){
    if(err){sent=null;s.textContent="Falha ao enviar.";s.className="bad"}});
  sent=o;sentAt=Date.now();s.textContent="Enviado, aguardando confirmação…";s.className="mut";
};

/* configurações */
$("gear").onclick=function(){$("cfg").classList.toggle("open")};
$("save").onclick=function(){
  cfg.url=$("url").value.trim();cfg.usr=$("usr").value.trim();cfg.base=$("base").value.trim()||"bomba/grupo01";
  save(KC,cfg);                          // a senha nunca é salva
  st=null;prev=null;msgs=[];sent=null;touched=false;$("cfg").classList.remove("open");topics();connect($("pwd").value);render();renderLists();
};
$("clr").onclick=function(){H.log=[];save(KH,H);renderLists()};
$("url").value=cfg.url;$("usr").value=cfg.usr;$("base").value=cfg.base;topics();
if(!cfg.url)$("cfg").classList.add("open");
renderLists();render();setInterval(render,1000);
if(cfg.url){if(cfg.usr){$("cfg").classList.add("open");$("ctext").textContent="Informe a senha para conectar"}else connect("")}
})();
