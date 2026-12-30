// Generador del mundo: relieve, regiones de tamano parecido, paises, rios y estrechos.
export const MW=1600,MH=900,PASO=4,GW=MW/PASO,GH=MH/PASO;
const NOMREG='Alcor,Brisca,Corvel,Dunmar,Estrela,Faldona,Gorma,Hesper,Ilvara,Jarnia,Kolvik,Lumbra,Marejo,Nortal,Orvina,Pardela,Quintar,Roscal,Selva Alta,Torvald,Umbría,Vesta,Wendal,Xaria,Yermo,Zarza,Ardil,Bruma,Calder,Drava,Eskel,Frontal,Grisal,Hondar,Istmo,Jocar,Karst,Lindes,Molvar,Nevada,Olmera,Puntal,Quebrada,Ribera,Salinas,Tundra,Uldra,Vado,Zenda'.split(',');
const NOMPAIS='Valdoria,Karesia,Norvania,Tirelia,Ostrania,Belmar'.split(','),NOMNEU='Meridia,Isla Brava,Sundal,Pradera,Kestria,Alto Vero,Maresme,Rocalia,Finis,Lagunar,Cantal,Dorsal'.split(',');
export function azar(s){return()=>(s=(s*48271)%2147483647)/2147483647}
function ruido(r,n0){const oct=[];for(let o=0;o<5;o++){const n=n0<<o,m=Math.ceil(n*.6)+1,g=new Float32Array((n+2)*(m+2));for(let i=0;i<g.length;i++)g[i]=r();oct.push([n,g,n+2])}
 return(x,y)=>{let v=0,a=1,s=0;for(const[n,g,w]of oct){const u=x*n,q=y*n*.5625,i=u|0,j=q|0;let f=u-i,h=q-j;f=f*f*(3-2*f);h=h*h*(3-2*h);const k=i+j*w;v+=a*((g[k]*(1-f)+g[k+1]*f)*(1-h)+(g[k+w]*(1-f)+g[k+w+1]*f)*h);s+=a;a*=.5}return v/s}}
export function crearMundo(semilla,nj,modo){let mejor=null;
 for(let k=0;k<60;k++){const m=intento((semilla*131+k*7919)%2147483646+1,nj,modo);if(!m)continue;const n=m.R.filter(g=>g.port&&g.o<0).length;if(n>1&&(!mejor||m.ais<mejor.ais))mejor=m;if(!m.ais&&m.nc>=3&&m.gran.length>20&&n>=4&&(modo=='s'||m.L.filter(l=>l.est).length>=2))return m;if(mejor&&!mejor.ais&&k>14||mejor&&k>24)return mejor}
 if(mejor)return mejor;throw Error('No se pudo crear el mundo')}
/** Cuantos paises no tienen ninguna region neutral al lado por tierra. */
export const aislados=(R,nj)=>{let n=0;for(let i=0;i<nj;i++)if(!R.some(g=>g.o==i&&[...g.v].some(v=>R[v].o<0)))n++;return n};
function intento(sem,nj,modo){
 const r=azar(sem);for(let i=0;i<9;i++)r();
 const NR=Math.max(12,nj*{s:5,m:6,x:8}[modo]),INI={s:3,m:4,x:5}[modo];
 const f1=ruido(r,4),fx=ruido(r,7),fy=ruido(r,7),fm=ruido(r,5),fd=ruido(r,13),N=GW*GH,alt=new Float32Array(N);
 const nb=3+(NR>28)+(r()<.5),bl=[];for(let i=0;i<nb;i++){let b,c=0;do b=[.14+.72*r(),.2+.6*r()];while(c++<40&&bl.some(q=>Math.hypot(q[0]-b[0],(q[1]-b[1])*.56)<.24));bl.push([...b,.13+.07*r()])}
 for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const x=i/GW,y=j/GH;let b=0;for(const q of bl)b=Math.max(b,Math.exp(-(((x-q[0])**2+((y-q[1])*.5625)**2)/(q[2]**2))));
  const z=(fd(x,y)-.5),e=Math.min(Math.min(x,1-x)*1.78,Math.min(y,1-y))+z*.16,m=Math.max(0,Math.min(1,e*7));alt[j*GW+i]=(f1(x,y)*.95+b*.6+z*.42)*m*m*(3-2*m)}
 const ord=[...alt].sort((a,b)=>a-b),mar=ord[N*.62|0];
 // componentes de tierra
 const comp=new Int16Array(N).fill(-1),cs=[];
 for(let s=0;s<N;s++)if(alt[s]>mar&&comp[s]<0){const q=[s];comp[s]=cs.length;for(let h=0;h<q.length;h++){const c=q[h],x=c%GW;for(const v of[x>0?c-1:-1,x<GW-1?c+1:-1,c-GW,c+GW])if(v>=0&&v<N&&alt[v]>mar&&comp[v]<0){comp[v]=cs.length;q.push(v)}}cs.push(q)}
 const tierra=cs.reduce((a,q)=>a+q.length,0),med=tierra/NR,gr=cs.map((q,i)=>i).filter(i=>cs[i].length>med*.55);
 if(gr.length<2||gr.length>7)return null;
 const tg=gr.reduce((a,i)=>a+cs[i].length,0),k=gr.map(i=>Math.max(1,Math.round(cs[i].length/tg*NR)));let dif=NR-k.reduce((a,b)=>a+b,0);
 while(dif){const i=k.indexOf(Math.max(...k));k[i]+=Math.sign(dif);dif-=Math.sign(dif)}
 const reg=new Int16Array(N).fill(-1),R=[];
 const wx=c=>c%GW+(fx((c%GW)/GW,(c/GW|0)/GH)-.5)*46,wy=c=>(c/GW|0)+(fy((c%GW)/GW,(c/GW|0)/GH)-.5)*46;
 gr.forEach((ci,n)=>{const q=cs[ci],P=[];let s=q[r()*q.length|0];P.push([wx(s),wy(s),0]);
  while(P.length<k[n]){let b=-1,bd=-1;for(let t=0;t<300;t++){const c=q[r()*q.length|0],d=Math.min(...P.map(p=>Math.hypot(p[0]-wx(c),p[1]-wy(c))));if(d>bd){bd=d;b=c}}P.push([wx(b),wy(b),0])}
  const X=q.map(wx),Y=q.map(wy),L=new Int16Array(q.length),ob=q.length/k[n];
  for(let it=0;it<26;it++){const A=P.map(()=>[0,0,0]);for(let i=0;i<q.length;i++){let b=0,bd=1e9;for(let p=0;p<P.length;p++){const d=(X[i]-P[p][0])**2+(Y[i]-P[p][1])**2-P[p][2];if(d<bd){bd=d;b=p}}L[i]=b;A[b][0]+=X[i];A[b][1]+=Y[i];A[b][2]++}
   P.forEach((p,j)=>{if(A[j][2]){p[0]=A[j][0]/A[j][2];p[1]=A[j][1]/A[j][2]}p[2]+=(ob-A[j][2])*.35})}
  const b0=R.length;P.forEach(()=>R.push({id:R.length,comp:ci,v:new Set(),cel:[]}));q.forEach((c,i)=>{reg[c]=b0+L[i]})});
 // trozos sueltos: quedarse con el mayor y ceder el resto
 for(let it=0;it<2;it++){const vis=new Uint8Array(N),tro={};for(let s=0;s<N;s++)if(reg[s]>=0&&!vis[s]){const q=[s],g=reg[s];vis[s]=1;for(let h=0;h<q.length;h++){const c=q[h],x=c%GW;for(const v of[x?c-1:-1,x<GW-1?c+1:-1,c-GW,c+GW])if(v>=0&&v<N&&reg[v]==g&&!vis[v]){vis[v]=1;q.push(v)}}(tro[g]=tro[g]||[]).push(q)}
  for(const g in tro){tro[g].sort((a,b)=>b.length-a.length);for(const q of tro[g].slice(1)){const v={};for(const c of q)for(const w of[c-1,c+1,c-GW,c+GW])if(reg[w]>=0&&reg[w]!=g)v[reg[w]]=(v[reg[w]]||0)+1;const b=Object.keys(v).sort((a,b)=>v[b]-v[a])[0];if(b!=null)for(const c of q)reg[c]=+b}}}
 // islotes: a la region mas cercana
 cs.forEach((q,i)=>{if(gr.includes(i))return;const c=q[0],x=c%GW,y=c/GW|0;let b=0,bd=1e9;for(let s=0;s<N;s+=3)if(reg[s]>=0){const d=(s%GW-x)**2+((s/GW|0)-y)**2;if(d<bd){bd=d;b=reg[s]}}q.forEach(c=>reg[c]=1000+b)});
 const cos=[];
 for(let c=GW+1;c<N-GW-1;c++){const g=reg[c];if(g<0||g>=1000)continue;R[g].cel.push(c);let m=0;for(const v of[c+1,c+GW,c-1,c-GW]){const h=reg[v];if(h<0)m=1;else if(h<1000&&h!=g){R[g].v.add(h);R[h].v.add(g)}}if(m)cos.push(c)}
 if(R.some(g=>g.cel.length<med*.3))return null;
 // distancia al borde: ancla de iconos
 const D=new Int16Array(N);{let q=[];for(let c=0;c<N;c++){const x=c%GW;if(reg[c]<0||x==0||x==GW-1||c<GW||c>=N-GW||[c-1,c+1,c-GW,c+GW].some(v=>reg[v]!=reg[c])){D[c]=1;q.push(c)}}while(q.length){const n=[];for(const c of q)for(const v of[c-1,c+1,c-GW,c+GW])if(v>=0&&v<N&&!D[v]){D[v]=D[c]+1;n.push(v)}q=n}}
 for(const g of R){let sx=0,sy=0;for(const c of g.cel){sx+=c%GW;sy+=c/GW|0}sx/=g.cel.length;sy/=g.cel.length;let b=0,bs=-1e9;for(const c of g.cel){const s=D[c]*1.6-Math.hypot(c%GW-sx,(c/GW|0)-sy)*.55;if(s>bs){bs=s;b=c}}g.x=(b%GW+.5)*PASO;g.y=((b/GW|0)+.5)*PASO;g.area=g.cel.length;g.mv=g.cel.reduce((a,c)=>a+fm((c%GW)/GW,(c/GW|0)/GH),0)/g.cel.length}
 [...R].sort((a,b)=>b.mv-a.mv).forEach((g,i)=>g.mon=i<NR*.27);
 // estrechos entre continentes
 const L=[],pares=[];for(let a=0;a<gr.length;a++)for(let b=0;b<a;b++){const A=cos.filter(c=>R[reg[c]].comp==gr[a]&&c%2==0),B=cos.filter(c=>R[reg[c]].comp==gr[b]&&c%2==0);const mp={};for(const p of A)for(const q of B){const d=Math.hypot(p%GW-q%GW,(p/GW|0)-(q/GW|0)),kk=reg[p]+'_'+reg[q];if(!mp[kk]||d<mp[kk].d)mp[kk]={d,p,q,a:reg[p],b:reg[q],ca:a,cb:b}}pares.push(...Object.values(mp))}
 pares.sort((a,b)=>a.d-b.d);const pa=gr.map((_,i)=>i),raiz=i=>pa[i]==i?i:raiz(pa[i]),us={};
 for(const e of pares){const une=raiz(e.ca)!=raiz(e.cb),u=(us[e.a]||0)+(us[e.b]||0);if(une||(e.d<34&&u<1)){pa[raiz(e.ca)]=raiz(e.cb);us[e.a]=(us[e.a]||0)+1;us[e.b]=(us[e.b]||0)+1;const w=c=>[(c%GW+.5)*PASO,((c/GW|0)+.5)*PASO];L.push({a:e.a,b:e.b,p:w(e.p),q:w(e.q),d:e.d*PASO,est:e.d<30,puente:null})}}
 for(const l of L){R[l.a].mar=(R[l.a].mar||[]).concat(l);R[l.b].mar=(R[l.b].mar||[]).concat(l);R[l.a].port=R[l.a].port||l.p;R[l.b].port=R[l.b].port||l.q}
 for(const g of R)if(!g.port){const c=cos.filter(c=>reg[c]==g.id);if(c.length>12){const p=c[r()*c.length|0];g.sitio=[(p%GW+.5)*PASO,((p/GW|0)+.5)*PASO];if(r()<.3)g.port=g.sitio}}
 const vec=g=>[...g.v,...(g.mar||[]).map(l=>l.a==g.id?l.b:l.a)];
 // paises
 // se prueban varios repartos: nadie debe empezar encerrado en una isla, sin una region neutral a la que llegar por tierra
 const reparte=s0=>{for(const g of R){g.o=-1;g.pais=null}const sd=[R[s0]];while(sd.length<nj)sd.push(R.filter(g=>!sd.includes(g)).sort((a,b)=>Math.min(...sd.map(s=>Math.hypot(b.x-s.x,b.y-s.y)))-Math.min(...sd.map(s=>Math.hypot(a.x-s.x,a.y-s.y))))[0]);
 sd.forEach((g,i)=>g.o=i);for(let t=1;t<INI;t++)for(let i=0;i<nj;i++){const c=new Set;R.filter(g=>g.o==i).forEach(g=>g.v.forEach(v=>R[v].o<0&&c.add(v)));if(!c.size)R.filter(g=>g.o==i).forEach(g=>vec(g).forEach(v=>R[v].o<0&&c.add(v)));if(!c.size)return 99;const b=[...c].sort((a,b)=>Math.hypot(R[a].x-sd[i].x,R[a].y-sd[i].y)-Math.hypot(R[b].x-sd[i].x,R[b].y-sd[i].y))[0];R[b].o=i}
 return aislados(R,nj)};
 const s0=r()*NR|0;let ais=99,bs=-1;for(let k=0;k<NR&&ais;k++){const n=reparte((s0+k)%NR);if(n<ais){ais=n;bs=(s0+k)%NR}}if(bs<0)return null;if(ais)reparte(bs);
 const PA=[];for(let i=0;i<nj;i++)PA.push({n:NOMPAIS[i],regs:R.filter(g=>g.o==i).map(g=>g.id)});let nn=0;
 for(const g of R)if(g.o<0&&!g.vis){const q=[g];g.vis=1;for(let h=0;h<q.length&&q.length<3;h++)for(const v of q[h].v)if(R[v].o<0&&!R[v].vis&&q.length<3){R[v].vis=1;q.push(R[v])}PA.push({n:NOMNEU[nn++%NOMNEU.length],neu:1,regs:q.map(x=>x.id)})}
 PA.forEach((p,i)=>p.regs.forEach(x=>R[x].pais=i));
 // recursos
 const tip=modo=='s'?'AMI':'AMEI',nm=[...NOMREG].sort(()=>r()-.5);R.forEach((g,i)=>g.n=nm[i%nm.length]);
 for(let i=0;i<nj;i++){const t=modo=='s'?['A','I',r()<.5?'M':'A']:(y=>modo=='m'?['A','I',y,r()<.5?y:'A']:['A','I','A',y,y])(r()<.5?'M':'E');const g=PA[i].regs.map(x=>R[x]).sort((a,b)=>b.mon-a.mon);t.sort((a,b)=>'MEIA'.indexOf(a)-'MEIA'.indexOf(b));g.forEach((x,j)=>{x.t=t[j];x.pop=9+(r()*3|0)})}
 R.filter(g=>g.o<0).forEach((g,i)=>{g.t=g.mon&&r()<.7?'M':tip[i%tip.length];g.pop=8+(r()*5|0)});
 for(const g of R){g.cel=null;g.v=[...g.v];g.vec=vec(g)}
 // rios: camino mas barato hasta el mar
 const co=new Float32Array(N).fill(1e9),pr=new Int32Array(N).fill(-1);{const B=[];const met=(c,d)=>{const i=d*4|0;(B[i]=B[i]||[]).push(c)};for(let c=GW;c<N-GW;c++)if(alt[c]<=mar){co[c]=0;if(reg[c+1]>=0||reg[c-1]>=0||reg[c+GW]>=0||reg[c-GW]>=0)met(c,0)}
  for(let i=0;i<B.length;i++)for(const c of B[i]||[]){if(co[c]*4<i-1)continue;for(const o of[1,-1,GW,-GW,GW+1,GW-1,1-GW,-1-GW]){const v=c+o;if(v<0||v>=N||reg[v]<0)continue;const x=(v%GW)/GW,y=(v/GW|0)/GH,d=co[c]+(o*o==1||o*o==GW*GW?1:1.42)*(.3+Math.abs(fd(x,y)-.5)*18);if(d<co[v]){co[v]=d;pr[v]=c;met(v,d)}}}}
 const rios=[],moj=new Uint8Array(N);R.filter(g=>g.mon).forEach(g=>{let c=((g.y/PASO|0))*GW+(g.x/PASO|0),P=[];while(c>=0&&reg[c]>=0&&P.length<400){P.push([(c%GW+.5)*PASO,((c/GW|0)+.5)*PASO]);if(moj[c])break;moj[c]=1;c=pr[c]}if(P.length>14){for(let k=0;k<7;k++)P=P.map((p,i)=>i&&i<P.length-1?[(P[i-1][0]+p[0]*2+P[i+1][0])/4,(P[i-1][1]+p[1]*2+P[i+1][1])/4]:p);rios.push(P)}});
 // Gran Ruta: camino por mar abierto de oeste a este
 const q=5,CW=GW/q,CH=GH/q,dt=new Float32Array(CW*CH).fill(1e9),pv=new Int32Array(CW*CH).fill(-1),agua=(i,j)=>{let s=0;for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){const x=(i+.5)*q+a*q*.9|0,y=(j+.5)*q+b*q*.9|0;if(x>=0&&x<GW&&y>=0&&y<GH&&reg[y*GW+x]>=0)s+=a||b?(Math.abs(a)<2&&Math.abs(b)<2?3:1):99}return s};
 const ab=[];for(let j=0;j<CH;j++){if(j>5&&j<CH-5){dt[j*CW]=Math.abs(j-CH/2)*.2;ab.push(j*CW)}}while(ab.length){ab.sort((a,b)=>dt[b]-dt[a]);const c=ab.pop(),i=c%CW,j=c/CW|0;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const x=i+a,y=j+b;if((!a&&!b)||x<0||y<1||x>=CW||y>=CH-1)continue;const w=agua(x,y);if(w>=99)continue;const d=dt[c]+Math.hypot(a,b)*(1+w*.35+(y<5||y>CH-6?2.5:0)),v=y*CW+x;if(d<dt[v]-1e-4){dt[v]=d;pv[v]=c;if(!ab.includes(v))ab.push(v)}}}
 let gf=-1;for(let j=5;j<CH-5;j++){const v=j*CW+CW-1;if(dt[v]<1e9&&(gf<0||dt[v]<dt[gf]))gf=v}let gran=[];for(let c=gf;c>=0;c=pv[c])gran.unshift([(c%CW+.5)*q*PASO,((c/CW|0)+.5)*q*PASO]);for(let k=0;k<6;k++)gran=gran.map((p,i)=>i&&i<gran.length-1?[(gran[i-1][0]+p[0]*2+gran[i+1][0])/4,(gran[i-1][1]+p[1]*2+gran[i+1][1])/4]:p);
 const pu=R.filter(g=>g.port).sort((a,b)=>dg(a)-dg(b));function dg(g){return Math.min(...gran.map(p=>Math.hypot(p[0]-g.port[0],p[1]-g.port[1])))}pu.forEach((g,i)=>g.gr=i<4||dg(g)<190);for(const g of R){g.mar=L.filter(l=>l.a==g.id||l.b==g.id)}
 return{sem,ais,gran,nc:gr.length,R,L,PA,rios,reg,fm,nj,modo,vec}}
// fondo: mar con batimetria y relieve sombreado
export function fondo(m){const c=document.createElement('canvas');c.width=MW;c.height=MH;const x=c.getContext('2d');
 x.fillStyle='#24677f';x.fillRect(0,0,MW,MH);x.lineJoin='round';[[120,'#2a7088'],[84,'#317b93'],[52,'#3b889f'],[28,'#4d9bb0'],[11,'#77b8c6']].forEach(([w,k])=>{x.lineWidth=w;x.strokeStyle=k;x.stroke(m.todo)});
 x.lineWidth=1;x.strokeStyle='#ffffff14';for(let i=100;i<MW;i+=100){x.beginPath();x.moveTo(i,0);x.lineTo(i,MH);x.stroke()}for(let j=100;j<MH;j+=100){x.beginPath();x.moveTo(0,j);x.lineTo(MW,j);x.stroke()}
 // terreno
 const t=document.createElement('canvas');t.width=GW*2;t.height=GH*2;const tx=t.getContext('2d'),im=tx.createImageData(GW*2,GH*2),h=(i,j)=>{const g=m.fm(i/GW/2,j/GH/2);return g*g*2.2};
 const H=new Float32Array(GW*GH*4);for(let j=0;j<GH*2;j++)for(let i=0;i<GW*2;i++)H[j*GW*2+i]=h(i,j);
 const s=document.createElement('canvas');s.width=t.width;s.height=t.height;const sx=s.getContext('2d'),sm=sx.createImageData(t.width,t.height);
 for(let j=1;j<GH*2-1;j++)for(let i=1;i<GW*2-1;i++){const k=j*GW*2+i,v=H[k],d=(H[k-1]-H[k+1]+H[k-GW*2]-H[k+GW*2])*9*(.35+v),L=Math.max(-1,Math.min(1,-d)),a=Math.min(1,Math.max(0,(v-.4)*2.1));
  im.data.set([126+a*76,164+a*6,98+a*42,255],k*4);sm.data.set(L>0?[255,250,225,L*105]:[18,24,40,-L*125],k*4)}
 tx.putImageData(im,0,0);sx.putImageData(sm,0,0);return{mar:c,ter:t,som:s}}

// Contornos: se calculan igual en la tele y en los moviles a partir de la misma cuadricula
export function vestir(m){const{reg,R}=m,N=GW*GH;
 // contornos vectoriales
 const lin=(id)=>{const E=new Map(),es=(c)=>c>=0&&c<N&&(id.has?reg[c]>=0&&id.has(reg[c]%1000):reg[c]%1000==id&&reg[c]>=0),add=(a,b)=>{(E.get(a)||E.set(a,[]).get(a)).push(b)},V=(x,y)=>y*(GW+1)+x;
  for(let c=0;c<N;c++)if(es(c)){const x=c%GW,y=c/GW|0;if(!es(c-GW))add(V(x,y),V(x+1,y));if(x==GW-1||!es(c+1))add(V(x+1,y),V(x+1,y+1));if(!es(c+GW))add(V(x+1,y+1),V(x,y+1));if(!x||!es(c-1))add(V(x,y+1),V(x,y))}
  const out=[];for(const[s,l]of E)while(l.length){let P=[s],c=l.pop();while(c!=s){P.push(c);c=E.get(c).pop()}let Q=P.map(v=>[v%(GW+1)*PASO,(v/(GW+1)|0)*PASO]);
   for(let k=0;k<3;k++)Q=Q.map((p,i)=>{const n=Q[(i+1)%Q.length];return[(p[0]+n[0])/2,(p[1]+n[1])/2]});if(Q.length>5)out.push(Q.filter((_,i)=>i%2==0||Q.length<14))}return out};
 const aP=Q=>{const p=new Path2D;for(const q of Q){q.forEach((a,i)=>p[i?'lineTo':'moveTo'](a[0],a[1]));p.closePath()}return p};
 m.contorno=ids=>aP(lin(new Set(ids)));m.todo=new Path2D;for(const g of R){g.path=aP(lin(g.id));m.todo.addPath(g.path)}return m}
const FIJOS=['n','x','y','mon','t','port','sitio','v','vec','gr'];
/** El mundo viaja hecho: cada navegador redondea a su manera y podria generar otro distinto. */
export function empaquetar(m){let a=[],u=null,c=0;for(const v of m.reg){if(v===u)c++;else{if(c)a.push(u+1,c);u=v;c=1}}a.push(u+1,c);const e=P=>P.map(p=>[Math.round(p[0]*10)/10,Math.round(p[1]*10)/10]);
 return{sem:m.sem,nj:m.nj,modo:m.modo,reg:a.map(n=>n.toString(36)).join(' '),R:m.R.map(g=>{const o={};for(const k of FIJOS)if(g[k]!==undefined)o[k]=g[k];o.x=Math.round(g.x);o.y=Math.round(g.y);return o}),L:m.L.map(l=>({a:l.a,b:l.b,p:l.p,q:l.q,est:l.est})),rios:m.rios.map(e),gran:e(m.gran),PA:m.PA}}
export function desempaquetar(p){const reg=new Int16Array(GW*GH),a=p.reg.split(' ').map(n=>parseInt(n,36));let c=0;for(let i=0;i<a.length;i+=2){reg.fill(a[i]-1,c,c+a[i+1]);c+=a[i+1]}
 const r=azar(p.sem);for(let i=0;i<9;i++)r();ruido(r,4);ruido(r,7);ruido(r,7);const L=p.L.map(l=>({...l,puente:null})),R=p.R.map((g,id)=>({...g,id,mar:L.filter(l=>l.a==id||l.b==id)}));
 return{sem:p.sem,nj:p.nj,modo:p.modo,reg,fm:ruido(r,5),L,R,rios:p.rios,gran:p.gran,PA:p.PA}}
