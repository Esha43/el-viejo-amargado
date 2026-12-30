import{MW,MH,GW,GH,PASO,fondo}from'./mapa.js';import{UNI,ORDEN,bandera,dibujo}from'./insignias.js';
// Pintado del atlas, compartido por la television y el movil
export const COL=['#c63f4d','#e0a02a','#3f8f5a','#7b57a6','#d96f35','#2f5590'],OSC=['#7d1c2a','#8a5a08','#1d5534','#472c6b','#8a3a10','#152f58'],NEU='#d9d2bf';
export const TIP={A:{n:'Agrícola',r:'alimentos',c:'#8fa63c'},M:{n:'Minera',r:'materias primas',c:'#a5714a'},E:{n:'Energética',r:'energía',c:'#e3b02d'},I:{n:'Industrial',r:'industria',c:'#5f7f96'}};
export const ICO={A:'M0 9V-3M0-9q3 3 0 6q-3-3 0-6M0-2q5 0 5-5q-5 0-5 5M0-2q-5 0-5-5q5 0 5 5M0 4q5 0 5-5q-5 0-5 5M0 4q-5 0-5-5q5 0 5 5',M:'M-7 8L4-3M-5-6Q4-9 8 5Q3-3-5-6',E:'M2-9L-6 2H-1L-3 9L6-3H1Z',I:'M-8 8V-1L-3-4V-1L2-4V-1H4V-8H7V8Z',P:'M0-6V8M-4-2H4M-7 2Q-6 8 0 8Q6 8 7 2M0-6a2 2 0 1 1 .1 0'},PIC={};for(const k in ICO)PIC[k]=new Path2D(ICO[k]);
export const uni=u=>Object.values(u).reduce((a,b)=>a+b,0),TAM=n=>n>=8?3:n>=4?2:n>0?1:0;
const LT=['inf','art','tan','dro'];
/** Unidades de tierra que se ven en una region, y su tamaño de 0 a 3. */
export const tropa=g=>LT.reduce((s,k)=>s+(g.u[k]||0),0),talla=g=>g.tam!=null?g.tam:TAM(tropa(g));
export function trazo(x,k,X,Y,e,c,f){x.save();x.translate(X,Y);x.scale(e,e);x.strokeStyle=x.fillStyle=c;x.lineWidth=2;x.lineCap=x.lineJoin='round';if('EI'.includes(k))x.fill(PIC[k]);else x.stroke(PIC[k]);x.restore()}
const RE=1.5;
export function crearLienzos(m){m.fo=fondo(m);m.lz={};
 m.lienzo=capa=>{if(m.lz[capa])return m.lz[capa];const c=m['cv'+capa]||(m['cv'+capa]=document.createElement('canvas'));c.width=MW*RE;c.height=MH*RE;const x=c.getContext('2d');x.scale(RE,RE);x.lineJoin='round';x.drawImage(m.fo.mar,0,0);
  if(capa=='geo'){x.save();x.clip(m.todo);x.drawImage(m.fo.ter,0,0,MW,MH);x.restore()}
  else for(const g of m.R){const k=capa=='eco'?TIP[g.t].c:g.o<0?(capa=='mil'?'#bdb9ab':NEU):COL[g.o];x.fillStyle=x.strokeStyle=k;x.lineWidth=1.5;x.fill(g.path);x.stroke(g.path);if(capa=='mil'&&g.o>=0){x.fillStyle='#e9e4d6'+['bb','70','30','00'][talla(g)];x.fill(g.path)}}
  x.save();x.clip(m.todo);x.globalAlpha=capa=='geo'?1:.62;x.drawImage(m.fo.som,0,0,MW,MH);x.restore();
  x.strokeStyle=capa=='geo'?'#2f7fa6':'#3b86a8';x.lineCap='round';for(const r of m.rios)for(let i=1;i<r.length;i++){x.lineWidth=1.2+2.6*i/r.length;x.beginPath();x.moveTo(...r[i-1]);x.lineTo(...r[i]);x.stroke()}
  x.setLineDash([5,4]);x.lineWidth=1.3;x.strokeStyle=capa=='geo'?'#20302a88':'#fffdf5b0';for(const g of m.R)x.stroke(g.path);x.setLineDash([]);
  const pa=[...Array(m.nj).keys()].map(o=>[m.R.filter(g=>g.o==o).map(g=>g.id),o]);m.PA.filter(p=>p.neu).forEach(p=>{const r=p.regs.filter(i=>m.R[i].o<0);if(r.length)pa.push([r,-1])});
  for(const[ids,o]of pa){if(!ids.length)continue;const q=m.contorno(ids);x.save();x.clip(q);x.lineWidth=o<0?3:9;x.strokeStyle=o<0?'#6d6756':capa=='geo'||capa=='eco'?COL[o]:OSC[o];x.globalAlpha=o<0?.7:.9;x.stroke(q);x.restore()}
  x.lineWidth=1.4;x.strokeStyle='#16323f';x.stroke(m.todo);
  return m.lz[capa]=c};
 m.sucio=()=>{m.lz={}};
 // mar: rotulos en los huecos mas grandes
 const h=[];for(let j=70;j<MH-60;j+=30)for(let i=190;i<MW-180;i+=30){let d=1e9;for(let c=0;c<m.reg.length;c+=7)if(m.reg[c]>=0)d=Math.min(d,Math.hypot((c%GW*PASO-i)/1.7,(c/GW|0)*PASO-j));if(d>38)h.push([d,i,j])}h.sort((a,b)=>b[0]-a[0]);m.mares=[];for(const q of h)if(m.mares.length<4&&m.mares.every(p=>Math.hypot(p[1]-q[1],p[2]-q[2])>330))m.mares.push(q);['Mar de Turing','Océano de Nash','Mar de Bletchley','Golfo del Dilema'].forEach((n,i)=>m.mares[i]&&(m.mares[i][3]=n))}
/** Las tropas de una region: las propias, una a una; de las demas solo se ve el tamaño. */
export function tropas(x,g,y,k,n,own){const L=[];if(own)for(const q of ORDEN)if(g.u[q]&&q!='bar'&&q!='sub')L.push([q,g.u[q]]);if(own?!L.length:!n)return 0;
 const c=g.o<0?'#6d6756':OSC[g.o],caja=(X,Y,w,h)=>{x.fillStyle='#fffaf0';x.fillRect(X-w/2-1.2*k,Y-h/2-1.2*k,w+2.4*k,h+2.4*k);x.fillStyle=c;x.fillRect(X-w/2,Y-h/2,w,h)};
 if(!own){caja(g.x,y,(6+n*10)*k,15*k);for(let i=0;i<n;i++)dibujo(x,'inf',g.x+(i-(n-1)/2)*10*k+.6*k,y,.52*k,'#fffaf0',c);return 1}
 const F=[];for(let i=0;i<L.length;i+=L.length==4?2:3)F.push(L.slice(i,i+(L.length==4?2:3)));F.forEach((f,j)=>{const an=26*k,Y=y+j*15*k;caja(g.x,Y,f.length*an+3*k,15*k);f.forEach(([q,m],i)=>{const X=g.x+(i-(f.length-1)/2)*an;dibujo(x,q,X-5.5*k,Y,.54*k,'#fffaf0',c);rot(x,m,X+7*k,Y+.5*k,12*k,'800 $ '+FN,'#fffaf0')})});return F.length}
export function escudo(x,X,Y,e,c,o,n,num){x.save();x.translate(X,Y);x.scale(e,e);x.beginPath();x.moveTo(-10,-11);x.lineTo(10,-11);x.lineTo(10,1);x.quadraticCurveTo(9,9,0,13);x.quadraticCurveTo(-9,9,-10,1);x.closePath();x.fillStyle=c;x.strokeStyle='#fffaf0';x.lineWidth=2.4;x.shadowColor='#0007';x.shadowBlur=5;x.fill();x.shadowBlur=0;x.stroke();x.fillStyle='#fffaf0';
 if(num!=null){x.font='800 13px '+FN;x.textAlign='center';x.textBaseline='middle';x.fillText(num,0,.5)}else for(let i=0;i<n;i++){const y=-3.6*(n-1)/1+i*6.4-(n>1?-1:1.5);x.fillRect(-6,y-1.6,12,3.4)}x.restore()}
export const FN='"Avenir Next","Segoe UI","Noto Sans",Roboto,"Helvetica Neue",Arial,sans-serif',FS='"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif';
export function rot(x,t,X,Y,px,f,c,h,esp){x.font=f.replace('$',px.toFixed(1)+'px');if('letterSpacing'in x)x.letterSpacing=(esp||0)*px+'px';x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';if(h){x.lineWidth=px*.28;x.strokeStyle=h;x.strokeText(t,X,Y)}x.fillStyle=c;x.fillText(t,X,Y);if('letterSpacing'in x)x.letterSpacing='0px'}
export function puenteD(x,l,e,t){const[a,b]=[l.p,l.q],an=Math.atan2(b[1]-a[1],b[0]-a[0]),L=Math.hypot(b[0]-a[0],b[1]-a[1])+16,p=l.puente;x.save();x.translate(a[0],a[1]);x.rotate(an);x.translate(-8,0);
 if(!p){x.strokeStyle='#ffffffb0';x.lineWidth=1.6;x.setLineDash([2,5]);x.beginPath();x.moveTo(6,0);x.lineTo(L-6,0);x.stroke()}
 else{const h=p.obra?L*(1-p.obra/2)*.9+L*.1:L;x.strokeStyle='#14242c';x.lineWidth=9;x.beginPath();x.moveTo(0,0);x.lineTo(h,0);x.stroke();x.strokeStyle=p.cerrado?'#c63f4d':'#f3ead3';x.lineWidth=5.6;x.stroke();x.fillStyle='#14242c';for(let i=8;i<h;i+=11)x.fillRect(i,-6.5,2.2,13);
  if(p.obra){x.strokeStyle='#ffd76a';x.lineWidth=2.4;x.setLineDash([5,5]);x.beginPath();x.moveTo(h,0);x.lineTo(L,0);x.stroke()}
  if(p.cerrado){x.strokeStyle='#fff';x.lineWidth=3;x.beginPath();x.moveTo(L/2-7,-7);x.lineTo(L/2+7,7);x.moveTo(L/2+7,-7);x.lineTo(L/2-7,7);x.stroke()}}x.restore()}
export function enCamino(P,t){const f=Math.max(0,Math.min(.9999,t))*(P.length-1),i=f|0,a=P[i],b=P[i+1]||a,k=f-i;return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,Math.atan2(b[1]-a[1],b[0]-a[0])]}
export function flecha(x,a,b,t,c,w){const dx=b.x-a.x,dy=b.y-a.y,mx=(a.x+b.x)/2-dy*.16,my=(a.y+b.y)/2+dx*.16,P=[];for(let i=0;i<=24;i++){const s=i/24*t;P.push([(1-s)*(1-s)*a.x+2*s*(1-s)*mx+s*s*b.x,(1-s)*(1-s)*a.y+2*s*(1-s)*my+s*s*b.y])}const f=P[24],g=P[22],an=Math.atan2(f[1]-g[1],f[0]-g[0]);x.lineCap='butt';x.lineJoin='round';for(const[k,z]of[['#fffaf0',w+5],[c,w]]){x.strokeStyle=x.fillStyle=k;x.lineWidth=z;x.beginPath();P.slice(0,23).forEach(p=>x.lineTo(...p));x.stroke();x.save();x.translate(...f);x.rotate(an);const h=w*1.5+(z-w)*.7;x.beginPath();x.moveTo(h*1.1,0);x.lineTo(-h*1.05,-h);x.lineTo(-h*1.05,h);x.fill();x.restore()}return f}
// cam: x,y centro del mundo, z escala; o: opciones
export function pintar(x,W,H,cam,o){const m=o.m,z=cam.z,t=o.t,u=o.u;x.setTransform(o.d,0,0,o.d,0,0);x.fillStyle='#24677f';x.fillRect(0,0,W,H);x.save();x.translate(W/2,H/2);x.scale(z,z);x.translate(-cam.x,-cam.y);x.drawImage(m.lienzo(o.capa),0,0,MW,MH);
 const k=u/z,lej=z/o.z0<1.5; // k: 1 unidad de pantalla en coordenadas del mundo
 for(const s of m.mares)rot(x,s[3],s[1],s[2],Math.min(30,s[0]*.42),'italic $ '+FS,'#cfe6ea99',0,.06);
 if(o.modo!='s'){const G=m.gran;x.strokeStyle=o.cortada?'#ff9b8a':'#e9f6f2';x.globalAlpha=.75;x.lineWidth=2;x.setLineDash([3,9]);x.lineDashOffset=-t*8;x.beginPath();G.forEach(p=>x.lineTo(...p));x.stroke();x.setLineDash([]);x.globalAlpha=1;if(!o.cortada)for(let i=0;i<5;i++){const q=enCamino(G,(t*.012+i/5)%1);x.save();x.translate(q[0],q[1]);x.rotate(q[2]);x.scale(.9,.9);x.fillStyle='#fffaf0';x.strokeStyle='#14323f';x.lineWidth=1.4;x.beginPath();x.moveTo(11,0);x.lineTo(5,-4.5);x.lineTo(-9,-4.5);x.lineTo(-9,4.5);x.lineTo(5,4.5);x.closePath();x.fill();x.stroke();x.fillStyle='#d96f35';x.fillRect(-6,-2.6,4,5.2);x.fillStyle='#2f5590';x.fillRect(-1,-2.6,4,5.2);x.restore()}}
 for(const l of m.L)if(l.est||l.puente)puenteD(x,l,1,t);
 if(o.alc){x.fillStyle='#08161ea0';for(const g of m.R)if(!o.alc.has(g.id))x.fill(g.path)}
 for(const id of [o.sel,o.sel2])if(id!=null){const g=m.R[id];x.lineWidth=7*k;x.strokeStyle='#14242c';x.stroke(g.path);x.lineWidth=3.6*k;x.strokeStyle='#ffe07a';x.stroke(g.path)}
 for(const i of o.metas||[]){const g=m.R[i];x.save();x.clip(g.path);x.lineWidth=10*k;x.strokeStyle='#ffe07a';x.setLineDash([8*k,6*k]);x.stroke(g.path);x.restore()}
 for(const e of o.efectos||[])if(e.bajo)e.bajo(x,k);
 // rotulos e iconos
 const nombres=[];for(const g of m.R){let y=g.y;const ej=talla(g),own=o.yo!=null&&(g.o==o.yo||g.ve);
  if(g.mon&&(o.capa=='geo'||!lej)){x.save();x.translate(g.x+(o.capa=='geo'?0:26*k),y-(o.capa=='geo'?24:16)*k);x.scale(k,k);x.fillStyle='#5a4632';x.strokeStyle='#fffaf0';x.lineWidth=1.2;for(const[a,b,s]of[[-9,3,.8],[9,3,.75],[0,0,1.1]]){x.fillStyle='#5a4632';x.beginPath();x.moveTo(a-9*s,b+8);x.lineTo(a,b-8*s);x.lineTo(a+9*s,b+8);x.closePath();x.fill();x.stroke();x.fillStyle='#fff';x.beginPath();x.moveTo(a-3*s,b-2.6*s);x.lineTo(a,b-8*s);x.lineTo(a+3*s,b-2.6*s);x.fill()}x.restore()}
  if(g.port&&o.capa!='geo'||g.port&&!lej){const p=[g.port[0]+(g.x-g.port[0])*.1,g.port[1]+(g.y-g.port[1])*.1];x.fillStyle='#fffaf0';x.strokeStyle='#14323f';x.lineWidth=1.6*k;x.beginPath();x.arc(p[0],p[1],8.5*k,0,7);x.fill();x.stroke();trazo(x,'P',p[0],p[1]-.4*k,.62*k,'#14323f')}
  // una bandera por region en todos los mapas; debajo, las tropas y el nombre
  const due=g.o>=0&&o.capa!='fondo';
  if(o.capa=='eco'){const X=g.x+(due?12*k:0);x.fillStyle='#fffaf0';x.beginPath();x.arc(X,y-10*k,12*k,0,7);x.fill();trazo(x,g.t,X,y-10*k,.82*k,'#22333b');if(due)bandera(x,g.o,g.x-14*k,y-10*k,.95*k);rot(x,g.pop,g.x,y+9*k,12.5*k,'800 $ '+FN,'#fffaf0','rgba(34,51,59,.8)')}
  else{const jun=m.R.length>24&&lej&&!own&&due&&ej&&o.capa!='geo',e=(due||ej)&&o.capa!='geo'?tropas(x,jun?{...g,x:g.x+13*k}:g,y+(jun?-8:2)*k,k*(o.capa=='mil'&&!jun?1.12:1),ej,own):0;if(due)bandera(x,g.o,g.x-(jun?(ej*5+4)*k:0),y-(e&&!jun?16:8)*k,(o.capa=='geo'?.85:1)*k)}
  if(g.u.bar&&g.port){const p=g.port,a=Math.atan2(p[1]-g.y,p[0]-g.x),X=p[0]+Math.cos(a)*24*k,Y=p[1]+Math.sin(a)*24*k;x.save();x.translate(X,Y);x.scale(k,k);x.fillStyle=OSC[g.o]||'#444';x.strokeStyle='#fffaf0';x.lineWidth=2;x.beginPath();x.moveTo(-12,0);x.lineTo(13,0);x.lineTo(8,7);x.lineTo(-9,7);x.closePath();x.stroke();x.fill();x.fillRect(-6,-5,8,5);x.fillRect(-1,-9,2,4);x.restore()}
  {const e=o.capa!='geo'&&o.capa!='eco'&&ej,jun=m.R.length>24&&lej&&!own&&due&&ej;nombres.push(()=>rot(x,g.n,g.x,y+(o.capa=='eco'?22:due?(e&&!jun?own&&Object.keys(UNI).filter(q=>g.u[q]&&q!='bar'&&q!='sub').length>2?33:20:7):e?20:0)*k,(lej?10.5:12)*k,'700 $ '+FN,'#17242b','rgba(255,250,240,.82)'))}}
 for(const f of nombres)f();
 for(const e of o.efectos||[])if(e.alto)e.alto(x,k);
 for(const q of o.ord||[])flecha(x,m.R[q.de],m.R[q.a],1,OSC[o.yo],6*k);
 x.restore()}
