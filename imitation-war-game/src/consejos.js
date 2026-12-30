// Que conviene hacer: solo usa lo que ese jugador ya sabe. Cada consejo es {k: mal | ojo | bien, t: titulo, s: detalle, bt: boton, ac: accion}
import*as E from'./motor.js';import{pl,may}from'./util.js';
const nom=r=>({A:'alimentos',M:'materias primas',E:'energía'})[r];
/** Las cuentas de la proxima ronda, ya con ordenes y compras. */
export function cuentas(S,j){const c=E.cuenta(S,j.i),f=E.libre(S,j),res=E.reservado(S,j.i),nr=j.ord.reduce((s,o)=>s+(o.t=='rec'||o.t=='fab'?o.n:o.t=='lic'?-o.n:0),0),come=Math.ceil(c.pop/10)+Math.ceil((c.un+nr)/4),paga=Math.ceil((c.un+nr)/3),que={};
 for(const k of S.modo=='s'?['A','M']:['A','M','E']){const sale=k=='A'?come:Math.max(0,j.st[k]-f[k]+j.merc[k]-Math.max(0,j.merc[k])),compra=Math.max(0,j.merc[k]);que[k]={hay:j.st[k],entra:c[k]+compra,sale:k=='A'?come+Math.max(0,-j.merc.A):sale,queda:k=='A'?j.st.A+j.merc.A+c.A-come:f[k]+c[k]+compra}}
 return{c,f,res,come,paga,que,oro:f.oro-res,fin:f.oro-res+c.imp-paga,gasta:Math.max(0,Math.min(f.oro-res,f.oro-res+c.imp-paga))}}
export function economia(S,j){const q=cuentas(S,j),L=[],{f,que}=q,industria=E.mias(S,j.i).filter(g=>g.t=='I').sort((a,b)=>b.niv-a.niv)[0],A=que.A.queda;
 if(A<0){const n=-A,p=S.pre.A,x=Math.min(n,Math.floor(q.oro/p));L.push({k:'mal',t:`Te faltan ${n} de alimentos`,s:`Si no los consigues, morirán ${E.gente(n)} civiles.${x<n?' No te llega el oro para comprarlos todos.':''}`,...(x>0?{bt:`Comprar ${x} por ${x*p} de oro`,ac:{q:'merc',r:'A',n:x}}:{bt:'Pedirlos a otro país',ac:{q:'dip',r:'A',n}})})}
 if(q.fin<0){const v=['M','E','A'].filter(k=>que[k]).map(k=>[k,Math.min(k=='A'?Math.max(0,A):f[k],Math.ceil(-q.fin/S.pre[k]))]).filter(x=>x[1]>0).sort((a,b)=>b[1]*S.pre[b[0]]-a[1]*S.pre[a[0]])[0];L.push({k:'mal',t:`Te faltan ${-q.fin} de oro para pagar al ejército`,s:'Si no cobra, luchará a la mitad de fuerza.',...(v?{bt:`Vender ${v[1]} de ${nom(v[0])} por ${v[1]*S.pre[v[0]]} de oro`,ac:{q:'merc',r:v[0],n:-v[1]}}:{})})}
 for(const k in que){const n=Math.min(que[k].queda-12,k=='A'?j.st.A+j.merc.A:f[k]);if(n>0)L.push({k:'ojo',t:`Se van a perder ${n} de ${nom(k)}`,s:'En el almacén solo caben 12. Véndelas y gana oro.'.replace('Véndelas',k=='M'?'Véndelas':k=='E'?'Véndela':'Véndelos'),bt:`Vender ${n} por ${n*S.pre[k]} de oro`,ac:{q:'merc',r:k,n:-n}})}
 if(industria&&f.I>1&&j.ord.length<E.ordenes(S,j)){const u=['tan','art','dro'].filter(k=>E.ARMAS[S.modo].includes(k)).find(k=>{const c=E.costeU(k,1,S.modo);return(E.ARM[k].niv<=industria.niv||j.innov)&&q.gasta>=c.oro&&f.M>=c.M&&f.E>=c.E&&f.I>=c.I&&(E.SINGENTE.includes(k)||f.gente>0)});if(u)L.push({k:'bien',t:'Tus fábricas están paradas',s:`Con ${f.I} de industria libre puedes fabricar ${E.ARM[u].n.toLowerCase()} en ${industria.n}.`,bt:'Fabricar',ac:{q:'fab',reg:industria.id,u}})}
 if(f.gente>0&&q.gasta>=3&&j.ord.length<E.ordenes(S,j)){const n=Math.min(f.gente,Math.floor(q.gasta/3)),g=E.mias(S,j.i).slice().sort((a,b)=>b.pop-a.pop)[0];if(g.pop-n>=4)L.push({k:'bien',t:`Puedes reclutar hasta ${n} de infantería`,s:'Cada una cuesta 3 de oro. Sirve para defender y para ocupar regiones.',bt:'Reclutar',ac:{q:'rec',reg:g.id}})}
 return L}
/** Los mejores ataques a regiones neutrales, y lo que falta para el mas cercano. */
export function conquistas(S,j,metas=[]){const V=[];for(const g of E.mias(S,j.i)){const q=E.quedan(S,j,g.id);if(!E.FA(q)&&!q.avi)continue;for(const a of E.destinos(S,j,g.id)){const t=S.m.R[a];if(t.o>=0||j.ord.some(o=>o.t=='mov'&&o.a==a))continue;const m=E.movible(S,{de:g.id,a},j.i),u=E.cero();for(const k of E.TODAS)u[k]=k=='mis'?0:Math.min(m.u[k],q[k]);if(m.mar)while(E.carga(u)>E.cupoMar(S,g)){const k=['inf','dro','art','tan'].find(k=>u[k]);u[k]--}if(!E.suma(u))continue;const p=E.parte(S,j,{t:'mov',de:g.id,a,u});V.push({de:g.id,a,u,p,meta:metas.includes(a)})}}
 return V.sort((x,y)=>(y.p.ver=='gana'&&y.p.ocupa)-(x.p.ver=='gana'&&x.p.ocupa)||y.meta-x.meta||x.p.falta-y.p.falta||x.p.d1-y.p.d1)}
/** El mejor ataque desde dos regiones a la vez, si ninguno basta por separado. */
function conjunto(S,j,C){for(const x of C)for(const y of C)if(y.a==x.a&&y.de>x.de){const p=E.parte(S,{...j,ord:j.ord.concat({t:'mov',de:y.de,a:y.a,u:y.u})},{t:'mov',de:x.de,a:x.a,u:x.u});if(p.ver=='gana'&&p.ocupa)return{a:x.a,de:x.de,de2:y.de,p,meta:x.meta}}return null}
/** Consejos para el mapa, el mas urgente primero. */
export function consejos(S,j,metas=[]){const L=[],R=S.m.R,eco=economia(S,j),quedan=E.ordenes(S,j)-j.ord.length,np=S.priv.filter(p=>p.a==j.i&&p.est=='pend').length+S.trat.filter(t=>t.b==j.i&&t.est=='pend'&&t.acepta==null).length;
 if(np)L.push({k:'ojo',t:`Tienes ${pl(np,'propuesta','propuestas')} sin responder`,s:'No responder equivale a rechazar.',bt:'Ver',ac:{q:'dip'}});
 L.push(...eco.filter(x=>x.k=='mal'));
 if(quedan<=0)L.push({k:'bien',t:'Ya has usado todas tus órdenes',s:'Repásalas y confirma la ronda.',bt:'Ver mis órdenes',ac:{q:'ord'}});
 else{const C=conquistas(S,j,metas),b=C[0];if(b&&b.p.ver=='gana'&&b.p.ocupa)L.push({k:'bien',t:`Puedes conquistar ${R[b.a].n}`,s:`${b.meta?'Es parte de tu objetivo secreto. ':''}Tu fuerza desde ${R[b.de].n} es ${b.p.a} y su defensa es ${b.p.d1}.`,bt:'Ver el parte de guerra',ac:{q:'atacar',de:b.de,a:b.a}});
  else if(quedan>1&&conjunto(S,j,C)){const c=conjunto(S,j,C);L.push({k:'bien',t:`Puedes conquistar ${R[c.a].n} con dos ejércitos`,s:`${c.meta?'Es parte de tu objetivo secreto. ':''}Desde ${R[c.de].n} y ${R[c.de2].n} sumas ${c.p.a} de fuerza y su defensa es ${c.p.d1}.`,bt:'Ver el parte de guerra',ac:{q:'atacar',de:c.de,de2:c.de2,a:c.a}})}
  else if(b&&b.p.falta&&!j.ord.some(o=>o.t=='mov'))L.push({k:'ojo',t:`Te falta ${b.p.falta} de fuerza para tomar ${R[b.a].n}`,s:'Fabrica tanques (4 de fuerza) o recluta infantería (1 de fuerza) y ataca en la próxima ronda.',bt:'Ver región',ac:{q:'reg',reg:b.a}});
  L.push(...eco.filter(x=>x.k=='bien'))}
 L.push(...eco.filter(x=>x.k=='ojo'));
 if(quedan>0&&j.ord.length)L.push({k:'bien',t:`Te ${quedan==1?'queda 1 orden':'quedan '+quedan+' órdenes'}`,s:'Puedes seguir o confirmar la ronda ya.',bt:'Ver mis órdenes',ac:{q:'ord'}});
 return L}
