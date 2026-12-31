// Reglas del modo Reposado. No sabe de pantallas. S es JSON puro: m (el mundo) se pasa aparte y no cambia.
export const U={inf:{n:'Infantería',a:1,d:2,oro:2},tan:{n:'Tanques',a:4,d:3,oro:5}};
export const PRE={silo:12,fabrica:10,puerto:8,sat:6,mis:4},ACC=2,VIDA=3,RADIO=320,ALCM=520,CUPO=4,POR=4,CARGA=2,PACTO=5;
/** Duracion: defensa de una fortaleza neutral, de una capital, y turnos que hay que conservar el objetivo. */
export const DUR={c:{n:'Normal',d:'Unos 10 a 15 turnos.',f:26,c:16,a:3},l:{n:'Larga',d:'Unos 20 a 30 turnos, para jugarla durante días.',f:44,c:32,a:4}};
export const DIF={f:{n:'Fácil',d:'Los rivales ganan menos oro, y no te atacan hasta el turno 6.'},n:{n:'Normal',d:'Los rivales juegan con tus mismas reglas.'},d:{n:'Difícil',d:'Los rivales ganan más oro.'}};
const EXTRA={f:-2,n:0,d:2},TREGUA=6;
const azar=S=>(S.sem=S.sem*48271%2147483647)/2147483647,uno=(S,a)=>a[azar(S)*a.length|0];
export const mias=(S,i)=>S.z.map((g,k)=>k).filter(k=>S.z[k].o==i),FA=u=>(u.inf||0)+4*(u.tan||0),FD=u=>2*(u.inf||0)+3*(u.tan||0),num=u=>(u.inf||0)+(u.tan||0);
export const TAM=n=>n>=8?3:n>=4?2:n>0?1:0,lejos=(m,a,b)=>Math.hypot(m.R[a].x-m.R[b].x,m.R[a].y-m.R[b].y);
export const zona=(m,c)=>m.R.filter(r=>lejos(m,r.id,c)<=RADIO).map(r=>r.id);
/** Defensa que tiene una region sin contar tropas. */
export const muro=g=>g.o===g.o0?g.mur:4+(g.fort||g.cap!=null?4:0);
export const pacto=(S,a,b)=>S.pac.some(p=>p.a==a&&p.b==b||p.a==b&&p.b==a);
const apoyo=(S,m,i)=>S.z[i].o<0?0:m.R[i].v.reduce((s,v)=>s+(S.z[v].o>=0&&S.z[v].o!=S.z[i].o&&pacto(S,S.z[v].o,S.z[i].o)?FD(S.z[v])/2:0),0);
export const defensa=(S,m,i)=>Math.floor(FD(S.z[i])+muro(S.z[i])+apoyo(S,m,i));
export const renta=(S,i)=>{const j=S.J[i],n=mias(S,i).length;return n?Math.max(2,3+n+(j.ia?EXTRA[S.dif]:0)):0};
export const tope=(S,i)=>POR*mias(S,i).length,ejercito=(S,i)=>mias(S,i).reduce((s,k)=>s+num(S.z[k]),0);
// ---------- principio
function distancias(m,ini){const d={};let q=[...ini];for(const i of ini)d[i]=0;for(const c of q)for(const v of m.R[c].vec||m.R[c].v)if(d[v]==null){d[v]=d[c]+1;q.push(v)}return d}
export function nueva(m,dif,sem,dur='c'){const Q=DUR[dur],S={v:1,dif,dur,ag:Q.a,sem:sem||m.sem||7,t:1,fin:null,pac:[],ofe:[],hist:[],nid:1};for(let i=0;i<9;i++)azar(S);
 S.z=m.R.map(r=>({o:r.o==null?-1:r.o,inf:0,tan:0,fab:r.t=='I',o0:r.o==null?-1:r.o,mur:r.o>=0?4:8,fort:false,silo:0,port:!!r.port}));
 const neu=S.z.map((g,i)=>i).filter(i=>S.z[i].o<0);neu.slice().sort((a,b)=>(m.R[b].mon?1:0)-(m.R[a].mon?1:0)||a-b).slice(0,Math.max(2,Math.round(neu.length*.4))).forEach(i=>{S.z[i].fort=true;S.z[i].mur=Q.f});
 S.J=Array.from({length:m.nj},(_,i)=>({i,n:m.PA[i].n,ia:i>0,vivo:true,oro:12,obj:null,opc:null,racha:-1,ord:[],sat:[],mem:{},inf:[],esp:[],trai:0}));
 for(const j of S.J){const g=mias(S,j.i),f=g.find(k=>S.z[k].fab)??g[0];S.z[f].fab=true;S.z[f].cap=j.i;S.z[f].mur=Q.c;S.z[f].tan+=1;S.z[f].inf+=1;const b=g.filter(k=>k!=f&&m.R[k].v.some(v=>S.z[v].o!=j.i));S.z[b[0]??f].inf+=2}
 // dos objetivos parecidos de lejos: una fortaleza neutral y una region de un rival
 for(const j of S.J){const d=distancias(m,mias(S,j.i)),cerca=(L,x)=>L.slice().sort((a,b)=>Math.abs((d[a]??9)-x)-Math.abs((d[b]??9)-x)||a-b).slice(0,3),a=uno(S,cerca(S.z.map((g,i)=>i).filter(i=>S.z[i].fort),3)),b=uno(S,cerca(S.z.map((g,i)=>i).filter(i=>S.z[i].cap!=null&&S.z[i].o!=j.i),3));j.opc=[a,b];if(j.ia)elegir(S,j.i,azar(S)*2|0)}
 mirar(S,m,[]);return S}
export function elegir(S,i,k){const j=S.J[i];if(!j.opc)return;j.obj=j.opc[k];j.opc=null}
// ---------- ordenes
/** Regiones a las que llega un ejercito: 3 por terreno propio o aliado, y se para al entrar en ajeno. De puerto a puerto, por mar. */
export function alcance(S,m,de,i){const d=new Map([[de,{d:0}]]),q=[de];for(const c of q){const w=d.get(c),o=S.z[c].o;if(w.d>=3||c!=de&&o!=i&&!(o>=0&&pacto(S,i,o)))continue;for(const v of m.R[c].v)if(!d.has(v)){d.set(v,{d:w.d+1});q.push(v)}}if(S.z[de].port)for(const r of m.R)if(S.z[r.id].port&&!d.has(r.id))d.set(r.id,{d:1,mar:true});d.delete(de);return d}
/** Acciones gastadas: varias regiones contra un mismo blanco son un solo ataque. */
export const gasto=(S,i,ord)=>new Set(ord.map((o,n)=>o.t=='mov'&&S.z[o.a].o!=i?'a'+o.a:n)).size;
export function libre(S,i,ord=S.J[i].ord){const j=S.J[i],f={oro:j.oro,acc:ACC-gasto(S,i,ord),hueco:tope(S,i)-ejercito(S,i)};for(const o of ord){f.oro-=coste(o);if(o.t=='fab')f.hueco-=o.n}return f}
export const coste=o=>o.t=='fab'?U[o.u].oro*o.n:o.t=='con'?PRE[o.q]:o.t=='sat'?PRE.sat:o.t=='mis'?PRE.mis:0;
export const quedan=(S,i,k)=>{const u={inf:S.z[k].inf,tan:S.z[k].tan};for(const o of S.J[i].ord)if(o.t=='mov'&&o.de==k){u.inf-=o.inf;u.tan-=o.tan}return u};
/** null si la orden vale; si no, el motivo. */
export function porque(S,m,i,o){const f=libre(S,i),k=o.t=='mov'||o.t=='mis'?o.de:o.en,g=S.z[k],n=x=>Number.isInteger(x)&&x>=0;if(!g)return'Región no válida';if(gasto(S,i,S.J[i].ord.concat(o))>ACC)return'Ya has usado tus 2 acciones';if(coste(o)>f.oro)return'Te falta oro: cuesta '+coste(o)+' y tienes '+f.oro;if(o.t!='sat'&&g.o!=i)return'Esa región no es tuya';
 if(o.t=='sat')return null;
 if(o.t=='fab')return!g.fab?'Hace falta una fábrica':!U[o.u]||!n(o.n)||o.n<1?'Elige cuántas':o.n>f.hueco?'Tu ejército está completo: puedes tener '+POR+' unidades por región':null;
 if(o.t=='con')return o.q=='silo'?g.silo?'Ya hay un silo':null:o.q=='fabrica'?g.fab?'Ya hay una fábrica':null:o.q=='puerto'?g.port||!m.R[k].sitio?'Aquí no cabe un puerto':null:'No válido';
 if(o.t=='mis')return!g.silo?'Hace falta un silo':g.silo>S.t?'El silo se está recargando: listo en el turno '+g.silo:S.J[i].ord.some(x=>x.t=='mis'&&x.de==k)?'Ese silo ya va a disparar':!S.z[o.a]||S.z[o.a].o==i?'Elige una región que no sea tuya':lejos(m,k,o.a)>ALCM?'Está fuera del alcance del misil':null;
 if(o.t=='mov'){const q=quedan(S,i,k);if(!n(o.inf)||!n(o.tan)||!num(o))return'Elige tropas';if(o.inf>q.inf||o.tan>q.tan)return'No tienes tantas tropas ahí';const w=alcance(S,m,k,i).get(o.a);if(!w)return'Está fuera de tu alcance';return w.mar&&num(o)>CUPO?'Por mar caben '+CUPO+' unidades':null}
 return'No válida'}
/** Lo que un jugador sabe de una region: exacto (n=0), visto hace n turnos, o solo el tamaño si es vecina. */
export function sabe(S,m,i,k){const g=S.z[k],j=S.J[i],x=j.mem[k];if(g.o<0)return{ex:true,n:0,inf:0,tan:0,tam:0,o:-1};if(x&&x.t==S.t)return{...x,ex:true,n:0,tam:TAM(num(x))};const ve=m.R[k].v.some(v=>S.z[v].o==i),r={ex:false,ve,tam:ve?TAM(num(g)):null};if(x&&x.o==g.o)Object.assign(r,{n:S.t-x.t,inf:x.inf,tan:x.tan,silo:x.silo});return r}
/** Defensa minima y maxima que puede esperar quien ataca. */
export function espera(S,m,i,k){const g=S.z[k],s=sabe(S,m,i,k),b=muro(g);if(s.ex)return s.o<0?[b,b]:[defensa(S,m,k),defensa(S,m,k)];if(s.tam!=null){const[a,z]=[[0,0],[1,3],[4,7],[8,14]][s.tam];return[b+2*a,b+3*z]}return s.n!=null?[b,b+FD(s)+6*s.n]:[b,b+30]}
export function pedir(S,m,i,b){const j=S.J[i],q=S.J[b];if(pacto(S,i,b)||!q.vivo||q.no==S.t)return null;q.no=S.t;const si=!(q.obj!=null&&S.z[q.obj].o==i)&&j.trai<S.t&&j.racha<0&&azar(S)<.75;if(si)S.pac.push({a:i,b,n:PACTO});return si}
export function acepta(S,i,de){S.ofe=S.ofe.filter(o=>o!=de);if(S.J[de].vivo&&!pacto(S,i,de))S.pac.push({a:de,b:i,n:PACTO})}
// ---------- resolucion: todos a la vez
function quita(u,p,c){p=Math.floor(p+1e-9);const n=Math.min(u.inf,p/U.inf[c]|0);u.inf-=n;p-=n*U.inf[c];const t=Math.min(u.tan,p/U.tan[c]|0);u.tan-=t;return n+t}
const di=u=>[u.inf?u.inf+' de infantería':'',u.tan?u.tan+(u.tan==1?' tanque':' tanques'):''].filter(Boolean).join(' y ')||'nada';export{di};
export function resolver(S,m){const R=m.R,z=S.z,pub=[],priv=S.J.map(()=>[]),mov=[],bat=[],imp=[],fab=[];for(const j of S.J)if(j.ia&&j.vivo)ia(S,m,j);
 // lo que se construye
 for(const j of S.J)for(const o of j.ord){if(o.t!='mov')j.oro-=coste(o);if(o.t=='sat')j.sat.push({c:o.en,n:VIDA});if(o.t=='con'){if(o.q=='silo')z[o.en].silo=S.t+CARGA;if(o.q=='fabrica'){z[o.en].fab=true;pub.push({o:j.i,x:`${j.n} abre una fábrica en ${R[o.en].n}`})}if(o.q=='puerto'){z[o.en].port=true;pub.push({o:j.i,x:`${j.n} abre un puerto en ${R[o.en].n}`})}fab.push({o:j.i,en:o.en,q:o.q})}if(o.t=='fab')fab.push({o:j.i,en:o.en,u:o.u,n:o.n})}
 // misiles
 const roto={};for(const j of S.J)for(const o of j.ord)if(o.t=='mis'){z[o.de].silo=S.t+CARGA+1;imp.push({o:j.i,de:o.de,a:o.a});rompe(S,j.i,z[o.a].o,pub)}
 for(const q of imp){const g=z[q.a],u={inf:g.inf-(g.inf>>1),tan:g.tan-(g.tan>>1)};g.inf>>=1;g.tan>>=1;const s=g.silo&&!imp.some(x=>x.de==q.a);roto[q.a]=1;if(g.silo)g.silo=0;pub.push({o:q.o,x:`${S.J[q.o].n} lanza un misil desde ${R[q.de].n} contra ${R[q.a].n}`});const x=`El misil contra ${R[q.a].n} destruye ${di(u)}${s?' y un silo':''}.`;priv[q.o].push(g.o<0?`El misil contra ${R[q.a].n} deja su defensa a la mitad este turno.`:x);if(g.o>=0)priv[g.o].push(x)}
 // salen todos a la vez
 for(const j of S.J)for(const o of j.ord)if(o.t=='mov'){const g=z[o.de],u={inf:Math.min(o.inf,g.inf),tan:Math.min(o.tan,g.tan)};g.inf-=u.inf;g.tan-=u.tan;if(num(u))mov.push({o:j.i,de:o.de,a:o.a,u,n0:{...u},tras:z[o.a].o==j.i||z[o.a].o>=0&&pacto(S,j.i,z[o.a].o)&&o.paz})}
 const casa=(v,mitad)=>{if(mitad)quita(v.u,FA(v.u)/2,'a');const c=z[v.de].o==v.o?v.de:R[v.a].v.find(k=>z[k].o==v.o);if(c!=null){z[c].inf+=v.u.inf;z[c].tan+=v.u.tan}};
 for(const v of mov)if(v.tras){z[v.a].inf+=v.u.inf;z[v.a].tan+=v.u.tan}
 let at=mov.filter(v=>!v.tras);
 for(const v of at.slice()){const w=at.find(w=>w.o!=v.o&&w.de==v.a&&w.a==v.de);if(!w||!at.includes(v))continue;const a=FA(v.u),b=FA(w.u),g=a==b?null:a>b?v:w,p=g==v?w:v;pub.push({o:g?g.o:-1,x:`${S.J[v.o].n} y ${S.J[w.o].n} chocan entre ${R[v.de].n} y ${R[v.a].n}`+(g?`: vence ${S.J[g.o].n}`:'')});at=at.filter(x=>x!=p&&(g||x!=v));casa(p,1);if(g)quita(g.u,Math.min(.75*FA(g.u),FA(p.u)/2),'a');else casa(v,1)}
 const por={};for(const v of at)(por[v.a]=por[v.a]||[]).push(v);const D0={};for(const a in por)D0[a]=Math.floor(FD(z[a])+muro(z[a])*(roto[a]?.5:1)+apoyo(S,m,+a));
 for(const a in por){const g=z[a],due=g.o,L=por[a],B=[];for(const v of L){rompe(S,v.o,due,pub);const b=B.find(b=>b.o==v.o);b?b.v.push(v):B.push({o:v.o,v:[v]})}for(const b of B)b.f=b.v.reduce((s,v)=>s+FA(v.u),0);B.sort((x,y)=>y.f-x.f);const w=B[0],D=D0[a],emp=B[1]&&B[1].f==w.f,gana=!emp&&w.f>D,riv=D+B.slice(1).reduce((s,b)=>s+b.f,0),nm=due>=0?' a '+S.J[due].n:'';
  bat.push({a:+a,o:w.o,gana,de:due,f:w.f,d:D});pub.push({o:gana?w.o:due,x:gana?`${S.J[w.o].n} toma ${R[a].n}${nm}`:emp?`Empate en ${R[a].n}: todos se retiran`:`${R[a].n} resiste a ${B.map(b=>S.J[b.o].n).join(' y ')}`});
  for(const b of B.slice(1))b.v.forEach(v=>casa(v,1));
  if(gana){let p=Math.min(.75*w.f,riv/2),n={inf:0,tan:0};for(const v of w.v){n.inf+=v.u.inf;n.tan+=v.u.tan}const q=quita(n,p,'a');if(due>=0){const r={inf:g.inf,tan:g.tan};quita(r,FD(r)/2,'d');const c=R[a].v.find(k=>z[k].o==due);if(c!=null){z[c].inf+=r.inf;z[c].tan+=r.tan}priv[due].push(`Pierdes ${R[a].n} ante ${S.J[w.o].n}: ${w.f} de fuerza contra ${D} de defensa.`)}g.o=w.o;g.inf=n.inf;g.tan=n.tan;const s=g.silo;g.silo=0;priv[w.o].push(`Tomas ${R[a].n}: ${w.f} de fuerza contra ${D}. Pierdes ${q} y quedan ${di(n)}.${s?' Desmontas el silo que había.':''}`)}
  else{w.v.forEach(v=>casa(v,1));if(due>=0){const n=quita(g,Math.min(.75*FD(g),B.reduce((s,b)=>s+b.f,0)/2),'d');priv[due].push(`${R[a].n} resiste a ${B.map(b=>S.J[b.o].n).join(' y ')}. Pierdes ${n}.`)}B.forEach(b=>priv[b.o].push(`Tu ataque a ${R[a].n} fracasa: ${b.f} de fuerza contra ${D} de defensa.`))}}
 // lo nuevo llega al final, si la region sigue siendo suya
 for(const f of fab)if(f.u&&z[f.en].o==f.o)z[f.en][f.u]+=f.n;
 for(const j of S.J){const n=mias(S,j.i).length;if(!n&&j.vivo){j.vivo=false;pub.push({o:j.i,x:`${j.n} desaparece del mapa`});S.pac=S.pac.filter(p=>p.a!=j.i&&p.b!=j.i)}j.oro+=renta(S,j.i);
  if(j.obj!=null&&n&&z[j.obj].o==j.i){j.racha++;if(j.racha<S.ag)pub.push({o:j.i,j:1,x:`${j.n} tiene su objetivo, ${R[j.obj].n}. Si lo conserva ${S.ag-j.racha==1?'1 turno':S.ag-j.racha+' turnos'} más, gana`})}else{if(j.racha>=0)pub.push({o:j.i,x:`${j.n} pierde su objetivo`});j.racha=-1}}
 const g=S.J.filter(j=>j.racha>=S.ag);if(g.length){const x=Math.max(...g.map(j=>mias(S,j.i).length));S.fin={g:g.filter(j=>mias(S,j.i).length==x).map(j=>j.i)}}else{const v=S.J.filter(j=>j.vivo);if(v.length==1)S.fin={g:[v[0].i]};else if(S.J.every(j=>j.ia||!j.vivo)&&S.J.some(j=>!j.ia))S.fin={g:[],caido:true}}
 for(const p of S.pac)p.n--;for(const p of S.pac)if(!p.n)for(const[a,b]of[[p.a,p.b],[p.b,p.a]])priv[a].push(`Termina tu alianza con ${S.J[b].n}.`);S.pac=S.pac.filter(p=>p.n>0);
 const r={t:S.t,pub,mov:mov.map(v=>({o:v.o,de:v.de,a:v.a,u:v.n0,tras:v.tras})),bat,imp,fab};S.t++;mirar(S,m,[r]);S.J.forEach((j,i)=>{j.inf=priv[i];j.ord=[]});
 S.ofe=[];if(!S.fin)for(const j of S.J)if(j.ia&&j.vivo&&azar(S)<.16){const c=S.J.filter(q=>q!=j&&q.vivo&&!pacto(S,q.i,j.i)&&z[j.obj].o!=q.i&&q.racha<0&&q.trai<S.t);if(c.length){const q=uno(S,c);if(q.ia){if(z[q.obj].o!=j.i)S.pac.push({a:j.i,b:q.i,n:PACTO})}else S.ofe.push(j.i)}}
 return r}
function rompe(S,a,b,pub){if(b<0||!pacto(S,a,b))return;S.pac=S.pac.filter(p=>!(p.a==a&&p.b==b||p.a==b&&p.b==a));S.J[a].trai=S.t+6;pub.push({o:a,x:`${S.J[a].n} traiciona a ${S.J[b].n}`})}
/** Cada uno ve lo suyo, lo de sus aliados y lo que cubren sus satelites; el resto se recuerda como estaba. */
function mirar(S,m,rs){for(const j of S.J){const ve=new Set(S.z.map((g,i)=>i).filter(i=>S.z[i].o==j.i||S.z[i].o>=0&&pacto(S,j.i,S.z[i].o))),sa=new Set;for(const s of j.sat)zona(m,s.c).forEach(i=>{ve.add(i);sa.add(i)});
  for(const i of ve){const g=S.z[i];j.mem[i]={t:S.t,o:g.o,inf:g.inf,tan:g.tan,silo:g.silo?1:0}}j.esp=[];const N=i=>m.R[i].n,W=i=>S.J[i].n;
  for(const r of rs){for(const v of r.mov)if(v.o!=j.i&&(sa.has(v.de)||sa.has(v.a)))j.esp.push({o:v.o,de:v.de,a:v.a,x:`${W(v.o)} mueve ${di(v.u)} de ${N(v.de)} a ${N(v.a)}`});for(const f of r.fab)if(f.o!=j.i&&sa.has(f.en)&&(f.u||f.q=='silo'))j.esp.push({o:f.o,en:f.en,x:f.u?`${W(f.o)} fabrica ${di({[f.u]:f.n})} en ${N(f.en)}`:`${W(f.o)} construye un silo de misiles en ${N(f.en)}`})}
  for(const i of sa)if(S.z[i].silo&&S.z[i].o!=j.i&&!j.esp.some(e=>e.en==i&&/silo/.test(e.x)))j.esp.push({o:S.z[i].o,en:i,x:`Hay un silo de ${W(S.z[i].o)} en ${N(i)}, ${S.z[i].silo<=S.t?'listo para disparar':'todavía sin cargar'}`});
  j.vig=S.J.some(q=>q!=j&&q.sat.some(s=>zona(m,s.c).some(i=>S.z[i].o==j.i)));if(rs.length)j.sat=j.sat.map(s=>({c:s.c,n:s.n-1})).filter(s=>s.n>0)}}
/** Tras un pacto nuevo se ve al momento lo del aliado. */
export function mirarYa(S,m){const e=S.J.map(j=>j.esp);mirar(S,m,[]);S.J.forEach((j,i)=>j.esp=e[i])}
// ---------- rivales: deciden solo con lo que saben
function ia(S,m,j){const R=m.R,z=S.z,i=j.i,F=S.dif=='f',N=F&&S.t%3==0?1:ACC,pon=o=>{if(gasto(S,i,j.ord.concat(o))>N||porque(S,m,i,o))return false;j.ord.push(o);return true};j.ord=[];const g=mias(S,i),al=new Map(g.map(k=>[k,num(z[k])?alcance(S,m,k,i):new Map])),T=j.obj,dT=distancias(m,[T]);
 const est=k=>{const[a,b]=espera(S,m,i,k);return a+(b-a)*.6},vetado=k=>z[k].o>=0&&(pacto(S,i,z[k].o)&&!(k==T&&S.t>8&&azar(S)<.15)||F&&!S.J[z[k].o].ia&&S.t<TREGUA);
 const junta=(k,x=1.05)=>{if(vetado(k))return null;const L=[];let f=0;for(const c of g.filter(c=>al.get(c).has(k)).sort((a,b)=>FA(z[b])-FA(z[a]))){if(gasto(S,i,j.ord)>=N)break;const q=quedan(S,i,c);if(al.get(c).get(k).mar){q.tan=Math.min(q.tan,CUPO);q.inf=Math.min(q.inf,CUPO-q.tan)}else if(q.inf>1&&R[c].v.some(v=>z[v].o>=0&&z[v].o!=i))q.inf--;if(c==T)continue;if(!FA(q))continue;L.push({t:'mov',de:c,a:k,inf:q.inf,tan:q.tan});f+=FA(q);if(f>est(k)*x)return L}return null};
 const ataca=(k,x)=>{const L=junta(k,x);return!!L&&L.every(pon)};
 // alguien esta a punto de ganar
 for(const q of S.J)if(q!=j&&q.racha>=0&&(!F||azar(S)<.5)){const s=g.find(k=>z[k].silo&&z[k].silo<=S.t&&lejos(m,k,q.obj)<=ALCM);if(s!=null&&!vetado(q.obj))pon({t:'mis',de:s,a:q.obj});ataca(q.obj,1)}
 const listo=g.filter(k=>z[k].silo&&z[k].silo<=S.t);if(z[T].o!=i&&!ataca(T,F?1.3:1.05)&&!vetado(T)&&!j.ord.length&&N>1){const s=listo.find(k=>lejos(m,k,T)<=ALCM);if(s!=null){j.ord.push({t:'mis',de:s,a:T});const L=junta(T,.58);if(L&&!L.some(o=>o.de==s&&0))L.every(pon);else j.ord=[]}}
 const cen=g.filter(k=>z[k].fab).sort((a,b)=>(dT[a]??9)-(dT[b]??9)),fabrica=()=>{for(const k of cen){const f=libre(S,i),n=Math.min(f.oro/5|0,f.hueco);if(n>0&&pon({t:'fab',en:k,u:'tan',n}))return true;const h=Math.min(f.oro/2|0,f.hueco,3);if(n<1&&h>1&&pon({t:'fab',en:k,u:'inf',n:h}))return true}return false};
 if(z[T].o>=0&&z[T].o!=i&&!(j.mem[T]&&S.t-j.mem[T].t<2)&&j.oro>=PRE.sat&&azar(S)<(F?.25:.6)&&!j.sat.length)pon({t:'sat',en:T});
 for(const s of g.filter(k=>z[k].silo&&z[k].silo<=S.t)){const c=R.map(r=>r.id).filter(k=>z[k].o>=0&&z[k].o!=i&&!vetado(k)&&lejos(m,s,k)<=ALCM&&j.mem[k]&&S.t-j.mem[k].t<2&&(FD(j.mem[k])>=12||j.mem[k].silo)).sort((a,b)=>FD(j.mem[b])-FD(j.mem[a]))[0];if(c!=null)pon({t:'mis',de:s,a:c})}
 const exp=R.map(r=>r.id).filter(k=>z[k].o!=i&&k!=T&&(z[k].o<0||azar(S)<(F?.25:.5))).sort((a,b)=>((dT[a]??9)+est(a)/8)-((dT[b]??9)+est(b)/8));
 if(j.oro>=(S.t<3?5:15))fabrica();for(const k of exp)if(ataca(k,F?1.25:1.05))break;
 if(!j.ord.some(o=>o.t=='fab'))fabrica();
 if(j.oro>=PRE.silo+4&&S.t>3&&!g.some(k=>z[k].silo)&&azar(S)<.4){const k=g.slice().sort((a,b)=>lejos(m,a,T)-lejos(m,b,T))[0];pon({t:'con',q:'silo',en:k})}
 // acercar el ejercito mas fuerte, o proteger el objetivo conseguido
 for(const c of g.filter(k=>k!=T).sort((a,b)=>FA(z[b])-FA(z[a]))){const q=quedan(S,i,c);if(FA(q)<4)continue;const b=[...al.get(c)].filter(([k,w])=>z[k].o==i&&(dT[k]??9)<(dT[c]??9)&&!(w.mar&&num(q)>CUPO)).sort((a,b)=>(dT[a[0]]??9)-(dT[b[0]]??9))[0];if(b&&pon({t:'mov',de:c,a:b[0],inf:q.inf,tan:q.tan}))break}}
/** Para simular: la persona tambien la lleva la maquina. */
export const piensa=(S,m,i)=>ia(S,m,S.J[i]);
