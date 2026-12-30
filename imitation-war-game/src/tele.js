// La television: guarda la partida, resuelve las rondas y reparte a cada movil lo que puede ver.
import{MW,MH,GW,GH,crearMundo,vestir,empaquetar,desempaquetar}from'./mapa.js';
import{COL,OSC,TIP,TAM,FN,crearLienzos,escudo,rot,flecha,trazo,pintar,talla}from'./dibujo.js';
import*as E from'./motor.js';import{$,CAPAS,LEN,esc,svg,muertos,mmss,pl,may,crearMapa,pitido}from'./util.js';
import{RedTele,nuevoCodigo}from'../net/red.js';import qrcode from'../net/qrcode.js';
const NOM=['Valdoria','Karesia','Norvania','Tirelia','Ostrania','Belmar'],CLAVE='imitation-war-game',{MOD,FAMS,RN}=E,Q=new URLSearchParams(location.search),RAPIDO=+Q.get('rapido')||1;
let S=null,M=null,W=null,fase='sala',tq=0,pausa=null,vel=1,capa='pol',sel=null,efT=[],red=null,redE='Conectando…',ie=0,te=0,dato=null,visto={},densidad=1,lentos=0,seg=-1,gracia=0,sucia=true,noticias=[];
let sala={codigo:nuevoCodigo(),modo:'m',nj:4,asi:[]};
const J=t=>sala.asi.find(a=>a.token==t),porPais=i=>sala.asi.find(a=>a.pais==i),jefe=()=>sala.asi.find(a=>a.on)||null;
// ---------- guardado
const guarda=()=>{try{localStorage.setItem(CLAVE,JSON.stringify({sala:{...sala,asi:sala.asi.map(a=>({...a,on:false}))},S:E.guardar(S),W,tq}))}catch(e){}},leer=()=>{try{return JSON.parse(localStorage.getItem(CLAVE))}catch(e){return null}},olvida=()=>{try{localStorage.removeItem(CLAVE)}catch(e){}};
// ---------- red
function abrir(){if(red)red.cerrar();redE='Conectando…';red=new RedTele({codigo:sala.codigo,alAbrir(){redE='';pintaSala()},alFallar(q){redE=q=='ocupado'?'El código está ocupado. Recargad la página.':'No hay conexión con el servicio de los móviles. Comprobad internet y recargad la página.';pintaSala()},alEntrar:entrar,alMensaje(t,m){try{mensaje(t,m)}catch(e){console.error(e)}},alSalir(t){const a=J(t);if(!a)return;a.on=false;if(fase=='sala')sala.asi=sala.asi.filter(x=>x!=a||a.fijo);cambia()}});red.abrir()}
function entrar(token,nombre){nombre=String(nombre||'').trim().slice(0,14)||'Jugador';let a=J(token);if(!a&&fase!='sala'){a=sala.asi.find(x=>!x.on&&x.nombre.toLowerCase()==nombre.toLowerCase());if(!a)return'La partida ya ha empezado. Si estabas jugando con otro móvil, entra con el mismo nombre.';a.token=token}
 if(!a){if(sala.asi.length>=6)return'Ya hay 6 jugadores.';let p=0;while(porPais(p))p++;a={token,nombre,pais:p};sala.asi.push(a);if(sala.nj<=p)sala.nj=p+1}
 a.on=true;a.nombre=nombre;if(S&&S.J[a.pais])S.J[a.pais].nombre=nombre;setTimeout(()=>{if(W&&fase!='sala')red.enviar(token,{t:'mundo',W});cambia()},0);return null}
let difT=0;function cambia(){sucia=true;pintaSala();if(S&&fase!='sala'){barra();lado()}if(!difT)difT=setTimeout(()=>{difT=0;sala.asi.forEach(a=>a.on&&manda(a))},120)}
function manda(a){if(fase=='crea')return;const b={t:'estado',fase,host:jefe()==a,yo:a.pais,capa,pausa:pausa&&{q:pausa.q,mia:pausa.i==a.pais},tq:Math.ceil(tq),n:a.n||0,visto:!!visto[a.pais]};if(fase=='sala')b.sala={modo:sala.modo,nj:sala.nj,asi:sala.asi.map(x=>({pais:x.pais,nombre:x.nombre}))};else{b.V=E.vista(S,a.pais);b.V.fase=fase=='plan'?'plan':fase=='objetivo'?'objetivo':'res'}red.enviar(a.token,b)}
function mensaje(token,m){const a=J(token);if(!a||!m)return;const i=a.pais,h=jefe()==a,dice=t=>t&&red.enviar(token,{t:'aviso',x:t}),n=x=>Number.isInteger(x);
 if(m.t=='salir'){a.on=false;if(fase=='sala')sala.asi=sala.asi.filter(x=>x!=a);return cambia()}
 if(fase=='sala'){if(m.t=='pais'&&n(m.i)&&m.i>=0&&m.i<6&&!porPais(m.i)){a.pais=m.i;if(sala.nj<=m.i)sala.nj=m.i+1}if(h&&m.t=='modo')ponModo(m.v);if(h&&m.t=='nj')ponNj(m.v);if(h&&m.t=='empezar')return empezar();return cambia()}
 if(h){if(m.t=='capa'&&CAPAS[m.v]){capa=m.v;sucia=true;return cambia()}if(m.t=='zoom'){T.zoom(+m.v||0);sucia=true;return}if(m.t=='vel'){vel=4;return}if(m.t=='otra'&&fase=='fin')return volver()}
 const j=S.J[i];if(j.falta){j.falta=0;if(j.auto){j.auto=j.conf=false;j.ord=[];j.merc={A:0,M:0,E:0}}}
 if(fase=='objetivo'){if(m.t=='elige'&&E.elegir(S,i,m.k?1:0)){if(S.J.every(E.elegido))ronda();else cambia()}return}
 if(m.t=='visto'&&fase=='not'){visto[i]=1;if(sala.asi.every(x=>!x.on||visto[x.pais]))return aPlan();return cambia()}
 if(fase!='plan')return;
 if(m.t=='pausa'){if(pausa){if(h||pausa.i==i){pausa=null;cambia()}}else if(j.pausa){j.pausa=false;pausa={i,q:180};cambia()}else dice('Ya has usado tu pausa');return}
 if(pausa)return;const tarde=tq<=20;
 if(m.t=='borrador'){const v=E.validar(S,j,m.ord,m.merc);j.ord=v.ord;j.merc=v.merc;a.n=m.n;j.conf=false;return cambia()}
 if(m.t=='confirmar'){j.conf=!!m.v;gracia=1.5;return cambia()}
 if(m.t=='manu')j.manu=!!m.v;
 if(m.t=='pedir')dice(tarde?'En los últimos 20 segundos solo se responde':E.pedir(S,i,m)||'Solicitud enviada a '+S.J[m.a].n);
 if(m.t=='responder')E.responder(S,i,m.id,m.v);
 if(m.t=='tratar')dice(tarde?'En los últimos 20 segundos solo se responde':E.proponer(S,i,{...m,t:m.tt})||'Propuesta enviada a '+S.J[m.b].n);
 if(m.t=='responderT')E.responderT(S,i,m.id,m.v);if(m.t=='romper')E.romper(S,i,m.id,m.v);
 if(m.t=='carta')dice(E.jugarCarta(S,i,m.k,m.reg)?'Carta jugada':'No se puede jugar ahí');
 if(m.t=='cambiar'&&E.cambiar(S,i))dice('Has cambiado de objetivo');
 cambia()}
// ---------- sala
function ponModo(v){if(!MOD[v])return;sala.modo=v;if(v=='x'&&sala.nj<3)sala.nj=3}
function ponNj(v){const min=Math.max(2,sala.modo=='x'?3:2,...sala.asi.map(a=>a.pais+1));if(v>=min&&v<=6)sala.nj=v}
const direccion=()=>{const u=new URL('movil.html',location.href);u.searchParams.set('s',sala.codigo);if(Q.get('peer'))u.searchParams.set('peer',Q.get('peer'));return u.href};
let qrDe='',qrS='';function qr(){const d=direccion();if(qrDe!=d){const q=qrcode(0,'M');q.addData(d);q.make();const n=q.getModuleCount();let p='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))p+=`M${x} ${y}h1v1h-1z`;qrS=`<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="Código QR para entrar"><path d="${p}"/></svg>`;qrDe=d}return qrS}
function pintaSala(){const e=$('sala');e.hidden=fase!='sala';if(fase!='sala')return;const f=document.activeElement&&document.activeElement.dataset.b,g=leer(),m=MOD[sala.modo],dur={s:'Entre 30 y 45 minutos',m:'Entre 60 y 90 minutos',x:'Más de 90 minutos'}[sala.modo];
 e.innerHTML=`<div id="izq"><h2>Cada jugador entra con su móvil</h2><div id="qr">${qr()}</div><p>Apuntad con la cámara, o abrid<br><b>${esc(location.host+location.pathname.replace(/index\.html$/,''))}movil.html</b><br>y escribid este código:</p><div id="cod">${sala.codigo}</div></div>
 <div id="der"><h1>The Imitation War Game</h1><div class="op"><span>Modo</span>${Object.keys(MOD).map(k=>`<button class="bt ${k==sala.modo?'on':''}" data-b="modo:${k}">${MOD[k].n}</button>`).join('')}</div><div class="op"><span>Países</span>${[2,3,4,5,6].map(n=>`<button class="bt ${n==sala.nj?'on':''}" data-b="nj:${n}">${n}</button>`).join('')}</div>
 <p style="font-size:1.1em;color:#a9c3c6">Hasta ${m.R} rondas, ${m.k} órdenes por ronda. ${dur}.</p>
 <div class="asi">${NOM.slice(0,sala.nj).map((n,i)=>{const a=porPais(i);return`<div style="--c:${COL[i]}"><b>${n}</b><small>${a?esc(a.nombre)+(a==jefe()?', anfitrión':''):'Automático'}</small></div>`}).join('')}</div>
 <div class="op"><button class="bt pr" data-b="empezar" ${sala.asi.length?'':'disabled'}>Empezar la partida</button>${g?`<button class="bt" data-b="seguir">Continuar la ronda ${g.S.S.ronda} guardada</button>`:''}</div><div id="est">${redE||(sala.asi.length?'':'Esperando al primer jugador…')}</div></div>`;
 if(f){const b=e.querySelector(`[data-b="${f}"]`);if(b)b.focus()}}
$('sala').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;pitido(520,.08);const[k,v]=b.dataset.b.split(':');if(k=='modo')ponModo(v);if(k=='nj')ponNj(+v);if(k=='empezar')return empezar();if(k=='seguir')return continuar();cambia()};
function mundoListo(){vestir(M);crearLienzos(M);T.cam=null;sel=null;efT=[];capa='pol'}
function empezar(){if(!sala.asi.length||fase!='sala')return;fase='crea';$('sala').hidden=true;$('crea').hidden=false;setTimeout(()=>{let s=1+Math.random()*9e4|0,b=null;for(let k=0;k<6;k++,s=(s*31+17)%99991){const w=crearMundo(s,sala.nj,sala.modo);if(!w)continue;b=w;if(sala.modo=='s'||w.L.some(l=>l.est)&&w.gran.length>20)break}
 W=empaquetar(b);M=desempaquetar(W);S=E.crearPartida(M,Array.from({length:sala.nj},(_,i)=>{const a=porPais(i);return{nombre:a?a.nombre:'',ia:!a}}),1+Math.random()*2e9|0);mundoListo();$('crea').hidden=true;fase='objetivo';tq=90;sala.asi.forEach(a=>{a.n=0;a.on&&red.enviar(a.token,{t:'mundo',W})});visto={};cambia()},60)}
function continuar(){const g=leer();if(!g)return;$('sala').hidden=true;$('crea').hidden=false;fase='crea';setTimeout(()=>{const vivos=sala.asi.filter(a=>a.on),cod=sala.codigo;W=g.W;M=desempaquetar(W);S=E.recuperar(g.S,M);sala=g.sala;mundoListo();$('crea').hidden=true;fase='plan';tq=g.tq;pausa={i:-1,q:1e9,esp:1};
  // los que ya habian entrado en la sala nueva recuperan su pais por el movil o por el nombre
  if(vivos.length){sala.codigo=cod;for(const v of vivos){const a=J(v.token)||sala.asi.find(x=>x.nombre.toLowerCase()==v.nombre.toLowerCase()&&!x.on);if(a){a.token=v.token;a.on=true;red.enviar(a.token,{t:'mundo',W})}else red.enviar(v.token,{t:'rechazo',motivo:'Esta partida guardada es de otros jugadores.'})}}else abrir();cambia()},60)}
function volver(){fase='sala';S=M=null;$('fin').hidden=true;$('fin').innerHTML='';$('barra').hidden=$('lado').hidden=$('esc').hidden=$('fic').hidden=true;sala.asi=sala.asi.filter(a=>a.on);cambia()}
// ---------- marcador
function barra(){const e=$('barra');e.hidden=!S||fase=='sala';if(e.hidden)return;const f={plan:pausa?'En pausa':'Planificación',fin:'Final',not:'Noticias',objetivo:'Objetivos secretos'}[fase]||'Resolución',v=S.J.filter(j=>j.vivo),ok=fase=='objetivo'?S.J.filter(E.elegido).length:v.filter(j=>j.conf).length;
 e.innerHTML=`<button id="bmenu">Menú</button><div><small>Ronda</small><b class="num">${S.ronda} de ${S.R}</b></div><div><small>${f}</small><b>${fase!='plan'&&fase!='objetivo'?'&nbsp;':ok+' de '+v.length+' listos'}</b></div><div id="reloj" class="num"></div><div class="pre num" aria-label="Precios del mercado mundial">${(S.modo=='s'?['A','M','F']:['A','M','E','F']).map(k=>{const d=S.pas[k]||0;return`<div title="${k=='F'?'Manufacturas':RN[k]}">${k=='F'?svg('I','#5f7f96'):svg(k,TIP[k].c)}${S.pre[k]}<i class="${d>0?'sub':'baj'}">${d>0?'▲':d<0?'▼':''}</i></div>`}).join('')}</div>`;reloj();
 const p=$('pau');p.hidden=!pausa||fase!='plan';if(pausa)p.textContent=pausa.esp?'Partida recuperada. Esperando a los móviles: código '+sala.codigo:pausa.tv?'En pausa':'Pausa de '+S.J[pausa.i].n}
function reloj(){const r=$('reloj');if(r){r.textContent=fase=='plan'||fase=='objetivo'?mmss(tq):'';r.className='num'+(tq<=20?' ya':'')}}
function lado(){const e=$('lado');e.hidden=!S||fase=='sala';if(e.hidden)return;const den=S.nj>4;e.className=den?'den':'';e.innerHTML=S.J.map(j=>{const p=Math.round(j.av*100),a=porPais(j.i),c=!a?'Automático':esc(a.nombre),mal=a&&!a.on,lis=fase=='objetivo'?E.elegido(j):j.conf;return`<div class="pais ${j.vivo?'':'fuera'}" style="--c:${COL[j.i]}"><div class="f"><span class="nom">${j.n}</span><span class="ok ${mal?'mal':lis?'':'no'}">${!j.vivo?'Fuera':j.auto?'Piloto automático':mal?'Sin conexión':fase!='plan'&&fase!='objetivo'?'':lis?'Listo':'Pensando'}</span></div><div class="f"><span class="ju">${j.rev?FAMS[j.obj[0].f]+(j.obj[1]?' y '+FAMS[j.obj[1].f].toLowerCase():''):c}</span><b class="num">${p} %</b></div><div class="avb"><u style="width:${p}%"></u><s></s></div><div class="cos num"><div>${muertos(j.sm)}<small>soldados †</small></div><div>${muertos(j.cm)}<small>civiles †</small></div><div class="${j.ham?'mal':''}">${j.ham} %<small>hambruna</small></div></div></div>`}).join('')}
function ficha(){const e=$('fic');if(sel==null||fase!='plan'){e.hidden=true;return}const g=M.R[sel],n=talla(g);e.hidden=false;e.style.setProperty('--c',g.o<0?'#8d8672':COL[g.o]);e.innerHTML=`<b>${g.n}</b><br>${g.o<0?M.PA[g.pais].neu?M.PA[g.pais].n+', neutral':'Neutral':S.J[g.o].n}<br>${TIP[g.t].n}, ${g.mon?'montaña':'llano'}${g.port?', con puerto':''}<br>${E.gente(g.pop)} de habitantes<br>${n?'Ejército '+['','pequeño','mediano','grande'][n]:'Solo milicia local'}`}
// ---------- menu, tambien con el mando
function menu(ver){const e=$('menu');e.hidden=!ver;if(!ver)return;e.innerHTML=`<h2>Menú</h2><div>${Object.keys(CAPAS).map(k=>`<button class="bt ${k==capa?'on':''}" data-b="capa:${k}">${CAPAS[k]}</button>`).join('')}</div><div><button class="bt" data-b="zoom:1.35">Acercar</button><button class="bt" data-b="zoom:.74">Alejar</button><button class="bt" data-b="zoom:0">Ver todo</button></div><div>${fase=='plan'?`<button class="bt" data-b="pausa">${pausa?'Reanudar':'Pausa'}</button>`:fase=='res'?'<button class="bt" data-b="vel">Acelerar</button>':''}<button class="bt" data-b="salir">Salir y guardar</button><button class="bt pr" data-b="cerrar">Volver al mapa</button></div>`;e.querySelector('.pr').focus()}
$('barra').onclick=e=>{if(e.target.closest('#bmenu'))menu(true)};
$('menu').onclick=e=>{const b=e.target.closest('button');if(!b)return;const[k,v]=b.dataset.b.split(':');if(k=='capa'){capa=v;sucia=true;cambia()}if(k=='zoom'){T.zoom(+v);sucia=true}if(k=='vel')vel=4;if(k=='pausa'){pausa=pausa?null:{i:0,q:180,tv:1};cambia()}if(k=='salir'){location.reload();return}menu(k=='capa'||k=='zoom')};
addEventListener('keydown',e=>{const d={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[e.key];if(!d)return;const c=['menu','sala','fin'].map($).find(x=>!x.hidden)||$('barra'),b=Array.from(c.querySelectorAll('button:not([disabled])'));if(!b.length||document.activeElement==$('ctv')&&c==$('barra')&&e.key!='ArrowUp')return;const n=b.indexOf(document.activeElement);b[(n+d+b.length)%b.length].focus();e.preventDefault()});
// ---------- mapa
const T=crearMapa($('ctv'),{mundo:()=>M,minimo:1,flechas:true,densidad:()=>Math.min(densidad,devicePixelRatio||1)*1,ini:v=>({x:MW/2,y:MH/2,z:v.z0}),medidas(v){const f=tam;const mar=[3.9*f,17.6*f,0,0];return{mar,u:v.W/980,z0:Math.min((v.W-mar[1])/MW,(v.H-mar[0])/MH)*1.03}},toca(id){sel=id==sel?null:id;ficha();sucia=true}});
let tam=17;function medida(){tam=Math.max(9,Math.min(innerWidth/1280,innerHeight/720)*17.4);if(innerWidth<=800)tam=14;$('tv').style.fontSize=tam+'px';sucia=true}addEventListener('resize',medida);medida();densidad=devicePixelRatio||1;
// ---------- rondas
function ronda(){for(const j of S.J)j.informe=j.inf;noticias=E.empezarRonda(S);for(const j of S.J){j.auto=!j.ia&&j.falta>=3;if(j.auto)j.conf=true}M.sucio();tq=MOD[S.modo].t*(S.ronda==1?1.5:1)/RAPIDO;visto={};vel=1;
 if(S.ronda==1||!noticias.length&&!sala.asi.some(a=>a.on))return aPlan();fase='not';te=0;letrero('Noticias de la ronda '+S.ronda,noticias.length?noticias:[['El mundo contiene la respiración',-1]]);cambia()}
function aPlan(){fase='plan';$('esc').hidden=true;seg=-1;gracia=1.5;efT=[];guarda();cambia();pitido(660,.12);pitido(880,.2,.12,'triangle',.12)}
const PASOS=[['comercio','Comercio',5.5],['obras','Obras y reclutamiento',6],['guerra','Guerra',10],['balance','Balance',6.5]];
function esquina(){let b,bs=1e9;for(const[n,x,y]of[['TL',0,0],['BL',0,1],['TR',1,0],['BR',1,1]]){let s=0;for(let j=0;j<GH*.36;j+=2)for(let i=0;i<GW*.36;i+=2)if(M.reg[(y?GH-1-j:j)*GW+(x?GW-1-i:i)]>=0)s++;if(s<bs){bs=s;b=n}}return b}
function letrero(t,ev){const e=$('esc'),q=esquina();e.style.top=q[0]=='T'?'4.9em':'auto';e.style.bottom=q[0]=='B'?'1em':'auto';e.style.left=q[1]=='L'?'1em':'auto';e.style.right=q[1]=='R'?'18.7em':'auto';e.hidden=false;e.innerHTML=`<h2>${t}</h2><ul>${ev.slice(0,6).map(([x,i])=>`<li style="${i>=0?'--c:'+COL[i]:''}">${esc(x)}</li>`).join('')}${ev.length>6?`<li>Y ${ev.length-6} más</li>`:''}</ul>`}
function resolver(){fase='res';pausa=null;menu(false);for(const j of S.J){const a=porPais(j.i);if(a&&(!j.conf||j.auto)){j.falta++;if(j.falta<=3){j.ord=[];j.merc={A:0,M:0,E:0}}S.priv.forEach(p=>{if(p.a==j.i)p.est='no'});S.trat.forEach(t=>{if(t.b==j.i&&t.est=='pend')t.acepta=false;if(t.rompe==j.i)t.rompe=null});if(j.falta<=3)j.inf.push('No confirmaste a tiempo: tus órdenes no se han ejecutado.')}else j.falta=0;j.oro0=j.oro;j.sm0=j.sm}
 sel=null;T.cam=null;ie=-1;ficha();cambia();escena()}
function escena(){ie++;te=0;efT=[];if(ie>=PASOS.length)return cierre();const[k,t]=PASOS[ie];let ev;const P=M.R;
 if(k=='comercio'){ev=E.FASES.comercio(S);S.rutas.forEach((r,n)=>efT.push({alto(x,k){const a=P[r.de],b=P[r.a];for(let i=0;i<4;i++){const q=(te*.28+i*.25+n*.1)%1,mx=(a.x+b.x)/2-(b.y-a.y)*.18,my=(a.y+b.y)/2+(b.x-a.x)*.18,X=(1-q)*(1-q)*a.x+2*q*(1-q)*mx+q*q*b.x,Y=(1-q)*(1-q)*a.y+2*q*(1-q)*my+q*q*b.y;x.fillStyle='#fffaf0';x.strokeStyle=COL[r.o];x.lineWidth=3*k;x.beginPath();x.arc(X,Y,10*k,0,7);x.fill();x.stroke();trazo(x,r.k=='F'?'I':r.k,X,Y,.7*k,(TIP[r.k]||TIP.I).c)}}}));pitido(740,.1);pitido(990,.16,.1,'triangle',.1)}
 if(k=='obras'){ev=E.FASES.obras(S);S.ob.filter((x,i,a)=>a.indexOf(x)==i).forEach((id,n)=>efT.push({alto(x,k){const g=P[id],q=(te*.7+n*.13)%1;x.strokeStyle='#ffe07a';x.globalAlpha=1-q;x.lineWidth=5*k;x.beginPath();x.arc(g.x,g.y,(14+q*34)*k,0,7);x.stroke();x.globalAlpha=1;trazo(x,'I',g.x,g.y-(20+q*8)*k,.9*k,'#fffaf0')}}));[0,.15,.3].forEach(t=>pitido(210,.09,.12,'square',t))}
 if(k=='guerra'){dato=E.FASES.guerra(S);ev=dato.ev;dato.hecho=false;M.sucio();const mov=S.mov,bat=S.bat,imp=S.imp;if(bat.length)[0,.35,.7,.9].forEach(t=>pitido(82,.3,.3,'sine',t));
  efT.push({alto(x,k){for(const v of mov){const a=P[v.de],b=P[v.a],q=Math.min(1,te/3.6),e=q*q*(3-2*q);if(te<5.4){const f=flecha(x,a,b,Math.max(.06,e*(v.tras?1:.86)),OSC[v.o],8*k);escudo(x,f[0]-(b.x-a.x)*.05,f[1]-(b.y-a.y)*.05,k,OSC[v.o],v.o,TAM(v.n))}}
   for(const v of imp){const a=P[v.de],b=P[v.a],q=Math.min(1,te/2.6);if(te<3.4){const X=a.x+(b.x-a.x)*q,Y=a.y+(b.y-a.y)*q-Math.sin(q*Math.PI)*90;x.fillStyle=q<1?'#fffaf0':'#ff8a5c';x.strokeStyle=OSC[v.o];x.lineWidth=3*k;x.beginPath();x.arc(X,Y,(q<1?7:10+(te-2.6)*50)*k,0,7);x.fill();x.stroke()}}
   for(const b of bat){const g=P[b.a];if(te>3.4&&te<5.6){const s=LEN?1:.75+.35*Math.abs(Math.sin(te*9));x.save();x.translate(g.x,g.y);x.scale(k*s*1.5,k*s*1.5);x.fillStyle='#ffd76a';x.strokeStyle='#7d1c2a';x.lineWidth=3;x.beginPath();for(let i=0;i<16;i++){const r=i%2?9:20,a=i*Math.PI/8;x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}x.closePath();x.stroke();x.fill();x.restore()}
    if(te>5.4){const w=Math.min(1,(te-5.4)*2);x.globalAlpha=w;const tx=b.gana?S.J[b.o].n.toUpperCase():'RESISTE';x.font='800 '+12*k+'px '+FN;const L=x.measureText(tx).width+18*k;x.fillStyle=b.gana?OSC[b.o]:'#17262e';x.fillRect(g.x-L/2,g.y-34*k,L,20*k);rot(x,tx,g.x,g.y-24*k,12*k,'800 $ '+FN,'#fffaf0');x.globalAlpha=1}}}})}
 if(k=='balance'){ev=E.FASES.balance(S);M.sucio();lado()}
 letrero(t,ev);barra()}
function cierre(){$('esc').hidden=true;efT=[];if(S.fase!='fin')return ronda();for(const j of S.J)j.informe=j.inf;fase='fin';olvida();const e=$('fin'),t=`<table class="num"><tr><th>País</th><th>Objetivo</th><th>Progreso</th><th>Soldados †</th><th>Civiles †</th></tr>${S.J.slice().sort((a,b)=>b.av-a.av).map(j=>`<tr><td>${j.n}${j.nombre?', '+esc(j.nombre):''}</td><td>${j.obj.map(o=>FAMS[o.f]).join(' y ')}</td><td>${Math.round(j.av*100)} %</td><td>${muertos(j.sm)}</td><td>${muertos(j.cm)}</td></tr>`).join('')}</table><button class="bt pr">Jugar otra partida</button>`;e.hidden=false;
 if(S.gana){e.className='capa';const g=S.gana.map(i=>S.J[i]);e.innerHTML=`<h2>${g.length>1?'Victoria compartida':'Gana'} ${g.length>1?'de ':''}${g.map(j=>j.n).join(' y ')}</h2><p>Objetivo cumplido: ${g[0].obj.map(o=>FAMS[o.f].toLowerCase()).join(' y ')}.</p>${t}`;[523,659,784,1047].forEach((f,i)=>pitido(f,.3,.14,'triangle',i*.16))}
 else{e.className='capa lleg';const d=S.J.map(j=>[j.n,j.sm,j.cm,j.ham]);e.innerHTML=`<iframe src="llegada/index.html#${encodeURIComponent(JSON.stringify(d))}" title="La llegada de los extraterrestres" allow="autoplay"></iframe><button class="bt pr">Jugar otra partida</button>`}
 const b=e.querySelector('button');b.onclick=volver;b.focus();cambia()}
// ---------- bucle
let ant=0,ult=0;function cuadro(t){requestAnimationFrame(cuadro);t/=1000;const dt=Math.min(1,t-ant)*RAPIDO;ant=t;paso(dt);if(!M||!S||fase=='sala'||fase=='crea'||fase=='fin')return;
 const anim=fase=='res'||T.ir;if(!anim&&!sucia&&!T.sucio&&t-ult<.09)return;if(anim&&t-ult<.03&&lentos>20)return;ult=t;if(!T.medir())return;const a=performance.now();
 pintar(T.c.getContext('2d'),T.W,T.H,T.vista(),{m:M,S,modo:S.modo,t:LEN?0:t,cortada:!!S.bloq||S.calma>=S.ronda,capa:fase=='res'?'pol':capa,u:T.u*Math.min(1.5,Math.sqrt(T.cam.z/T.z0)),d:T.d,z0:T.z0,sel,efectos:efT,neus:1});sucia=T.sucio=false;
 // en una tele lenta se baja la nitidez
 if(performance.now()-a>40){if(++lentos==25&&densidad>.7)densidad=.75}else if(lentos&&lentos<25)lentos--;
 if(fase=='plan'&&S.ronda==S.R||fase=='res'&&S.ronda==S.R){const x=T.c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.fillStyle='#0a061c66';x.fillRect(0,0,T.c.width,T.c.height)}}
function paso(dt){if(fase=='objetivo'){tq-=dt;if(Math.ceil(tq)!=seg){seg=Math.ceil(tq);reloj()}if(tq<=0){S.J.forEach(j=>E.elegir(S,j.i,0));ronda()}}
 else if(fase=='plan'){if(pausa){if(!pausa.esp&&(pausa.q-=dt)<=0||pausa.esp&&sala.asi.every(a=>a.on)){pausa=null;cambia()}return}tq-=dt;if(sala.asi.length&&!sala.asi.some(a=>a.on)&&Q.get('sin')!='1'){tq+=dt}
  if(S.J.every(j=>j.conf||!j.vivo)){if((gracia-=dt)<=0)return resolver()}if(tq<=0)return resolver();if(Math.ceil(tq)!=seg){seg=Math.ceil(tq);reloj();if(seg==30||seg==10){pitido(880,.25,.2);pitido(880,.25,.2,'triangle',.3)}if(seg%10==0||seg==20||seg==30)sala.asi.forEach(a=>a.on&&red.enviar(a.token,{t:'reloj',tq:seg}))}}
 else if(fase=='res'){te+=dt*vel;if(PASOS[ie][0]=='guerra'&&dato&&!dato.hecho&&te>5.2){dato.hecho=true;dato.aplicar();M.sucio();lado()}if(te>PASOS[ie][2])escena()}else if(fase=='not'){te+=dt*vel;if(te>20)aPlan()}}
window.__partida=()=>({S,fase,sala,tq,pausa});
addEventListener('beforeunload',()=>red&&red.cerrar());
abrir();pintaSala();requestAnimationFrame(cuadro);
