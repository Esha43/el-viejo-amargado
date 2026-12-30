
const cv=document.getElementById('c'),x=cv.getContext('2d'),$=i=>document.getElementById(i);
let W,H,U,CX,CY,R;
function talla(){const d=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;x.setTransform(d,0,0,d,0,0);U=Math.min(W,H*1.2);CX=W/2;CY=H*.5;R=Math.min(W*.3,H*.3)}
addEventListener('resize',talla);talla();
let sem=7;const rnd=()=>(sem=(sem*16807)%2147483647)/2147483647;
const lim=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),su=v=>{v=lim(v);return v*v*(3-2*v)},mix=(a,b,t)=>a+(b-a)*t;
// planeta: textura de ruido, esfera por pixel
const TW=512,TH=256,alt=new Float32Array(TW*TH);
(()=>{const oct=[];for(let o=0;o<6;o++){const n=4<<o,m=2<<o,g=[];for(let i=0;i<n*(m+1);i++)g.push(rnd());oct.push([n,m,g])}
for(let j=0;j<TH;j++)for(let i=0;i<TW;i++){let v=0,a=1,s=0;for(const[n,m,g]of oct){const u=i/TW*n,w=j/TH*m,a0=u|0,b0=w|0,f=su(u-a0),h=su(w-b0),G=(p,q)=>g[(p%n)+q*n];
v+=a*mix(mix(G(a0,b0),G(a0+1,b0),f),mix(G(a0,b0+1),G(a0+1,b0+1),f),h);s+=a;a*=.55}alt[j*TW+i]=v/s}})();
const N=420,sph=document.createElement('canvas');sph.width=sph.height=N;const sx=sph.getContext('2d'),im=sx.createImageData(N,N);
const mapa=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=(i-N/2+.5)/(N/2),b=(j-N/2+.5)/(N/2),r=a*a+b*b;if(r<1){const c=Math.sqrt(1-r);mapa.push([(j*N+i)*4,a,b,c,Math.atan2(a,c)/(2*Math.PI)*TW,(Math.asin(b)/Math.PI+.5)*(TH-1)|0,lim((1-Math.sqrt(r))*N/2)])}}
const MAR=[...alt].sort((a,b)=>a-b)[TW*TH*.62|0],imp=[];for(let k=0;k<16;k++){const a=rnd()*6.28,r=Math.sqrt(rnd())*.8;imp.push({a:Math.cos(a)*r,b:Math.sin(a)*r,t:13+k*.36})}
function planeta(t){const D=im.data,giro=t*5,q=imp.filter(p=>t>p.t),cal=su((t-14)/5);
for(const[o,a,b,c,lo,la,bo]of mapa){const u=((lo+giro)%TW+TW)%TW|0,h=alt[la*TW+u],lat=Math.abs(la/TH-.5)*2;let r,g,bl;
if(h<MAR){const p=lim((MAR-h)*9);r=mix(62,16,p);g=mix(140,52,p);bl=mix(160,104,p)}else{const p=lim((h-MAR)*9);r=mix(196,120,p);g=mix(178,112,p);bl=mix(112,74,p);if(p<.75&&lat<.75){r=mix(104,150,p);g=mix(142,136,p);bl=mix(78,80,p)}}
if(lat+h*.3>1.02){r=g=235;bl=240}
let L=lim(a*-.55+b*-.5+c*.67)*1.15+.08,e=0;
for(const p of q){const d=Math.hypot(a-p.a,b-p.b),z=su((t-p.t)/2.6)*.42;if(d<z){const f=1-d/z,ti=lim((t-p.t)/3);e=Math.max(e,f*(1.2-ti*.4)+.12);const s=lim(f*2);r*=1-s*.75;g*=1-s*.8;bl*=1-s*.8}}
const gr=lim(1-Math.abs(h-MAR)*26)*cal;e=Math.max(e,gr);
r=r*L+e*255;g=g*L+e*e*170;bl=bl*L+e*e*e*70;const at=Math.pow(1-c,3)*(1-cal);
D[o]=r+at*70;D[o+1]=g+at*130;D[o+2]=bl+at*200;D[o+3]=bo*255}sx.putImageData(im,0,0)}
const est=[];for(let i=0;i<260;i++)est.push([rnd(),rnd(),rnd()]);
function cielo(t){const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#050812');g.addColorStop(1,'#101a33');x.fillStyle=g;x.fillRect(0,0,W,H);
for(const[a,b,c]of est){x.globalAlpha=.3+.7*c*(.7+.3*Math.sin(t*1.5+c*50));x.fillStyle=c>.85?'#ffe2a8':'#dfe8ff';const s=c*2.2+.4;x.fillRect(a*W,b*H,s,s)}x.globalAlpha=1}
function elip(a,b,w,h,c){x.fillStyle=c;x.beginPath();x.ellipse(a,b,w,h,0,0,7);x.fill()}
function nave(a,b,s,t,mad){x.save();x.translate(a,b);x.rotate(Math.sin(t*1.3+a)*.05);x.scale(s,s);
elip(0,-14,26,24,'#9fe8dc');elip(-8,-22,8,7,'#ffffffaa');
if(!mad){elip(0,-10,9,11,'#6cbf4b');elip(-4,-12,3,4,'#111');elip(4,-12,3,4,'#111')}
let g=x.createLinearGradient(0,-12,0,20);g.addColorStop(0,'#c9d0dc');g.addColorStop(.5,'#7f8aa0');g.addColorStop(1,'#343c52');elip(0,4,66,17,g);
elip(0,-1,48,8,'#e4e8f0');elip(0,0,42,6,'#8b94a8');
const n=mad?13:7;for(let i=0;i<n;i++){const u=(i/(n-1)-.5)*2;elip(u*55,6+7*(1-u*u),mad?2.4:4,mad?2:3.4,(i+Math.floor(t*4))%3?'#ff8a3d':'#fff3b0')}
elip(0,19,20,5,'#ff5a4d');x.restore()}
const flo=[];for(let i=0;i<14;i++){const l=i%2?1:-1;flo.push({l,y:((i>>1)-3)*.27+rnd()*.06,d:1.3+(i*5%7)/7*.75,s:.55+rnd()*.75,r:5+rnd()*3.2,k:i})}
function pos(f,t){const e=1-Math.pow(1-lim((t-f.r)/3),3),X=Math.min(W*.46,R*f.d*(W>H?1.15:.75));return[CX+f.l*mix(W*.75,X,e),CY+f.y*R*1.25-(1-e)*H*.25+Math.sin(t*1.7+f.k)*6]}
function rayo(a,b,c,d,w,al){x.save();x.globalCompositeOperation='lighter';x.lineCap='round';for(const[q,co]of[[w*3,'rgba(255,70,50,.25)'],[w*1.4,'rgba(255,140,70,.6)'],[w*.5,'#fff6d8']]){x.globalAlpha=al;x.lineWidth=q;x.strokeStyle=co;x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke()}x.restore()}
const tro=[];for(let i=0;i<70;i++){const a=rnd()*6.28;tro.push({a,v:.35+rnd()*1.7,s:.04+rnd()*.13,g:rnd()*4-2,f:[...Array(7)].map(()=>.6+rnd()*.5),c:rnd()})}
const T3=21,T4=25;
function trozos(t){const q=t-T3;if(q<0)return;for(const p of tro){const d=R*(.35+p.v*(1-Math.exp(-q*.55))*2.2),a=CX+Math.cos(p.a)*d,b=CY+Math.sin(p.a)*d*.8,s=R*p.s;x.save();x.translate(a,b);x.rotate(p.g*q);x.beginPath();p.f.forEach((f,i)=>{const w=i/7*6.283;x[i?'lineTo':'moveTo'](Math.cos(w)*s*f,Math.sin(w)*s*f)});x.closePath();x.fillStyle=p.c>.5?'#4a3a33':'#5d6650';x.fill();x.lineWidth=2.5;x.strokeStyle=`rgba(255,${120+p.c*60|0},50,${lim(1.2-q*.14)})`;x.stroke();x.restore()}
const r=q*R*1.5;x.strokeStyle=`rgba(255,200,130,${lim(1-q/2.6)})`;x.lineWidth=12;x.beginPath();x.ellipse(CX,CY,r,r*.34,-.2,0,7);x.stroke()}
// alien bailarin
const BPM=118;
function miem(p,w,c){x.strokeStyle=c;x.lineWidth=w;x.lineCap=x.lineJoin='round';x.beginPath();x.moveTo(...p[0]);x.quadraticCurveTo(...p[1],...p[2]);x.stroke()}
function alien(t){const b=t*BPM/60,f=Math.sin(b*Math.PI),g=Math.abs(Math.cos(b*Math.PI)),paso=Math.floor(b/8)%3,S=Math.min(H*.00125,W*.0019);
const Y=H*(W>H?.79:.7);x.save();x.translate(CX,Y);x.scale(S,S);
// roca pista
const gr=x.createLinearGradient(0,-10,0,120);gr.addColorStop(0,'#8a6f5c');gr.addColorStop(1,'#2d2430');x.fillStyle=gr;x.beginPath();x.moveTo(-230,6);x.quadraticCurveTo(0,-26,230,6);x.lineTo(170,64);x.lineTo(60,120);x.lineTo(-50,96);x.lineTo(-165,70);x.closePath();x.fill();
elip(-110,12,26,6,'#5d4a42');elip(130,16,20,5,'#5d4a42');elip(0,-2,95-g*12,9,'#0006');
const V='#7ed957',O='#4fa836',hip=f*20,sal=paso==2?-g*34:-g*10,gi=paso==1?Math.sin(b*Math.PI/2)*.18:0;x.translate(0,sal);x.rotate(gi);
const pie=(l)=>{const up=paso==2?0:Math.max(0,l*f)*26;miem([[hip+l*20,-92],[l*(58+up*.5),-52-up*.5],[l*46,-8-up-(paso==2?sal*.4:0)]],19,O);elip(l*54,-5-up-(paso==2?sal*.4:0),25,11,V)};pie(-1);pie(1);
const hy=-196+g*5;
const bra=l=>{let m,c;if(paso==0){m=[l*(120+f*l*8),-250+l*f*62];c=[l*112,-150]}else if(paso==1){m=[l*70+Math.sin(b*Math.PI)*62,-140-l*f*36];c=[l*118,-196]}else{m=[l*(88+f*22),-352+g*24];c=[l*128,-220]}
miem([[hip*.5+l*34,hy+6],c,m],15,O);elip(m[0],m[1],13,13,V);for(const k of[-1,0,1]){const w=-Math.PI/2+k*.7+l*.25;miem([m,[m[0]+Math.cos(w)*14,m[1]+Math.sin(w)*14],[m[0]+Math.cos(w)*25,m[1]+Math.sin(w)*25]],8,V)}};
bra(-1);
// cuerpo
x.fillStyle=V;x.beginPath();x.moveTo(hip*.5-40,hy);x.bezierCurveTo(hip-66,-130,hip-52,-80,hip,-78);x.bezierCurveTo(hip+52,-80,hip+66,-130,hip*.5+40,hy);x.closePath();x.fill();elip(hip*.9,-122,30,32,'#c8f59a');bra(1);
// cabeza
const hx=-hip*.7,ky=-272+g*9;x.save();x.translate(hx,ky);x.rotate(-f*.13);
for(const l of[-1,1]){const a=[l*56+f*12,-112-g*8];miem([[l*28,-60],[l*36,-96],a],7,O);elip(a[0],a[1],11,11,'#ffd166')}
x.fillStyle=V;x.beginPath();x.moveTo(0,62);x.bezierCurveTo(-52,60,-98,8,-88,-34);x.bezierCurveTo(-76,-88,76,-88,88,-34);x.bezierCurveTo(98,8,52,60,0,62);x.fill();elip(-34,-58,20,8,'#b6f58c');
const par=(b%7)>6.75;for(const l of[-1,1]){x.save();x.translate(l*38,-10);x.rotate(l*-.28);if(par){x.strokeStyle='#17301a';x.lineWidth=6;x.beginPath();x.moveTo(-22,0);x.quadraticCurveTo(0,12,22,0);x.stroke()}else{elip(0,0,27,33,'#14202b');elip(-8,-12,9,10,'#fff');elip(9,12,5,5,'#ffffffb0')}x.restore();elip(l*62,28,13,7,'#ff9f8a99')}
x.fillStyle='#17301a';x.beginPath();x.moveTo(-24,30);x.quadraticCurveTo(0,38,24,30);x.quadraticCurveTo(16,56,0,56);x.quadraticCurveTo(-16,56,-24,30);x.fill();elip(0,50,10,5,'#ff7d7d');x.restore();x.restore()}
function focos(t){const b=t*BPM/60;x.save();x.globalCompositeOperation='lighter';['#ff5a8a','#4dd6ff','#ffd166','#9d7bff'].forEach((c,i)=>{const a=Math.sin(b*.4+i*1.6)*.5,o=W*(.14+.24*i),Y=H*.84;const g=x.createLinearGradient(o,0,CX+a*W*.4,Y);g.addColorStop(0,c+'66');g.addColorStop(1,c+'00');x.fillStyle=g;x.beginPath();x.moveTo(o-6,-10);x.lineTo(o+6,-10);x.lineTo(CX+a*W*.4+U*.13,Y);x.lineTo(CX+a*W*.4-U*.13,Y);x.fill()});x.restore();
for(let i=0;i<46;i++){const v=est[i],y=((v[1]+t*(.05+v[2]*.07))%1)*H,a=v[0]*W+Math.sin(t*2+i)*14;x.save();x.translate(a,y);x.rotate(t*2+i);x.fillStyle=['#ff5a8a','#4dd6ff','#ffd166','#9d7bff'][i%4];x.fillRect(-4,-2,9,5);x.restore()}}
function capas(t){const m=[[.5,4.6,'Se ha detectado una señal de origen desconocido.'],[5,8.6,'Objetos no identificados se acercan al planeta.'],[9,12.6,'Han venido a poner orden.'],[13.2,17,'No era una visita de cortesía.']].find(m=>t>m[0]&&t<m[1]);
if(m&&$('aviso').textContent!=m[2])$('aviso').textContent=m[2];$('aviso').classList.toggle('on',!!m);$('fin').classList.toggle('on',t>T4+.6);$('bal').classList.toggle('on',t>T4+9);$('bot').classList.toggle('on',t>T4+2)}
const MAX=0;
function dibuja(t){cielo(t);const tie=t>17&&t<T3+1.2?(t-17)*1.6:0;x.save();if(tie&&!calma)x.translate(Math.sin(t*47)*tie,Math.cos(t*39)*tie);
if(t<T3){planeta(t);const gl=x.createRadialGradient(CX,CY,R*.96,CX,CY,R*1.22),q=su((t-14)/6);gl.addColorStop(0,q>.4?'rgba(255,120,50,.55)':'rgba(110,180,255,.42)');gl.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gl;x.beginPath();x.arc(CX,CY,R*1.22,0,7);x.fill();x.drawImage(sph,CX-R,CY-R,R*2,R*2);
if(t<5)for(let i=0;i<4;i++){const p=(t*.45+i/4)%1;x.strokeStyle=`rgba(255,209,102,${(1-p)*.7*su(t)})`;x.lineWidth=2.5;x.beginPath();x.arc(W*.86,H*.14,p*U*.75,0,7);x.stroke()}}
trozos(t);
const ida=su((t-T3-1)/3),mt=1-Math.pow(1-lim((t-8.5)/4),3);
if(t<T4+1){const my=mix(-H*.3,CY-R*1.18,mt)-ida*H*.6;
if(t>17.2&&t<T3){const c=su((t-17.2)/1.2);rayo(CX,my+R*.13,CX,CY-R*.1,R*.09*c*(1+.12*Math.sin(t*30)),c)}
flo.forEach((f,i)=>{if(t<f.r)return;let[a,b]=pos(f,t);b-=ida*H*1.1;if(t<T3)for(const p of imp)if(p.t<t&&t<p.t+.5&&imp.indexOf(p)%14==i)rayo(a,b+10,CX+p.a*R,CY+p.b*R,4,1-(t-p.t)*2);nave(a,b,f.s*U/900,t,0)});
if(t>8.5)nave(CX,my,R/95,t,1)}
x.restore();
const fl=t>T3-.5&&t<T3+2.2?(t<T3?su((t-T3+.5)*2):1-su((t-T3)/2.2)):0;if(fl){x.fillStyle=`rgba(255,238,205,${fl*(calma?.4:.9)})`;x.fillRect(0,0,W,H)}
if(t>T4){const e=su((t-T4)/1);x.globalAlpha=e;focos(t);x.globalAlpha=1;x.save();x.translate(0,(1-e)*H*.6);alien(t);x.restore()}capas(t)}
const calma=matchMedia('(prefers-reduced-motion:reduce)').matches;
// sonido sintetizado
// dentro de la partida se usa el sonido de la television, que ya esta desbloqueado: un marco nuevo no puede sonar sin que lo toquen
let deLaTele=null;try{deLaTele=parent!==window&&parent.__audio||null}catch(e){}
let ac,vol,mudo=false,prox=0,hechos={};
function nota(f,t,d,tipo,g,f2){const o=ac.createOscillator(),a=ac.createGain();o.type=tipo;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(g,t+.012);a.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(a).connect(vol);o.start(t);o.stop(t+d+.02)}
function ruido(t,d,g,fr){const b=ac.createBuffer(1,ac.sampleRate*d,ac.sampleRate),q=b.getChannelData(0);for(let i=0;i<q.length;i++)q[i]=(Math.random()*2-1)*Math.pow(1-i/q.length,2);const s=ac.createBufferSource(),f=ac.createBiquadFilter(),a=ac.createGain();s.buffer=b;f.type=fr>3000?'highpass':'lowpass';f.frequency.value=fr;a.gain.value=g;s.connect(f).connect(a).connect(vol);s.start(t)}
const una=(k,t,q,f)=>{if(t>=q&&!hechos[k]){hechos[k]=1;f(ac.currentTime)}};
const MEL=[69,0,72,69,0,76,74,72,67,0,71,67,0,74,72,71],BAJ=[45,45,43,43],hz=m=>440*Math.pow(2,(m-69)/12);
function sal(){vol=ac.createGain();vol.connect(ac.destination);vol.gain.value=mudo?0:.9}
for(const e of['pointerdown','keydown'])addEventListener(e,()=>{if(!ac||ac.state=='running')return;if(ac==deLaTele)try{ac=new(window.AudioContext||webkitAudioContext)();sal()}catch(e){ac=deLaTele}Promise.resolve(ac.resume()).catch(()=>{})},true);
addEventListener('pagehide',()=>{if(vol)vol.disconnect()});
function suena(t){if(!ac)return;if(ac.state!='running'){if(t>T4)prox=Math.ceil((t-T4)/(60/BPM/2));return}for(let i=0;i<4;i++)una('s'+i,t,.5+i*1.1,n=>{nota(880,n,.25,'sine',.18);nota(1320,n+.18,.3,'sine',.12)});
una('z',t,5,n=>nota(55,n,8,'sawtooth',.12,110));una('m',t,8.8,n=>nota(40,n,4,'square',.12,70));
imp.forEach((p,i)=>una('i'+i,t,p.t,n=>{nota(1400,n,.3,'sawtooth',.09,120);ruido(n+.12,.9,.5,420)}));una('r',t,17.2,n=>nota(90,n,3.8,'sawtooth',.2,900));una('b',t,T3,n=>{ruido(n,3.5,1,260);nota(110,n,2.5,'sine',.6,25)});
if(t>T4){const c=60/BPM/2,k=Math.floor((t-T4)/c);while(prox<=k+1){const n=ac.currentTime+Math.max(0,T4+prox*c-t),i=prox%16;if(i%2==0)nota(130,n,.16,'sine',.5,45);else ruido(n,.05,.16,6000);if(i%4==2)ruido(n,.14,.3,1800);nota(hz(BAJ[(prox>>3)%4]+(i%2?12:0)),n,c*.8,'triangle',.24);if(MEL[i])nota(hz(MEL[i]),n,c*.85,'square',.07);prox++}}}
try{mudo=!!deLaTele&&localStorage.getItem('iwg-mudo')=='1'}catch(e){}if(mudo)$('son').textContent='Poner sonido';
let t0=null,fijo=null;
function bucle(){const t=fijo??(t0==null?0:(performance.now()-t0)/1000);dibuja(t);if(t0!=null)suena(t);if(fijo==null)requestAnimationFrame(bucle)}
function empieza(){$('ini').hidden=true;hechos={};prox=0;try{ac=ac||deLaTele||new(window.AudioContext||webkitAudioContext)();if(ac.state!='running')Promise.resolve(ac.resume()).catch(()=>{});if(!vol)sal()}catch(e){ac=null}t0=performance.now()}
$('go').onclick=$('otra').onclick=empieza;$('son').onclick=()=>{mudo=!mudo;if(vol)vol.gain.value=mudo?0:.9;$('son').textContent=mudo?'Poner sonido':'Quitar sonido'};
window.ver=t=>{fijo=t;$('ini').hidden=true;dibuja(t)};
bucle();

// Los datos de la partida llegan en la direccion; la escena empieza sola.
(()=>{let d=[];try{d=JSON.parse(decodeURIComponent(location.hash.slice(1)))}catch(e){}const n=x=>x?(x*100000).toLocaleString('es-ES'):'0',t=document.getElementById('tabla');t.innerHTML='<caption>El coste de la guerra</caption><tr><th>País</th><th>Soldados</th><th>Civiles</th><th>Hambruna</th></tr>';for(const f of d.slice(0,6)){const r=t.insertRow();[String(f[0]),n(+f[1]),n(+f[2]),+f[3]+' %'].forEach(x=>r.insertCell().textContent=x)}if(d.length)setTimeout(()=>document.getElementById('go').click(),300)})();
