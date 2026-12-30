// Motor de reglas. No sabe de pantallas ni de red: la tele lo ejecuta y los moviles lo usan para prever.
// S es el estado (se puede guardar como JSON salvo S.m, que es el mundo).
export const ARM={inf:{n:'Infantería',a:1,d:2,c:[3,0,0,0],niv:0,carga:1},art:{n:'Artillería',a:2,d:2,c:[3,1,0,1],niv:1,carga:2},tan:{n:'Tanques',a:4,d:3,c:[5,1,1,2],niv:2,carga:2},dro:{n:'Drones',a:2,d:1,c:[2,1,0,1],niv:2,carga:1},bar:{n:'Barcos',a:3,d:3,c:[5,1,1,2],niv:2},avi:{n:'Aviones',a:4,d:3,c:[6,1,2,3],niv:3},sub:{n:'Submarinos',a:4,d:2,c:[6,1,2,3],niv:3},mis:{n:'Misiles',a:4,d:0,c:[4,1,1,1],niv:3}};
export const TIERRA=['inf','art','tan','dro'],MARES=['bar','sub'],TODAS=Object.keys(ARM),SINGENTE=['dro','mis'];
export const ARMAS={s:['inf','tan','bar','avi'],m:['inf','art','tan','dro','bar','avi'],x:TODAS};
export const RN={A:'alimentos',M:'materias primas',E:'energía',I:'industria'};
export const MOD={s:{R:12,k:3,t:90,n:'Sencillo',ini:3,cada:3,priv:0},m:{R:16,k:4,t:150,n:'Medio',ini:4,cada:2,priv:4},x:{R:22,k:5,t:240,n:'Máximo',ini:5,cada:2,priv:3}};
export const FAMS={conquista:'Conquista',mercado:'Mercado',rutas:'Rutas',industria:'Industria',riqueza:'Riqueza',militar:'Poder militar'};
// en facil, los rivales no atacan antes de la ronda 4, ni a una persona antes de la 6
export const TREGUA={todos:4,persona:6};
export const DIF={f:{n:'Fácil',d:'Los rivales tienen menos oro, una orden menos y no te atacan hasta la ronda 6.'},n:{n:'Normal',d:'Los rivales juegan con tus mismas reglas.'},d:{n:'Difícil',d:'Los rivales tienen más oro y una orden más.'}};
// oro por ronda de los rivales del modo de un jugador, segun la dificultad
export const EXTRA={f:-4,d:6};
export const CRECE=3; // cada cuantas rondas crece la poblacion
export const META={conquista:{s:7,m:10,x:10},riqueza:{s:90,m:160,x:130},industria:{s:17,m:20,x:17},rutas:{s:2,m:2,x:3},militar:{s:2,m:5,x:2},mercado:{s:3,m:5,x:3},neutral:{s:8,m:10,x:8}};
const CUOTA={s:[0,0,.5,.55,.4,.35,.3],m:[0,0,.5,.55,.4,.3,.25],x:[0,0,0,.4,.3,.25,.2]};
export const TRA={noag:{n:'Pacto de no agresión',f:10,d:'Nadie ataca, bloquea ni sabotea al otro.'},com:{n:'Tratado comercial',f:10,d:'Una entrega fija cada ronda.'},tra:{n:'Acuerdo de tránsito',f:10,d:'Tropas y mercancías pueden cruzar.'},ali:{n:'Alianza',f:20,d:'No agresión, tránsito y defensa común.'}};
export const tratados=S=>S.modo=='s'?['noag']:S.nj==2?['noag','com','tra']:['noag','com','tra','ali'];
export const MUNDIALES={epidemia:'Epidemia: las 3 regiones más pobladas perderán 200.000 habitantes.',bonanza:'Años de bonanza: las regiones de los países bien alimentados ganarán población.',migracion:'Migración: la población huirá de las regiones en guerra.',cosecha:'Mala cosecha: las regiones agrícolas producirán la mitad.',revolucion:'Revolución: las regiones recién conquistadas con menos de 2 unidades se rebelarán.',golpe:'Golpe de Estado: quien pase hambre esta ronda tendrá una orden menos en la próxima.',independencia:'Independencia: las regiones rebeldes sin tropas volverán a ser neutrales.',mina:'Nueva mina: cada país dará con materias primas en su montaña menos poblada.',crisis:'Crisis industrial: caerá el precio de las manufacturas.',motin:'Motín: los ejércitos sin abastecer o sin cobrar perderán 1 unidad.',temporal:'Temporal: los puertos funcionarán a la mitad.'};
export const PRIVADAS={apoyo:{n:'Apoyo popular',d:'Una región tuya suma 2 a su milicia y no puede rebelarse durante 3 rondas.',reg:1},yacimiento:{n:'Yacimiento de energía',d:'Una región tuya da 2 de energía más por ronda.',reg:1},fertiles:{n:'Tierras fértiles',d:'Una región tuya da 2 alimentos más por ronda.',reg:1},innovacion:{n:'Innovación',d:'Tu próxima fabricación no exige nivel de industria.'},agente:{n:'Agente infiltrado',d:'Tu próximo sabotaje es gratis y no exige estar cerca.'}};
export const cero=()=>({inf:0,art:0,tan:0,dro:0,bar:0,avi:0,sub:0,mis:0}),suma=u=>TODAS.reduce((s,k)=>s+(u[k]||0),0),terr=u=>TIERRA.reduce((s,k)=>s+(u[k]||0),0);
const fz=(u,t,L=TIERRA)=>L.reduce((s,k)=>s+(u[k]||0)*ARM[k][t],0);
export const FA=u=>fz(u,'a'),FD=u=>fz(u,'d'),pts=n=>Math.floor(n+1e-9);
const azar=S=>(S.sem=S.sem*48271%2147483647)/2147483647,uno=(S,a)=>a[azar(S)*a.length|0],mezcla=(S,a)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=azar(S)*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
export const mias=(S,i)=>S.m.R.filter(g=>g.o==i);
export const gente=n=>n>=10?(n/10).toFixed(1).replace('.',',')+' millones':n?n*100+'.000':'0';
/** Quita bajas: primero lo mas barato. Devuelve cuantos soldados mueren. */
function bajas(u,t,p,L=TIERRA){p=pts(p);let n=0;for(const k of ['inf','dro','art','tan','bar','sub','avi'].filter(k=>L.includes(k))){const q=Math.min(u[k],ARM[k][t]?p/ARM[k][t]|0:0);u[k]-=q;p-=q*ARM[k][t];if(!SINGENTE.includes(k))n+=q}return n}
function distancias(S,ini,tope=99){const d={};let q=[];for(const i of ini){d[i]=0;q.push(i)}for(const c of q)if(d[c]<tope)for(const v of S.m.R[c].vec)if(d[v]==null){d[v]=d[c]+1;q.push(v)}return d}
export const distancia=(S,a,b)=>{const d=distancias(S,[a])[b];return d==null?99:d};

// ---------- principio de la partida
export function crearPartida(m,jug,sem){const modo=m.modo,S={v:1,m,modo,nj:m.nj,sem:sem||m.sem,ronda:1,R:MOD[modo].R,k:MOD[modo].k,fase:'objetivo',pre:{A:3,M:3,E:3,F:7},pas:{},bloq:null,calma:0,priv:[],trat:[],nid:1,mund:null,gana:null,hist:[]};
 for(let i=0;i<9;i++)azar(S);
 const comp={AAI:12,AIM:9,AEEI:13.3,AIMM:10.35,AAEI:9.8,AAIM:8.7,AAEEI:10.9,AAIMM:9.8};
 for(const g of m.R)Object.assign(g,{o:-1,u:cero(),niv:2,nue:null,pop:8+(azar(S)*5|0),occ:-9,sin:0,ext:null,apoyo:0,para:0,lucha:0,des:0});
 for(let i=0;i<m.nj;i++){const g=m.PA[i].regs.map(x=>m.R[x]),y=azar(S)<.5?'M':'E',t=modo=='s'?['A','I',azar(S)<.5?'M':'A']:modo=='m'?['A','I',y,azar(S)<.5?y:'A']:['A','I','A',y,y],p=comp[[...t].sort().join('')];
  g.sort((a,b)=>b.mon-a.mon);t.sort((a,b)=>'MEIA'.indexOf(a)-'MEIA'.indexOf(b));g.forEach((x,j)=>{x.o=i;x.t=t[j];x.pop=(p|0)+(azar(S)<p%1?1:0)});
  g.find(x=>x.t=='I').u.inf+=2;const f=g.find(x=>x.t!='I'&&x.v.some(v=>m.R[v].o!=i))||g[0];f.u.inf+=2}
 const tip=modo=='s'?'AMI':'AMEI',lib=mezcla(S,m.R.filter(g=>g.o<0));lib.forEach((g,i)=>g.t=tip[i%tip.length]);S.tes=20*lib.length;
 S.J=jug.map((q,i)=>({i,n:m.PA[i].n,nombre:q.nombre||'',ia:!!q.ia,niv:q.niv||'n',oro:20,st:{A:5,M:5,E:modo=='s'?0:5},sm:0,cm:0,causa:{},matados:0,ham:0,bat:0,imp:1,av:0,conf:false,ord:[],merc:{A:0,M:0,E:0},manu:true,ayuda:false,falta:0,cartas:[],pausa:true,vivo:true,rescate:true,inf:[],obj:null,alt:null,opc:null,innov:false,agente:false,golpe:false,rev:false}));
 for(const j of S.J){const L=mezcla(S,Object.keys(FAMS)).map(f=>crearObj(S,j,f)).filter(Boolean);for(const o of L)medir(S,j,o,true);j.opc=modo=='x'?[[L[0],L[1]],[L[2],L[3]||L[1]]]:[[L[0]],[L[1]]];if(j.ia)elegir(S,j.i,azar(S)*2|0)}
 return S}
function crearObj(S,j,f){const R=S.m.R,g=mias(S,j.i),d=distancias(S,g.map(x=>x.id)),x=S.modo;
 if(f=='conquista'){let c=R.filter(r=>r.o<0&&d[r.id]==2);if(!c.length)c=R.filter(r=>r.o<0&&(d[r.id]==1||d[r.id]==3));return c.length?{f,reg:uno(S,c).id}:null}
 if(f=='mercado'){const c=(x=='s'?['A','M']:['A','M','E']).filter(t=>{const n=g.filter(r=>r.t==t).length;return n==1||n==0&&x=='x'});return c.length?{f,r:uno(S,c),q:CUOTA[x][S.nj],h:META.mercado[x],k:0}:null}
 if(f=='rutas'){const n=META.rutas[x],p=R.filter(r=>r.port&&r.o<0).sort((a,b)=>d[a.id]-d[b.id]),c=p.slice(0,1).concat(p.slice(1).sort((a,b)=>(d[a.id]<2)-(d[b.id]<2))).slice(0,n).map(r=>r.id);return c.length==n?{f,L:c}:null}
 return{f}}
export function meta(S,f){const x=S.modo,k=S.nj==2?(x=='s'?.85:.75):S.nj==3&&x!='s'?.88:1;return Math.max(f=='conquista'?MOD[x].ini+2:0,Math.round(META[f][x]*k))}
export const elegido=j=>!!j.obj;
export function elegir(S,i,k){const j=S.J[i];if(j.obj||!j.opc||!j.opc[k])return false;j.obj=j.opc[k];const o=j.opc[1-k];j.alt=o.find(a=>!j.obj.some(b=>b.f==a.f))||null;j.opc=null;j.av=avance(S,j);return true}

// ---------- cuentas
export const produce=(S,g)=>{let x=(g.pop/2|0)+(g.t=='I'?2*(g.niv-1):0);if(g.para>=S.ronda)x=0;else if(g.t=='A'&&activa(S,'cosecha'))x=x/2|0;return x};
export const activa=(S,c)=>!!S.mund&&S.mund.c==c&&S.mund.r==S.ronda;
export function cuenta(S,i){const c={A:0,M:0,E:0,I:0,pop:0,un:0,sold:0};for(const g of mias(S,i)){if(!g.rebel){c[g.t]+=produce(S,g);if(g.ext)for(const k in g.ext)c[k]+=g.ext[k]}c.pop+=g.pop;for(const k of TODAS){const n=(g.u[k]||0)+(g.nue?g.nue[k]:0);c.un+=n;if(!SINGENTE.includes(k))c.sold+=n}}c.come=Math.ceil(c.pop/10)+Math.ceil(c.un/4);c.imp=mias(S,i).reduce((s,g)=>s+(g.pop/5|0),0);c.man=Math.ceil(c.un/3);c.tope=(c.pop+c.sold)*.25|0;return c}
export const costeU=(k,n,modo)=>{const c=ARM[k].c;return{oro:c[0]*n,M:c[1]*n,E:modo=='s'?0:c[2]*n,I:c[3]*n}};
export function coste(S,o,j){if(o.t=='rec')return{oro:3*o.n};if(o.t=='fab')return costeU(o.u,o.n,S.modo);if(o.t=='con')return{puerto:{oro:10,M:3},industria:{oro:10,M:3},puente:{oro:12+(peajeNeutral(S,o)?5:0),M:4},reparar:{oro:5,M:2}}[o.q];if(o.t=='ope'&&o.q=='sabotaje')return{oro:j&&j.agente?0:8};return{}}
const peajeNeutral=(S,o)=>{const l=S.m.L[o.l];return l&&(S.m.R[l.a].o<0||S.m.R[l.b].o<0)};
export const reservado=(S,i)=>S.priv.reduce((s,p)=>s+(p.de==i&&(p.est=='pend'||p.est=='si')?p.n*p.p:0),0);
export function libre(S,j,ord=j.ord,merc=j.merc){const c=cuenta(S,j.i),f={oro:j.oro,M:j.st.M,E:j.st.E,A:j.st.A,I:c.I,gente:c.tope-c.sold};let ag=j.agente;for(const o of ord){const k=coste(S,o,{agente:ag});if(o.t=='ope'&&o.q=='sabotaje')ag=false;for(const q in k)f[q]-=k[q];if(o.t=='rec'||o.t=='fab'&&!SINGENTE.includes(o.u))f.gente-=o.n;if(o.t=='lic')f.gente+=o.n}for(const q in merc){const n=merc[q];if(n>0)f.oro-=n*S.pre[q];else f[q]+=n}return f}
export const ordenes=(S,j)=>Math.max(1,S.k+(j.niv=='d'?1:0)+(j.ayuda?1:0)-(j.golpe?1:0));
export const vigente=(S,a,b,T)=>S.trat.some(t=>t.est=='si'&&T.includes(t.t)&&(t.a==a&&t.b==b||t.a==b&&t.b==a));
export const enPaz=(S,a,b)=>vigente(S,a,b,['noag','ali']),transito=(S,a,b)=>vigente(S,a,b,['tra','ali']);
export const puenteAbierto=(S,l)=>!!l.puente&&!l.puente.obra&&!l.puente.cerrado;
const cruza=(S,l,i)=>puenteAbierto(S,l)&&(l.puente.o==i||transito(S,l.puente.o,i));
export const bloqueado=(S,i)=>!!S.bloq&&S.bloq.contra.includes(i);
export const fuerzaMar=(S,i)=>mias(S,i).reduce((s,g)=>s+fz(g.u,'a',MARES),0);
/** Adonde llega un ejercito: Map region -> {d, mar}. Hasta 3 regiones por terreno propio o autorizado; se detiene al entrar en ajeno. Desde un puerto, tambien a cualquier otra region con puerto. */
export function alcance(S,de,i){const R=S.m.R,d=new Map([[de,{d:0}]]),q=[de];
 for(const c of q){const w=d.get(c);if(w.d>=3||c!=de&&R[c].o!=i&&!(R[c].o>=0&&transito(S,i,R[c].o)))continue;const sale=[...R[c].v];if(c==de&&R[c].port&&!bloqueado(S,i))for(const t of R)if(t.port&&!d.has(t.id))d.set(t.id,{d:1,mar:true});for(const l of R[c].mar){const v=l.a==c?l.b:l.a;if(cruza(S,l,i))sale.push(v);else if(c==de&&R[c].port&&!bloqueado(S,i)&&!d.has(v)){d.set(v,{d:1,mar:true})}}
  for(const v of sale)if(!d.has(v)||d.get(v).mar){d.set(v,{d:w.d+1});q.push(v)}}
 for(const [v,w] of d)if(w.mar)w.d=1;d.delete(de);return d}
export const cupoMar=(S,g)=>((3+3*(g.u.bar||0))/(activa(S,'temporal')?2:1))|0;
export const carga=u=>TIERRA.reduce((s,k)=>s+(u[k]||0)*ARM[k].carga,0);
/** Que puede moverse de una region a otra. */
export function movible(S,o,i){const g=S.m.R[o.de],t=S.m.R[o.a],u=cero(),al=alcance(S,g.id,i).get(t.id),propio=t.o==i;
 if(al)for(const k of TIERRA)u[k]=g.u[k];if(al&&al.d>2&&!propio)u.dro=0;
 const da=distancia(S,g.id,t.id);if(g.u.avi&&(propio||da<=3))u.avi=g.u.avi;if(g.u.mis&&propio)u.mis=g.u.mis;
 if(propio&&g.port&&t.port){u.bar=g.u.bar;u.sub=g.u.sub}return{u,mar:!!(al&&al.mar)}}
/** Regiones a las que se puede mandar algo desde una. */
export function destinos(S,j,de){const q=quedan(S,j,de),R=S.m.R;return new Set(R.filter(t=>{if(t.id==de)return false;const u=movible(S,{de,a:t.id},j.i).u;return TODAS.some(k=>u[k]>0&&q[k]>0&&(t.o==j.i||TIERRA.includes(k)||k=='avi'))}).map(t=>t.id))}
export const milicia=(S,g)=>(g.o<0?META.neutral[S.modo]-(g.des||0):4)+(g.apoyo>=S.ronda?2:0);
/** Un ataque fallido cansa a la milicia neutral: la mitad de la fuerza atacante, y como mucho la mitad de la milicia. Recupera 2 por ronda. */
const cansa=(S,g,f)=>Math.min(META.neutral[S.modo]/2|0,(g.des||0)+(f/2|0));
const aliadas=(S,g)=>g.o<0?0:g.v.reduce((s,v)=>{const x=S.m.R[v];return s+(x.o>=0&&x.o!=g.o&&vigente(S,x.o,g.o,['ali'])?FD(x.u)*fuerzaE(S,x)*.5:0)},0);
const fuerzaE=(S,g)=>g.sin>0||g.o>=0&&S.J[g.o].imp<1?.5:1;
export function defensa(S,g,art){return(FD(g.u)*fuerzaE(S,g)+(g.u.avi||0)*ARM.avi.d+aliadas(S,g)+milicia(S,g))*(g.mon&&!art?1.25:1)}
export const ataque=(S,o)=>(FA(o.u)*fuerzaE(S,S.m.R[o.de]))+(o.u.avi||0)*ARM.avi.a;
/** Parte de guerra: que puede pasar en un ataque, contando solo lo que sabe quien ataca. ver: gana | pierde | duda. */
export function parte(S,j,o){const R=S.m.R,g=R[o.a],V=j.ord.filter(q=>q.t=='mov'&&q.a==o.a&&q!=o).concat(o),art=V.some(q=>q.u.art),a=V.reduce((s,q)=>s+ataque(S,q),0),ne=g.o<0,ve=ne||!!g.ve,mis=4*j.ord.filter(q=>q.t=='ope'&&q.q=='misil'&&q.a==o.a).length,mon=g.mon&&!art?1.25:1,mil=milicia(S,g),n=[[0,0],[1,3],[4,7],[8,Infinity]][ve?0:g.tam||0];
 const d0=Math.max(0,ve?defensa(S,g,art)-mis:(n[0]*2+mil)*mon-mis),d1=Math.max(0,ve?d0:(n[1]*3+mil)*mon-mis),ver=a>d1?'gana':a<=d0?'pierde':'duda';
 const tras=f=>{const baja=cero(),queda=cero();for(const v of V){const u={...cero(),...v.u};bajas(u,'a',FA(u)*f);for(const k of TIERRA){baja[k]+=(v.u[k]||0)-u[k];queda[k]+=u[k]}}return{baja,queda}};
 const si=tras(a>0?Math.min(.75,.5*Math.min(a,d1)/a):0),no=tras(.5),x={...g.u};if(ve&&!ne)bajas(x,'d',FD(g.u)*Math.min(.75,.5*a/Math.max(1,d0)));const t=ve&&!ne?TIERRA.reduce((s,k)=>(s[k]=g.u[k]-x[k],s),cero()):null;
 return{ne,ve,a:Math.round(a),d0:Math.round(d0),d1:Math.round(d1),mil,mis,mon:mon>1,art:!!(art&&g.mon),n,ver,falta:ver=='gana'?0:Math.max(1,Math.floor((d1<Infinity?d1:d0)-a)+1),si,no,ocupa:!!(si.queda.inf||si.queda.tan),suyas:t,mil2:ne?META.neutral[S.modo]-cansa(S,g,a):mil,media:V.some(v=>fuerzaE(S,R[v.de])<1),avi:V.some(v=>v.u.avi),otros:V.length-1}}
/** Unidades que se pueden mandar todavia, descontando lo ya ordenado. */
export function quedan(S,j,de,menos=-1){const u={...S.m.R[de].u};j.ord.forEach((o,n)=>{if(n!=menos&&(o.t=='mov'&&o.de==de))for(const k in o.u)u[k]-=o.u[k];if(n!=menos&&o.t=='lic'&&o.en==de)u.inf-=o.n;if(n!=menos&&o.t=='ope'&&o.q=='misil'&&o.en==de)u.mis--});return u}
/** null si la orden vale; si no, el motivo. */
export function porque(S,j,o){const R=S.m.R,g=R[o.t=='mov'?o.de:o.en],ent=n=>Number.isInteger(n)&&n>0&&n<99,i=j.i;if(!g||g.o!=i)return'Esa región no es tuya';
 if(o.t=='rec')return!ent(o.n)?'Cantidad no válida':g.pop-o.n<4?'Quedaría muy poca población':null;
 if(o.t=='lic')return!ent(o.n)||quedan(S,j,g.id).inf<o.n?'No hay tanta infantería':null;
 if(o.t=='fab'){const a=ARM[o.u];if(!a||o.u=='inf'||!ARMAS[S.modo].includes(o.u)||!ent(o.n))return'Arma no válida';if(g.t!='I')return'Hace falta una región industrial';if(g.niv<a.niv&&!j.innov)return'Hace falta industria de nivel '+a.niv;if(MARES.includes(o.u)&&!g.port)return'Hace falta un puerto en esta región';return SINGENTE.includes(o.u)||g.pop-o.n>=4?null:'Quedaría muy poca población'}
 if(o.t=='mov'){const t=R[o.a];if(!t||t==g||!o.u)return'Destino no válido';const v=movible(S,o,i),q=quedan(S,j,g.id);let n=0;for(const k of TODAS){const x=o.u[k]||0;if(!Number.isInteger(x)||x<0||x>v.u[k]||x>q[k])return'Alguna unidad no puede llegar';n+=x}if(!n)return'Elige alguna unidad';if(t.o!=i&&!terr(o.u)&&!o.u.avi)return'Hacen falta tropas o aviones';if(v.mar&&carga(o.u)>cupoMar(S,g))return'No caben: por mar van '+cupoMar(S,g)+' cargas. Quita tropas o trae barcos';return null}
 if(o.t=='con'){if(o.q=='puerto')return g.port||!g.sitio?'Aquí no cabe un puerto':null;if(o.q=='industria')return g.t!='I'||g.niv>=3?'No se puede mejorar':null;const l=S.m.L[o.l];if(S.modo=='s'||!l||!l.est||l.a!=g.id&&l.b!=g.id)return'Aquí no hay estrecho';const w=R[l.a==g.id?l.b:l.a];
  if(o.q=='puente')return l.puente?'Ya hay un puente':w.o==i||w.o<0||transito(S,i,w.o)?null:'Necesitas un tratado de tránsito con '+S.J[w.o].n;if(o.q=='reparar')return l.puente&&l.puente.cerrado?null:'No está cerrado'}
 if(o.t=='ope'){if(o.q=='sabotaje'){const l=S.m.L[o.l];if(S.modo=='s'||!l||!l.puente||l.puente.cerrado||l.puente.prot>=S.ronda)return'Ese puente no se puede sabotear';return j.agente||[l.a,l.b].some(x=>x==g.id||R[x].vec.includes(g.id))?null:'Está demasiado lejos'}
  if(o.q=='misil'){const t=R[o.a];return!t||t.o==i?'Objetivo no válido':quedan(S,j,g.id).mis<1?'No quedan misiles':distancia(S,g.id,t.id)>3?'Está a más de 3 regiones':null}
  if(o.q=='bloqueo')return!g.u.bar&&!g.u.sub?'Hacen falta barcos':!Array.isArray(o.contra)||o.contra.some(x=>x==i||!S.J[x])?'Elige a quién':null;
  if(o.q=='naval')return!g.u.bar&&!g.u.sub?'Hacen falta barcos':o.a==i||!S.J[o.a]?'Elige a quién':null}
 return'Orden no válida'}
/** Lo que llega de un movil no se usa tal cual: se comprueba entero y en orden. */
export function validar(S,j,ord,merc){const N=ordenes(S,j),x={...j,ord:[],merc:{A:0,M:0,E:0}},ok=f=>f.oro>=reservado(S,j.i)&&f.M>=0&&f.E>=0&&f.A>=0&&f.I>=0;
 for(const b of Array.isArray(ord)?ord.slice(0,9):[]){if(x.ord.length>=N||!b)continue;const o={t:b.t};for(const k of['en','n','u','de','a','q','l','contra'])if(b[k]!==undefined)o[k]=b[k];if(o.t=='mov'){const u={};for(const k of TODAS)if(b.u&&b.u[k])u[k]=b.u[k];o.u=u}
  if(porque(S,x,o))continue;const f=libre(S,x,[...x.ord,o]);if(!ok(f)||f.gente<0&&(o.t=='rec'||o.t=='fab'&&!SINGENTE.includes(o.u)))continue;x.ord.push(o);if(o.t=='fab'&&ARM[o.u].niv>S.m.R[o.en].niv)x.innov=false;if(o.t=='ope'&&o.q=='sabotaje')x.agente=false}
 for(const k of S.modo=='s'?['A','M']:['A','M','E']){const n=merc&&merc[k];if(!Number.isInteger(n)||Math.abs(n)>40)continue;const w={...x.merc,[k]:n};if(ok(libre(S,j,x.ord,w)))x.merc=w}
 return{ord:x.ord,merc:x.merc}}

// ---------- objetivos
function medir(S,j,o,ini){const L=x=>Math.max(0,Math.min(1,x)),g=mias(S,j.i);
 if(o.f=='conquista'){const i=MOD[S.modo].ini;return(L((g.length-i)/(meta(S,o.f)-i))+(S.m.R[o.reg].o==j.i))/2}
 if(o.f=='mercado'){const q=cuotaDe(S,j.i,o.r);if(ini)o.q0=Math.min(q,o.q-.05);const a=L((q-o.q0)/(o.q-o.q0));return a<1?a:.8+.2*L(o.k/o.h)}
 if(o.f=='rutas')return o.L.filter(i=>S.m.R[i].o==j.i).length/o.L.length;
 if(o.f=='industria'){const x=cuenta(S,j.i).I;if(ini)o.x0=Math.min(x,meta(S,o.f)-3);return L((x-o.x0)/(meta(S,o.f)-o.x0))}
 if(o.f=='riqueza'){const a=L((j.oro-20)/(meta(S,o.f)-20));return a>=1&&S.modo!='s'&&S.J.some(q=>q!=j&&q.oro>j.oro)?.95:a}
 if(o.f=='militar'){const mia=poder(S,j.i),otra=Math.max(0,...S.J.filter(q=>q!=j).map(q=>poder(S,q.i)))*(S.modo=='x'?1.2:1);let a=mia>otra?1:.9*L(otra?mia/otra:1);if(ini)o.a0=Math.min(a,.9);if(!j.bat)a=L((a-(o.a0||0))/(1-(o.a0||0)));return(a+L(j.bat/META.militar[S.modo]))/2}}
export const cuotaDe=(S,i,t)=>{let a=0,b=0;for(const g of S.m.R)if(g.t==t){const n=produce(S,g);b+=n;if(g.o==i)a+=n}return b?a/b:0};
export const poder=(S,i)=>mias(S,i).reduce((s,g)=>s+fz(g.u,'a',TODAS.filter(k=>k!='mis')),0);
export const avance=(S,j,obj=j.obj)=>obj&&mias(S,j.i).length?obj.reduce((s,o)=>s+medir(S,j,o),0)/obj.length:0;
export const puedeCambiar=(S,j)=>!!j.alt&&S.fase=='plan'&&S.ronda>=S.R/2&&Math.max(...S.J.map(q=>q.av))-j.av>=.15;
export function cambiar(S,i){const j=S.J[i];if(!puedeCambiar(S,j))return false;const p=j.obj.slice().sort((a,b)=>medir(S,j,a)-medir(S,j,b))[0];j.obj=j.obj.map(o=>o==p?j.alt:o);j.alt=null;j.av=avance(S,j);j.cambio=true;return true}
export const umbral=S=>1-.1*Math.max(0,S.ronda-(S.R-3))-1e-4;

// ---------- entre jugadores
export function pedir(S,i,p){const j=S.J[i],a=S.J[p.a],ks=S.modo=='s'?['A','M']:['A','M','E'];if(S.fase!='plan'||!a||p.a==i||!a.vivo||!ks.includes(p.r)||!Number.isInteger(p.n)||p.n<1||p.n>12||!Number.isInteger(p.p)||p.p<1||Math.abs(p.p-S.pre[p.r])>2)return'Solicitud no válida';if(S.priv.filter(q=>q.de==i).length>=3)return'Ya has enviado 3 solicitudes';if(libre(S,j).oro-reservado(S,i)<p.n*p.p)return'No tienes oro para reservarlo';
 S.priv.push({id:S.nid++,de:i,a:p.a,r:p.r,n:p.n,p:p.p,est:'pend',ia:a.ia?iaVende(S,a,{...p,de:i}):null});if(!a.ia)a.conf=false;return null}
export function responder(S,i,id,v){const p=S.priv.find(p=>p.id==id&&p.a==i);if(!p||S.fase!='plan')return false;p.est=v?'si':'no';return true}
export function proponer(S,i,p){const j=S.J[i],b=S.J[p.b];if(S.fase!='plan'||!b||p.b==i||!b.vivo||!tratados(S).includes(p.t))return'Propuesta no válida';if(S.trat.some(t=>t.t==p.t&&(t.a==i&&t.b==p.b||t.a==p.b&&t.b==i)&&(t.est=='pend'||t.est=='si'&&t.quedan>1)))return'Ya hay uno igual';if(libre(S,j).oro-reservado(S,i)<TRA[p.t].f)return'No tienes oro para la fianza';
 const t={id:S.nid++,t:p.t,a:i,b:p.b,est:'pend',pub:!!p.pub,acepta:null};if(p.t=='com'){if(!RN[p.r]||p.r=='I'||!Number.isInteger(p.n)||p.n<1||p.n>12||!Number.isInteger(p.p)||p.p<1||p.p>8)return'Propuesta no válida';Object.assign(t,{r:p.r,n:p.n,p:p.p})}
 S.trat.push(t);if(b.ia)t.acepta=azar(S)<(p.t=='com'?.5:.6)&&b.oro>=TRA[p.t].f&&b.av<.75;else b.conf=false;return null}
export function responderT(S,i,id,v){const t=S.trat.find(t=>t.id==id&&t.b==i&&t.est=='pend');if(!t||S.fase!='plan')return false;t.acepta=!!v;return true}
export function romper(S,i,id,v){const t=S.trat.find(t=>t.id==id&&t.est=='si'&&(t.a==i||t.b==i));if(!t||S.fase!='plan')return false;t.rompe=v?i:null;return true}
function quiebra(S,t,i,ev){const o=t.a==i?t.b:t.a;S.J[o].oro+=2*TRA[t.t].f;t.est='fin';ev.push([`${S.J[i].n} rompe su ${TRA[t.t].n.toLowerCase()} con ${S.J[o].n}`,i]);S.J[o].inf.push(`${S.J[i].n} ha roto vuestro tratado. Te quedas con su fianza.`)}
export function jugarCarta(S,i,n,reg){const j=S.J[i],c=j.cartas[n],p=PRIVADAS[c],g=S.m.R[reg];if(!p||S.fase!='plan'||p.reg&&(!g||g.o!=i))return false;j.cartas.splice(n,1);if(c=='apoyo')g.apoyo=S.ronda+2;if(c=='yacimiento')g.ext={...g.ext,E:((g.ext||{}).E||0)+2};if(c=='fertiles')g.ext={...g.ext,A:((g.ext||{}).A||0)+2};if(c=='innovacion')j.innov=true;if(c=='agente')j.agente=true;return true}

// ---------- la ronda
/** Prepara la planificacion: cartas, ayuda y paises automaticos. Devuelve las noticias. */
export function empezarRonda(S){const nov=[],c=MOD[S.modo];S.fase='plan';S.priv=[];S.trat=S.trat.filter(t=>t.est=='si');if(S.mund&&S.mund.r<S.ronda)S.mund=null;
 if(!S.mund&&S.ronda<S.R&&S.ronda%c.cada==0){let q=Object.keys(MUNDIALES);if(!S.m.R.some(g=>g.rebel))q=q.filter(x=>x!='independencia');if(S.ronda<3)q=q.filter(x=>x!='epidemia'&&x!='revolucion');const k=uno(S,q);S.mund={c:k,r:S.ronda+1};nov.push(['La próxima ronda. '+MUNDIALES[k],-1])}
 if(S.mund&&S.mund.r==S.ronda)nov.push(['Esta ronda. '+MUNDIALES[S.mund.c],-1]);
 if(c.priv&&S.ronda%c.priv==0){for(const j of S.J)if(j.vivo&&j.cartas.length<2)j.cartas.push(uno(S,Object.keys(PRIVADAS)));nov.push(['Cada país recibe una carta privada',-1])}
 for(const j of S.J)j.ayuda=false;const v=S.J.filter(j=>j.vivo),mx=Math.max(...v.map(j=>j.av)),mn=Math.min(...v.map(j=>j.av));if(S.ronda>2&&mx-mn>=.15)for(const j of v)if(j.av==mn){j.ayuda=true;j.oro+=8;nov.push([`${j.n} va muy por detrás y recibe 8 lingotes y una orden más`,j.i])}
 if(S.ronda==Math.ceil(S.R/2)+(S.R/2%1?0:1))nov.push(['Se ha detectado una señal de origen desconocido',-1]);if(S.ronda==S.R-2)nov.push(['Objetos no identificados se acercan al planeta: quedan 3 rondas',-1]);if(S.ronda==S.R)nov.push(['Última ronda. Basta con llegar al 70 % del objetivo',-1]);else if(S.ronda>S.R-3&&S.ronda!=S.R-2)nov.push(['Última oportunidad: basta con llegar al 80 % del objetivo',-1]);
 for(const j of S.J)if(j.ia&&S.ronda>1)j.oro=Math.max(0,j.oro+(EXTRA[j.niv]||0));for(const j of S.J){j.conf=false;j.ord=[];j.merc={A:0,M:0,E:0};j.inf=[]}for(const j of S.J)if(j.vivo&&(j.ia||j.falta>=3)){ia(S,j,!j.ia);if(j.ia)j.conf=true}
 return nov}
/** Capacidad para llevar mercancias entre dos paises. */
export function ruta(S,a,b){const R=S.m.R,x=mias(S,a),y=new Set(mias(S,b).map(g=>g.id));if(!x.length||!y.size)return 0;const v=new Set(x.map(g=>g.id)),q=[...v];for(const c of q){if(y.has(c))return 10;for(const n of R[c].v.concat(S.m.L.filter(l=>puenteAbierto(S,l)&&(l.a==c||l.b==c)).map(l=>l.a==c?l.b:l.a)))if(!v.has(n)&&(R[n].o==a||R[n].o==b||R[n].o<0||transito(S,a,R[n].o)||transito(S,b,R[n].o))){v.add(n);q.push(n)}}
 if(bloqueado(S,a)||bloqueado(S,b))return 0;const c=i=>mias(S,i).reduce((s,g)=>s+(g.port?3:0)+3*g.u.bar,0);return Math.min(c(a),c(b))>>(activa(S,'temporal')?1:0)}
export const FASES={
 comercio(S){const ev=[],R=S.m.R;S.rutas=[];
  for(const j of S.J)if(j.cambio){j.cambio=false;ev.push([`${j.n} cambia de objetivo`,j.i])}
  for(const t of S.trat)if(t.est=='si'&&t.rompe!=null)quiebra(S,t,t.rompe,ev);
  for(const t of S.trat)if(t.est=='pend'){const A=S.J[t.a],B=S.J[t.b],f=TRA[t.t].f,n=TRA[t.t].n.toLowerCase();if(t.acepta&&A.oro>=f&&B.oro>=f){A.oro-=f;B.oro-=f;t.est='si';t.quedan=3;A.inf.push(`${B.n} firma el ${n}.`);B.inf.push(`Firmas un ${n} con ${A.n}.`);if(t.pub)ev.push([`${A.n} y ${B.n} firman un ${n}`,t.a])}else{t.est='no';A.inf.push(`${B.n} no firma el ${n}.`)}}
  // lo que cada uno gasta en sus ordenes va primero
  const gasto={};for(const j of S.J){const g=gasto[j.i]={oro:0,M:0,E:0,A:0};let ag=j.agente;for(const o of j.ord){const c=coste(S,o,{agente:ag});if(o.t=='ope'&&o.q=='sabotaje')ag=false;for(const k in c)if(g[k]!=null)g[k]+=c[k]}}
  const entrega=(a,b,r,n,p)=>{const A=S.J[a],B=S.J[b],x=Math.max(0,Math.min(n,A.st[r]-(gasto[a][r]||0),ruta(S,a,b),B.oro/p|0));if(x){A.st[r]-=x;B.st[r]+=x;A.oro+=x*p;B.oro-=x*p}return x};
  for(const t of S.trat)if(t.est=='si'&&t.t=='com'){const x=entrega(t.a,t.b,t.r,t.n,t.p);S.J[t.a].inf.push(`Tratado comercial: entregas ${x} de ${RN[t.r]} a ${S.J[t.b].n}.`);S.J[t.b].inf.push(`Tratado comercial: recibes ${x} de ${RN[t.r]} de ${S.J[t.a].n}.`)}
  for(const p of S.priv){if(p.ia!=null)p.est=p.ia?'si':'no';if(p.est=='pend')p.est='no';if(p.est=='no')S.J[p.de].inf.push(`${S.J[p.a].n} rechaza venderte ${RN[p.r]}.`)}
  for(const j of S.J)for(const r of['A','M','E']){const q=S.priv.filter(p=>p.a==j.i&&p.r==r&&p.est=='si').sort((a,b)=>b.p-a.p);while(q.length){const n=q.filter(p=>p.p==q[0].p);q.splice(0,n.length);const hay=Math.max(0,j.st[r]-(gasto[j.i][r]||0)),pi=n.reduce((s,p)=>s+p.n,0);for(const p of n){const x=entrega(p.a,p.de,r,hay>=pi?p.n:hay*p.n/pi|0,p.p);p.hecho=x;S.J[p.de].inf.push(x?`${j.n} te vende ${x} de ${RN[r]} a ${p.p}.`:`${j.n} acepta, pero no puede entregarte ${RN[r]}.`);j.inf.push(x?`Vendes ${x} de ${RN[r]} a ${S.J[p.de].n} por ${x*p.p} de oro.`:`No has podido entregar ${RN[r]} a ${S.J[p.de].n}.`)}}}
  // mercado mundial
  const neu=R.filter(g=>g.o<0),ks=S.modo=='s'?['A','M']:['A','M','E'],of={A:0,M:0,E:0,F:0},de={A:0,M:0,E:0,F:0};for(const g of neu){if(of[g.t]!=null)of[g.t]+=g.t=='A'?produce(S,g):Math.ceil(produce(S,g)/2);for(const k of ks)if(k!=g.t)de[k]++;de.F++}
  const man={};for(const j of S.J){man[j.i]=0;if(!j.manu||!j.vivo)continue;const f=libre(S,j),a=S.modo=='s'?2:1,b=S.modo=='s'?0:1;if(S.pre.F>a*S.pre.M+b*S.pre.E)man[j.i]=Math.max(0,Math.min(f.I,f.M/a|0,b?f.E:99))}
  S.pas={};for(const k of[...ks,'F']){const co=k=='F'?[]:S.J.filter(j=>j.merc[k]>0),ve=S.J.map(j=>[j,k=='F'?man[j.i]:Math.max(0,-j.merc[k])]).filter(x=>x[1]),qc=co.reduce((s,j)=>s+j.merc[k],0),qv=ve.reduce((s,x)=>s+x[1],0),O=of[k]+qv,D=de[k]+qc,p=S.pre[k];
   for(const j of co){const x=Math.max(0,Math.min(qc>O?j.merc[k]*O/qc|0:j.merc[k],(j.oro-gasto[j.i].oro)/p|0));j.oro-=x*p;S.tes+=x*p;j.st[k]+=x;if(x<j.merc[k])j.inf.push(`Solo has podido comprar ${x} de ${RN[k]}.`);if(x){ev.push([`${j.n} compra ${x} de ${RN[k]}`,j.i]);trayecto(S,j.i,k,true)}}
   const tope=Math.min(1,qv?D/qv:1,qv?S.tes/(p*qv):1);for(const[j,q]of ve){const x=pts(q*tope);if(!x)continue;j.oro+=x*p;S.tes-=x*p;if(k=='F'){j.st.M-=x*(S.modo=='s'?2:1);if(S.modo!='s')j.st.E-=x;j.inf.push(`Vendes ${x} manufacturas por ${x*p} de oro.`)}else{j.st[k]-=x;ev.push([`${j.n} vende ${x} de ${RN[k]}`,j.i])}trayecto(S,j.i,k,false)}
   const a=S.pre[k],lo=k=='F'?4:1,hi=k=='F'?10:6;S.pre[k]=Math.max(lo,Math.min(hi,a+Math.sign(D-O)));S.pas[k]=S.pre[k]-a}
  if(activa(S,'crisis')){const a=S.pre.F;S.pre.F=Math.max(4,a-2);S.pas.F=-1}
  // peajes y Gran Ruta
  let pj=0;for(const l of S.m.L)if(l.puente){const oa=R[l.a].o,ob=R[l.b].o;if(oa==ob&&oa>=0)l.puente.o=oa;if(puenteAbierto(S,l)&&S.J[l.puente.o].vivo){S.J[l.puente.o].oro+=2;S.J[l.puente.o].inf.push('Tu puente da 2 lingotes de peaje.');pj++}}
  if(pj)ev.push([pj==1?'Un puente cobra peaje':pj+' puentes cobran peaje',-1]);
  if(S.modo!='s'){if(S.bloq){const f=S.J.map(j=>fuerzaMar(S,j.i)),b=S.bloq.o;if(!f[b]||f.some((x,i)=>i!=b&&x>=f[b])){S.bloq=null;ev.push(['Se levanta el bloqueo naval',-1])}}
   if(S.bloq||S.calma>=S.ronda)ev.push(['La Gran Ruta sigue cortada',-1]);else{const q=S.J.filter(j=>mias(S,j.i).some(g=>g.port&&g.gr));q.forEach(j=>{j.oro+=4;j.inf.push('La Gran Ruta te da 4 lingotes.')});if(q.length)ev.push(['La Gran Ruta da 4 lingotes a '+q.map(j=>j.n).join(', '),-1])}}
  return ev},
 obras(S){const ev=[],R=S.m.R;S.ob=[];for(const l of S.m.L)if(l.puente&&l.puente.obra){l.puente.obra--;S.ob.push(l.a);ev.push([l.puente.obra?'Un puente avanza: falta '+l.puente.obra+' ronda':`${S.J[l.puente.o].n} inaugura un puente`,l.puente.o])}
  const paga=(j,o)=>{const c=coste(S,o,j);if(j.oro<(c.oro||0)||j.st.M<(c.M||0)||j.st.E<(c.E||0))return false;j.oro-=c.oro||0;j.st.M-=c.M||0;j.st.E-=c.E||0;return true};
  for(const j of S.J){let nr=0;for(const o of j.ord){if(o.t=='mov')continue;const g=R[o.en];if(o.t=='ope'&&o.q!='sabotaje')continue;if(o.t=='lic'){const n=Math.min(o.n,g.u.inf);g.u.inf-=n;g.pop=Math.min(16,g.pop+n);continue}
    if(!paga(j,o)){j.inf.push('Una orden falla por falta de recursos.');continue}
    if(o.t=='rec'){g.nue=g.nue||cero();g.nue.inf+=o.n;g.pop-=o.n;nr+=o.n;S.ob.push(g.id)}
    if(o.t=='fab'){g.nue=g.nue||cero();g.nue[o.u]+=o.n;if(!SINGENTE.includes(o.u))g.pop-=o.n;if(ARM[o.u].niv>g.niv)j.innov=false;S.ob.push(g.id);if(o.u!='sub')ev.push([`${j.n} fabrica ${ARM[o.u].n.toLowerCase()}`,j.i])}
    if(o.t=='con'){const l=S.m.L[o.l];S.ob.push(g.id);if(o.q=='puerto'){g.port=g.sitio;ev.push([`${j.n} abre un puerto en ${g.n}`,j.i])}if(o.q=='industria'){g.niv=3;ev.push([`${j.n} mejora la industria de ${g.n}`,j.i])}
     if(o.q=='puente'){if(l.puente){j.oro+=coste(S,o,j).oro;j.st.M+=4;j.inf.push('Otro país se ha adelantado con el puente.')}else{l.puente={obra:2,o:j.i,cerrado:false,prot:0};ev.push([`${j.n} empieza un puente desde ${g.n}`,j.i])}}
     if(o.q=='reparar'&&l.puente){l.puente.abre=1;l.puente.prot=S.ronda+3;ev.push([`${j.n} repara un puente`,j.i])}}
    if(o.t=='ope'){const l=S.m.L[o.l];j.agente=false;if(l.puente){if(l.puente.obra)l.puente.obra++;else l.puente.cae=1;S.ob.push(l.a);ev.push(['Sabotaje en un puente. Nadie sabe quién ha sido',-1])}}}
   if(nr)ev.push([`${j.n} recluta ${gente(nr)} soldados`,j.i])}
  for(const l of S.m.L)if(l.puente){if(l.puente.abre)l.puente.cerrado=false;if(l.puente.cae)l.puente.cerrado=true;delete l.puente.abre;delete l.puente.cae}
  return ev},
 guerra(S){const R=S.m.R,mov=[],ev=[],fin=[],mis={};S.bat=[];S.imp=[];
  for(const j of S.J)for(const o of j.ord)if(o.t=='ope'&&o.q=='misil'&&R[o.en].u.mis>0){R[o.en].u.mis--;S.imp.push({de:o.en,a:o.a,o:j.i});mis[o.a]=(mis[o.a]||0)+1;R[o.a].para=S.ronda;ev.push([`${j.n} lanza un misil contra ${R[o.a].n}`,j.i]);if(R[o.a].o>=0)for(const t of S.trat)if(t.est=='si'&&enPaz(S,j.i,R[o.a].o)&&[t.a,t.b].includes(j.i)&&[t.a,t.b].includes(R[o.a].o))quiebra(S,t,j.i,ev)}
  // mar: primero los combates, despues los bloqueos
  for(const j of S.J)for(const o of j.ord)if(o.t=='ope'&&o.q=='naval'){const k=S.J[o.a],a=fz(suman(S,j.i),'a',MARES),b=fz(suman(S,k.i),'d',MARES);for(const t of S.trat)if(t.est=='si'&&[t.a,t.b].includes(j.i)&&[t.a,t.b].includes(k.i)&&['noag','ali'].includes(t.t))quiebra(S,t,j.i,ev);if(!b||!a){j.inf.push(`${k.n} no tenía flota que atacar.`);continue}const g=a>b,pa=hundir(S,j.i,'a',g?Math.min(.75,.5*b/a)*a:a/2),pb=hundir(S,k.i,'d',g?b/2:Math.min(.75,.5*a/b)*b);j.sm+=pa;k.sm+=pb;k.matados+=pa;j.matados+=pb;(g?j:k).bat++;S.calma=S.ronda;ev.push([`Batalla naval: ${(g?j:k).n} vence a ${(g?k:j).n}`,(g?j:k).i])}
  for(const j of S.J)for(const o of j.ord)if(o.t=='ope'&&o.q=='bloqueo'){const f=S.J.map(q=>fuerzaMar(S,q.i));if(f.some((x,i)=>i!=j.i&&x>=f[j.i])||!f[j.i]){j.inf.push('Tu flota no es la más fuerte: el bloqueo fracasa.');continue}for(const c of o.contra)for(const t of S.trat)if(t.est=='si'&&['noag','ali'].includes(t.t)&&[t.a,t.b].includes(j.i)&&[t.a,t.b].includes(c))quiebra(S,t,j.i,ev);if(S.modo!='s'&&S.calma<S.ronda&&!S.bloq)j.oro+=6;S.bloq={o:j.i,contra:o.contra.slice()};S.calma=Math.max(S.calma,S.ronda+2);ev.push([`${j.n} bloquea el mar`+(o.contra.length?' a '+o.contra.map(c=>S.J[c].n).join(', '):''),j.i])}
  for(const j of S.J)for(const o of j.ord)if(o.t=='mov'){const g=R[o.de],u=cero();for(const k of TODAS){u[k]=Math.max(0,Math.min(o.u[k]||0,g.u[k]));g.u[k]-=u[k]}if(suma(u))mov.push({de:o.de,a:o.a,u,o:j.i,s:fuerzaE(S,g),tras:R[o.a].o==j.i})}
  S.mov=mov.map(v=>({de:v.de,a:v.a,o:v.o,tras:v.tras,n:terr(v.u)||1}));
  for(const v of mov)if(v.tras)for(const k of TODAS)R[v.a].u[k]+=v.u[k];
  const F=v=>FA(v.u)*v.s,vuelve=(v,mitad)=>{if(mitad){const L=S.J[v.o];L.sm+=cae(v.u)}const c=R[v.de].o==v.o?R[v.de]:R[v.a].vec.map(x=>R[x]).find(x=>x.o==v.o);if(!c){S.J[v.o].sm+=TIERRA.filter(k=>k!='dro').reduce((s,k)=>s+v.u[k],0);return}for(const k of TODAS)c.u[k]+=v.u[k]};
  const cae=u=>bajas(u,'a',FA(u)/2);let at=mov.filter(v=>!v.tras);
  // dos ejercitos que se cruzan combaten en la frontera
  for(const v of at.slice()){const w=at.find(w=>w.o!=v.o&&w.de==v.a&&w.a==v.de&&R[v.a].o==w.o&&R[w.a].o==v.o);if(!w||!at.includes(v))continue;const a=F(v),b=F(w);let g=a==b?null:a>b?v:w,p=a>b?w:v;if(!g){vuelve(v,1);vuelve(w,1);at=at.filter(x=>x!=v&&x!=w)}else{const x=F(g),y=F(p),n=bajas(g.u,'a',FA(g.u)*Math.min(.75,.5*y/x));S.J[g.o].sm+=n;S.J[p.o].matados+=n;S.J[g.o].bat++;vuelve(p,1);at=at.filter(x=>x!=p)}ev.push([`${S.J[v.o].n} y ${S.J[w.o].n} chocan en la frontera`+(g?': vence '+S.J[g.o].n:''),g?g.o:-1])}
  const por={};for(const v of at)(por[v.a]=por[v.a]||[]).push(v);
  for(const a in por){const g=R[a],L=por[a],due=g.o;if(due>=0)for(const v of L)for(const t of S.trat)if(t.est=='si'&&['noag','ali'].includes(t.t)&&[t.a,t.b].includes(v.o)&&[t.a,t.b].includes(due))quiebra(S,t,v.o,ev);
   // cada jugador suma lo suyo; los aliados que atacan juntos, tambien
   let B=[];for(const v of L){const b=B.find(b=>b.o==v.o);b?b.v.push(v):B.push({o:v.o,v:[v]})}for(const b of B){b.f=b.v.reduce((s,v)=>s+F(v)+v.u.avi*ARM.avi.a,0);b.con=[b.o]}B.sort((x,y)=>y.f-x.f||mias(S,x.o).length-mias(S,y.o).length);
   for(let i=0;i<B.length;i++)for(let k=i+1;k<B.length;k++)if(B[i]&&B[k]&&vigente(S,B[i].o,B[k].o,['ali'])){B[i].f+=B[k].f;B[i].con.push(B[k].o);B[i].v.push(...B[k].v);B.splice(k--,1)}
   B.sort((x,y)=>y.f-x.f);const w=B[0],art=L.some(v=>v.u.art),D=Math.max(0,defensa(S,g,art)-4*(mis[a]||0)),emp=B[1]&&B[1].f==w.f,gana=!emp&&w.f>D,riv=D+B.slice(1).reduce((s,b)=>s+b.f,0),tot=B.reduce((s,b)=>s+b.f,0);
   S.bat.push({a:+a,o:w.o,antes:due,gana,f:Math.round(w.f),d:Math.round(D),q:L.map(v=>v.o)});ev.push([gana?`${S.J[w.o].n} toma ${g.n}`+(due>=0?' a '+S.J[due].n:''):emp?`Empate en ${g.n}: todos se retiran`:`${g.n} resiste a ${B.map(b=>S.J[b.o].n).join(' y ')}`,gana?w.o:due]);
   fin.push(()=>{g.lucha=S.ronda;if(gana)g.des=0;else if(due<0){const m=milicia(S,g);g.des=cansa(S,g,tot);if(milicia(S,g)<m)B.forEach(b=>S.J[b.o].inf.push(`La milicia de ${g.n} queda debilitada: baja de ${m} a ${milicia(S,g)}.`))}if(g.pop>3){g.pop--;const c=S.J[due>=0?due:w.o];c.cm++;c.causa.combates=(c.causa.combates||0)+1;if(due>=0)S.J[w.o].matados++}
    const av=v=>{let p=0;const r=.5*D/Math.max(1,w.f+D);for(let i=0;i<v.u.avi;i++)if(azar(S)<r)p++;v.u.avi-=p;S.J[v.o].sm+=p;const c=R[v.de].o==v.o?R[v.de]:mias(S,v.o)[0];if(c)c.u.avi+=v.u.avi;v.u.avi=0};L.forEach(av);
    for(const b of B.slice(1))b.v.forEach(v=>vuelve(v,1));
    if(gana){const p=Math.min(.75,.5*riv/w.f);let n=0;w.v.forEach(v=>n+=bajas(v.u,'a',FA(v.u)*p));w.v.forEach(()=>0);S.J[w.o].sm+=n;if(due>=0)S.J[due].matados+=n;
     if(due>=0){const q=S.J[due],m0=bajas(g.u,'d',FD(g.u)/2);q.sm+=m0;S.J[w.o].matados+=m0;q.bat+=0;const c=R.find(x=>x.o==due&&x!=g&&g.vec.includes(x.id));if(c)for(const k of TODAS)c.u[k]+=g.u[k];else q.sm+=terr(g.u)-g.u.dro;w.con.forEach(o=>S.J[o].bat++);q.inf.push(`Pierdes ${g.n} ante ${S.J[w.o].n}.`)}
     g.u=cero();const oc=w.v.filter(v=>v.o==w.o),pisa=oc.some(v=>v.u.inf||v.u.tan);for(const v of w.v)if(v.o==w.o&&pisa)for(const k of TIERRA)g.u[k]+=v.u[k];else vuelve(v,0);
     if(pisa){g.o=w.o;g.occ=S.ronda;g.nue=null;g.rebel=false;g.sin=0;S.J[w.o].inf.push(`Conquistas ${g.n}.`)}else{if(due<0)g.u=cero();S.J[w.o].inf.push(`Vences en ${g.n}, pero solo la infantería y los tanques pueden ocuparla.`)}
     B.slice(1).forEach(b=>S.J[b.o].inf.push(`${S.J[w.o].n} llega con más fuerza a ${g.n} y tu ejército se retira.`))}
    else{if(!emp)w.v.forEach(v=>vuelve(v,1));else w.v.forEach(v=>vuelve(v,1));if(due>=0){const q=S.J[due],n=bajas(g.u,'d',FD(g.u)*Math.min(.75,.5*tot/Math.max(1,D)));q.sm+=n;S.J[w.o].matados+=n;q.bat++;q.inf.push(`${g.n} resiste el ataque de ${B.map(b=>S.J[b.o].n).join(' y ')}.`)}B.forEach(b=>S.J[b.o].inf.push(`Tu ataque a ${g.n} fracasa: ${Math.round(b.f)} contra ${Math.round(D)}.`))}})}
  if(!ev.length)ev.push(['Ningún ejército cruza una frontera',-1]);return{ev,aplicar(){fin.forEach(f=>f());fin.length=0}}},
 balance(S){const ev=[],R=S.m.R;for(const g of R)if(g.nue){for(const k of TODAS)g.u[k]+=g.nue[k];g.nue=null}
  for(const g of R)if(g.o<0){S.tes+=g.pop/5|0;if(g.des&&g.lucha!=S.ronda)g.des=Math.max(0,g.des-2)}
  for(const j of S.J){const g=mias(S,j.i);if(!g.length){if(j.vivo){const n=j.rescate&&R.filter(x=>x.o<0);j.rescate=false;if(n&&n.length){const x=uno(S,n);x.o=j.i;x.u=cero();x.u.inf=2;x.occ=S.ronda;ev.push([`${j.n} se refugia en ${x.n}`,j.i]);j.inf.push(`Has perdido todo, pero tu gobierno se refugia en ${x.n}.`)}else{j.vivo=false;ev.push([`${j.n} desaparece del mapa`,j.i])}}continue}
   abastecer(S,j);const c=cuenta(S,j.i);j.oro+=c.imp;j.imp=j.oro>=c.man?1:.5;j.oro=Math.max(0,j.oro-c.man);if(j.imp<1)j.inf.push('No puedes pagar al ejército: luchará a la mitad de fuerza.');
   j.st.A+=c.A;j.st.M+=c.M;j.st.E+=c.E;const f=Math.max(0,c.come-j.st.A);j.ham=Math.round(100*f/Math.max(1,c.come));j.st.A=Math.max(0,j.st.A-c.come);
   for(const k of['A','M','E']){if(j.st[k]>12)j.inf.push(`Se pierden ${j.st[k]-12} de ${RN[k]}: el almacén está lleno.`);j.st[k]=Math.min(12,j.st[k])}
   if(f){let n=0;for(let i=0;i<f;i++){const x=g.slice().sort((a,b)=>b.pop-a.pop)[0];if(x.pop>1){x.pop--;n++}}j.cm+=n;j.causa.hambre=(j.causa.hambre||0)+n;ev.push([`Hambruna del ${j.ham} % en ${j.n}`,j.i]);j.inf.push(`Faltan ${f} alimentos: mueren ${gente(n)} civiles.`)}
   if(S.ronda%CRECE==0&&!f){let n=0;for(const x of g)if(x.lucha!=S.ronda&&x.pop<16){x.pop++;n++}if(n)j.inf.push(`Tu población crece en ${gente(n)} habitantes.`)}
   for(const x of g)if(x.rebel&&terr(x.u)>=2)x.rebel=false}
  // carta mundial
  if(activa(S,'epidemia'))for(const g of R.slice().sort((a,b)=>b.pop-a.pop).slice(0,3)){const n=Math.min(2,g.pop-3);if(n>0){g.pop-=n;if(g.o>=0){S.J[g.o].cm+=n;S.J[g.o].causa.epidemias=(S.J[g.o].causa.epidemias||0)+n}}ev.push([`Epidemia en ${g.n}`,g.o])}
  if(activa(S,'bonanza')){for(const g of R)if(g.o<0||!S.J[g.o].ham)g.pop=Math.min(16,g.pop+1);ev.push(['Los años de bonanza aumentan la población',-1])}
  if(activa(S,'migracion'))for(const g of R)if(g.lucha==S.ronda&&g.pop>4){const v=g.v.map(i=>R[i]).filter(x=>x.lucha!=S.ronda&&x.pop<16);if(v.length){g.pop--;uno(S,v).pop++;ev.push([`La población huye de ${g.n}`,g.o])}}
  if(activa(S,'revolucion'))for(const g of R)if(g.o>=0&&g.occ>S.ronda-3&&g.occ>0&&terr(g.u)<2&&g.apoyo<S.ronda){g.rebel=true;ev.push([`${g.n} se rebela contra ${S.J[g.o].n}`,g.o]);S.J[g.o].inf.push(`${g.n} se rebela y no producirá hasta que tenga 2 unidades.`)}
  if(activa(S,'independencia'))for(const g of R)if(g.rebel){ev.push([`${g.n} se independiza de ${S.J[g.o].n}`,g.o]);g.o=-1;g.u=cero();g.rebel=false}
  if(activa(S,'mina'))for(const j of S.J){const c=mias(S,j.i).filter(g=>g.mon).sort((a,b)=>a.pop-b.pop)[0];if(c){c.ext={...c.ext,M:((c.ext||{}).M||0)+2};ev.push([`Nueva mina en ${c.n}`,j.i])}else if(S.modo=='s')j.oro+=6}
  if(activa(S,'motin'))for(const g of R)if(g.o>=0&&terr(g.u)&&(g.sin||S.J[g.o].imp<1)){S.J[g.o].sm+=quitar(g.u);ev.push([`Motín en ${g.n}`,g.o])}
  for(const j of S.J)j.golpe=activa(S,'golpe')&&j.ham>0;
  for(const t of S.trat)if(t.est=='si'&&--t.quedan<=0){t.est='fin';for(const i of[t.a,t.b]){S.J[i].oro+=TRA[t.t].f;S.J[i].inf.push(`Termina tu ${TRA[t.t].n.toLowerCase()} con ${S.J[t.a==i?t.b:t.a].n}. Recuperas la fianza.`)}}
  for(const j of S.J)for(const o of(j.obj||[]).concat(j.alt||[]))if(o.f=='mercado')o.k=cuotaDe(S,j.i,o.r)>=o.q?o.k+1:0;
  for(const j of S.J){j.av=avance(S,j);if(j.av>=.75&&!j.rev){j.rev=true;ev.push([`${j.n} supera el 75 %: busca ${j.obj.map(o=>FAMS[o.f].toLowerCase()).join(' y ')}`,j.i])}}
  const u=umbral(S),q=S.J.filter(j=>j.vivo&&j.av>=u);if(q.length){const heg=j=>2*mias(S,j.i).length+cuenta(S,j.i).pop/10+j.oro/20;q.sort((a,b)=>b.av-a.av||heg(b)-heg(a));S.gana=q.filter(j=>j.av==q[0].av&&heg(j)==heg(q[0])).map(j=>j.i)}
  if(!ev.length)ev.push(['Todos los países han podido comer',-1]);
  S.hist.push(S.J.map(j=>Math.round(j.av*100)));S.fase=S.gana||S.ronda>=S.R||S.J.filter(j=>j.vivo).length<1?'fin':'nov';if(S.fase=='nov')S.ronda++;return ev}};
const quitar=u=>{for(const k of['inf','art','tan','dro'])if(u[k]){u[k]--;return k=='dro'?0:1}return 0};
function suman(S,i){const u=cero();for(const g of mias(S,i))for(const k of MARES)u[k]+=g.u[k];return u}
function hundir(S,i,t,p){p=pts(p);let n=0;for(const k of MARES)for(const g of mias(S,i))while(g.u[k]>0&&p>=ARM[k][t]){g.u[k]--;p-=ARM[k][t];n++}return n}
function trayecto(S,i,k,compra){const g=mias(S,i),a=g.find(x=>x.port)||g[0],n=S.m.R.filter(x=>x.o<0),b=n.find(x=>x.t==k)||n[0];if(a&&b)S.rutas.push({de:compra?b.id:a.id,a:compra?a.id:b.id,o:i,k})}
/** Un ejercito esta abastecido a 4 regiones o menos, por terreno propio o autorizado, de una region agricola o un puerto. */
function abastecer(S,j){const R=S.m.R,q=[],d={};for(const g of mias(S,j.i))if(g.t=='A'||g.port){d[g.id]=0;q.push(g.id)}for(const c of q)if(d[c]<4)for(const v of R[c].v.concat(R[c].mar.filter(l=>cruza(S,l,j.i)).map(l=>l.a==c?l.b:l.a)))if(d[v]==null&&(R[v].o==j.i||R[v].o>=0&&transito(S,j.i,R[v].o))){d[v]=d[c]+1;q.push(v)}
 for(const g of mias(S,j.i))if(d[g.id]!=null||!terr(g.u))g.sin=0;else{g.sin++;if(g.sin>1){j.sm+=quitar(g.u);j.inf.push(`Tu ejército en ${g.n} no recibe suministros y pierde 1 unidad.`)}else j.inf.push(`Tu ejército en ${g.n} se queda sin suministros: luchará a la mitad.`)}}

// ---------- lo que puede ver cada movil
const talla=n=>n>=8?3:n>=4?2:n>0?1:0;
export function vista(S,i){const j=S.J[i],R=S.m.R,mio=mias(S,i),ve=new Set;for(const g of mio)if(g.u.dro){const d=distancias(S,[g.id],2);for(const k in d)ve.add(+k)}
 const J=S.J.map(q=>q.i==i?q:{i:q.i,n:q.n,nombre:q.nombre,ia:q.ia,av:q.av,sm:q.sm,cm:q.cm,ham:q.ham,conf:q.conf,vivo:q.vivo,oro:0,imp:1,st:{},ord:[],merc:{},obj:q.rev?q.obj.map(o=>({f:o.f})):null,rev:q.rev});
 return{v:1,modo:S.modo,nj:S.nj,ronda:S.ronda,R:S.R,k:S.k,fase:S.fase,pre:S.pre,pas:S.pas,bloq:S.bloq,calma:S.calma,mund:S.mund,gana:S.gana,J,
  priv:S.priv.filter(p=>p.de==i||p.a==i).map(p=>p.de==i?{...p,est:p.est=='si'||p.est=='no'?'pend':p.est,ia:null}:p),
  trat:S.trat.filter(t=>t.a==i||t.b==i||t.pub&&t.est=='si').map(t=>t.a==i&&t.est=='pend'?{...t,acepta:null}:t.rompe!=null&&t.rompe!=i?{...t,rompe:null}:t),
  G:R.map(g=>{const x=[g.o,g.pop,g.niv,g.port?1:0,g.rebel?1:0];if(g.o==i)x.push({u:g.u,nue:g.nue,sin:g.sin,ext:g.ext,apoyo:g.apoyo});else x.push(ve.has(g.id)&&g.o>=0?{u:{...g.u,sub:0},ve:1}:{tam:talla(terr(g.u)),bar:g.u.bar?1:0,...(g.o<0&&g.des?{des:g.des}:{})});return x}),
  P:S.m.L.map(l=>l.puente),T:S.ronda==1&&S.fase=='objetivo'?R.map(g=>g.t).join(''):R.map(g=>g.t).join('')}}
/** El movil reconstruye un estado con lo que le han contado. */
export function deVista(V,m){V.m=m;V.G.forEach((x,i)=>{const g=m.R[i],d=x[5];g.o=x[0];g.pop=x[1];g.niv=x[2];g.port=x[3]?g.port||g.sitio:g.port&&!x[3]?null:g.port;g.rebel=!!x[4];g.t=V.T[i];g.para=0;g.lucha=0;g.u=Object.assign(cero(),d.u||{bar:d.bar||0});g.tam=d.tam;g.ve=d.ve;g.nue=d.nue||null;g.sin=d.sin||0;g.ext=d.ext||null;g.apoyo=d.apoyo||0;g.des=d.des||0});V.P.forEach((p,i)=>m.L[i].puente=p);return V}
/** Guardar y recuperar. */
const DIN=['o','pop','u','niv','nue','occ','sin','ext','apoyo','para','lucha','t','port','rebel','des'];
export function guardar(S){const{m,rutas,ob,bat,imp,mov,...x}=S;return{S:x,G:m.R.map(g=>{const o={};for(const k of DIN)o[k]=g[k];return o}),P:m.L.map(l=>l.puente)}}
export function recuperar(d,m){d.G.forEach((g,i)=>Object.assign(m.R[i],g));d.P.forEach((p,i)=>m.L[i].puente=p);const S={...d.S,m};for(const j of S.J)if(j.alt&&j.obj)j.alt=j.alt;return S}

// ---------- paises automaticos
function iaVende(S,j,p){const c=cuenta(S,j.i),sobra=j.st[p.r]+(p.r=='A'?c.A-c.come:0);return sobra>=p.n+(p.r=='A'?1:3)&&p.p>=S.pre[p.r]&&S.J[p.de].av<.75}
function valor(S,j,g){let v=1;for(const o of j.obj||[]){if(o.f=='conquista')v+=g.id==o.reg?3:.8;if(o.f=='mercado'&&g.t==o.r)v+=3;if(o.f=='rutas'&&o.L.includes(g.id))v+=4;if(o.f=='industria'&&g.t=='I')v+=3;if(o.f=='militar'&&g.o>=0)v+=2.5;if(o.f=='riqueza')v+=.3}if(g.o>=0){if(S.J[g.o].av>=.7)v*=2.2;if(enPaz(S,j.i,g.o))v=0}return v}
export function ia(S,j,quieto){const R=S.m.R,g=mias(S,j.i),i=j.i,F_=j.niv=='f',D_=j.niv=='d',tope=Math.max(1,ordenes(S,j)-(F_?1:0)),mete=o=>{if(j.ord.length>=tope||porque(S,j,o))return false;const f=libre(S,j,[...j.ord,o]);if(f.oro<0||f.M<0||f.E<0||f.I<0||f.gente<0&&(o.t=='rec'||o.t=='fab'))return false;j.ord.push(o);return true};
 j.ord=[];j.merc={A:0,M:0,E:0};if(!g.length)return;const c=cuenta(S,i),fam=(j.obj||[]).map(o=>o.f),ahorra=fam.includes('riqueza');
 const f0=c.come+1-c.A-j.st.A;if(f0>0)j.merc.A=Math.min(f0,j.oro/S.pre.A|0);else if(f0<-4)j.merc.A=-Math.min(-f0-3,j.st.A);
 if(!quieto){for(let k=j.cartas.length-1;k>=0;k--){const c=j.cartas[k];if(PRIVADAS[c].reg)jugarCarta(S,i,k,uno(S,g).id);else jugarCarta(S,i,k)}if(puedeCambiar(S,j)&&avance(S,j,[j.alt])>j.av+.1)cambiar(S,i);
  if(fam.includes('industria')){const x=g.filter(x=>x.t=='I'&&x.niv<3)[0];if(x)mete({t:'con',q:'industria',en:x.id})}
  // ataques
  const al=new Map(g.map(x=>[x.id,terr(x.u)?alcance(S,x.id,i):new Map]));const ob=R.filter(x=>x.o!=i&&!(F_&&(S.ronda<TREGUA.todos||x.o>=0&&!S.J[x.o].ia&&S.ronda<TREGUA.persona))).map(x=>[x,valor(S,j,x)]).filter(x=>x[1]>0).map(([x,v])=>[x,v/(defensa(S,x)+3)*(F_?.2+1.4*azar(S):.8+.4*azar(S))]).sort((a,b)=>b[1]-a[1]);let n=0;
  for(const [t] of ob){if(n>(F_?0:(S.modo=='x'?1:0)+(D_?1:0))||j.ord.length>=tope-1)break;const D=(defensa(S,t)+(t.o>=0?2:0))*(F_?1.5:1.1),pl=[];let F=0;for(const x of g.filter(x=>al.get(x.id).has(t.id)).sort((a,b)=>FA(b.u)-FA(a.u))){const q=quedan(S,j,x.id),v=movible(S,{de:x.id,a:t.id},i),u={};let cap=v.mar?cupoMar(S,x):99;const deja=x.vec.some(k=>R[k].o>=0&&R[k].o!=i)?1:0;for(const k of['tan','art','dro','inf']){let m=Math.min(q[k],v.u[k],cap/ARM[k].carga|0);if(k=='inf')m=Math.max(0,m-deja);u[k]=m;cap-=m*ARM[k].carga}if(!u.inf&&!u.tan)continue;if(v.u.avi)u.avi=Math.min(q.avi,v.u.avi);pl.push({t:'mov',de:x.id,a:t.id,u});F+=ataque(S,{de:x.id,u});if(F>D)break}
   if(F>D&&pl.length<=tope-j.ord.length){pl.forEach(mete);n++}}
  // armas y soldados
  const guarda=ahorra?Math.max(0,j.oro-12):0,I=g.filter(x=>x.t=='I'),hu=()=>libre(S,j).gente,oro=()=>libre(S,j).oro-guarda;
  const pue=S.modo!='s'&&oro()>24&&!S.m.L.some(l=>l.puente&&l.puente.o==i)&&S.m.L.findIndex(l=>l.est&&!l.puente&&(R[l.a].o==i||R[l.b].o==i)&&[R[l.a].o,R[l.b].o].every(o=>o==i||o<0));if(pue!==false&&pue>=0){const l=S.m.L[pue];mete({t:'con',q:'puente',en:R[l.a].o==i?l.a:l.b,l:pue})}
  for(const x of I){if(hu()<1||oro()<5)break;const naval=x.port&&g.reduce((s,y)=>s+y.u.bar,0)<1&&azar(S)<.4,u=naval?'bar':'tan',m=Math.min(hu(),oro()/5|0,libre(S,j).I/2|0,naval?1:3);for(let n=m;n>0;n--)if(mete({t:'fab',en:x.id,u,n}))break}
  const fr=g.slice().sort((a,b)=>peligro(S,b)-peligro(S,a))[0];for(let n=Math.min(4,hu(),oro()/3|0);n>0;n--)if(mete({t:'rec',en:fr.id,n}))break;
  // juntar tropas hacia el mejor objetivo
  if(ob[0]){const d=distancias(S,[ob[0][0].id]);for(const x of g.slice().sort((a,b)=>FA(b.u)-FA(a.u))){const q=quedan(S,j,x.id);if(FA(q)<2||d[x.id]<=1)continue;const b=[...al.get(x.id).keys()].filter(k=>R[k].o==i&&!al.get(x.id).get(k).mar).sort((a,b)=>d[a]-d[b])[0];if(b!=null&&d[b]<d[x.id]){mete({t:'mov',de:x.id,a:b,u:{inf:q.inf,art:q.art,tan:q.tan,dro:q.dro}});break}}}
  // diplomacia
  if(azar(S)<.35){const v=S.J.filter(q=>q.i!=i&&q.vivo&&q.av<.7&&!enPaz(S,i,q.i)&&g.some(x=>x.vec.some(k=>R[k].o==q.i)));if(v.length&&libre(S,j).oro>14&&j.av<.7)proponer(S,i,{t:'noag',b:uno(S,v).i})}
  const h=S.J.filter(q=>q.i!=i&&!q.ia&&q.vivo);if(h.length&&azar(S)<.3){const k=j.merc.A>0?'A':j.st.M<2?'M':null;if(k&&libre(S,j).oro>S.pre[k]*3+4){pedir(S,i,{a:uno(S,h).i,r:k,n:2,p:Math.max(1,S.pre[k]+(azar(S)<.5?1:0))})}}}
 const f=libre(S,j);for(const k of S.modo=='s'?['M']:['M','E']){if(f[k]>8)j.merc[k]=-Math.min(3,f[k]-6);else if(!quieto&&j.st[k]<2&&f.oro-reservado(S,i)>S.pre[k]*2+8)j.merc[k]=2}
 const v=validar(S,j,j.ord,j.merc);j.ord=v.ord;j.merc=v.merc}
const peligro=(S,g)=>Math.max(0,...g.vec.map(v=>S.m.R[v]).filter(x=>x.o!=g.o&&x.o>=0).map(x=>FA(x.u)+1))+(g.vec.some(v=>S.m.R[v].o!=g.o)?.5:0)-FD(g.u)*.3;
