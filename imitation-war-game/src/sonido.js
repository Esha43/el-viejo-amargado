// Sonidos hechos con el propio navegador, sin archivos. Un navegador no deja sonar una pagina hasta que se toca o se pulsa una tecla en ella.
let au=null,sal=null,rui=null,mudo=false,aviso=()=>{};
// Jugando sin television, las dos paginas van en el mismo movil y comparten el sonido, que solo se activa al tocar
let madre=null;try{madre=parent!==window&&parent.__local?parent.__audio||null:null}catch(e){}if(madre)addEventListener('storage',e=>{if(e.key=='iwg-mudo')mudo=e.newValue=='1'});
try{mudo=localStorage.getItem('iwg-mudo')=='1'}catch(e){}
function crea(){if(au)return au;const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;try{au=madre||new C();sal=au.createGain();sal.gain.value=.9;const c=au.createDynamicsCompressor();sal.connect(c);c.connect(au.destination);const n=au.sampleRate,b=au.createBuffer(1,n,n),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;rui=b;window.__audio=au;if(!madre)au.onstatechange=()=>aviso()}catch(e){au=null}return au}
export const haySonido=()=>!!au&&au.state=='running',callado=()=>mudo;
export const alCambiar=f=>aviso=f;
export function silenciar(v){mudo=v;try{localStorage.setItem('iwg-mudo',v?'1':'0')}catch(e){}aviso()}
/** Hay que llamarla dentro de un toque o de una tecla. */
export function despertar(){const a=crea();if(a&&a.state!='running'){const p=a.resume();return p&&p.then?p.then(()=>1,()=>0):Promise.resolve(1)}return Promise.resolve(!!a)}
crea();for(const t of['pointerdown','pointerup','keydown','touchend','click'])addEventListener(t,()=>{if(!haySonido())despertar()},true);
const T=(f,t,d,v=.2,tipo='triangle',f2=f)=>{const o=au.createOscillator(),g=au.createGain(),a=au.currentTime+t;o.type=tipo;o.frequency.setValueAtTime(f,a);if(f2!=f)o.frequency.exponentialRampToValueAtTime(f2,a+d);g.gain.setValueAtTime(.0001,a);g.gain.linearRampToValueAtTime(v,a+.012);g.gain.exponentialRampToValueAtTime(.0001,a+d);o.connect(g);g.connect(sal);o.start(a);o.stop(a+d+.02)};
const R=(t,d,v,f,f2=f)=>{const s=au.createBufferSource(),q=au.createBiquadFilter(),g=au.createGain(),a=au.currentTime+t;s.buffer=rui;s.loop=true;q.type='lowpass';q.frequency.setValueAtTime(f,a);q.frequency.exponentialRampToValueAtTime(f2,a+d);g.gain.setValueAtTime(v,a);g.gain.exponentialRampToValueAtTime(.0001,a+d);s.connect(q);q.connect(g);g.connect(sal);s.start(a);s.stop(a+d)};
const bombo=(t,v=.5)=>T(120,t,.3,v,'sine',45),caja=(t,v=.16)=>R(t,.09,v,5200,2500),bum=(t,v=.6)=>{R(t,.9,v,1500,90);T(90,t,.6,v,'sine',32)};
const S={toque:()=>T(620,0,.07,.12),orden:()=>{T(523,0,.1,.18);T(784,.08,.16,.18)},listo:()=>[523,659,784].forEach((f,i)=>T(f,i*.08,.2,.18)),mal:()=>T(196,0,.22,.16,'sawtooth',150),
 mensaje:()=>{T(988,0,.14,.18);T(1319,.13,.3,.18)},ronda:()=>{[[392,0],[392,.16],[523,.32],[659,.5]].forEach(([f,t])=>{T(f,t,.34,.16,'sawtooth');T(f/2,t,.34,.14)});bombo(0);bombo(.5)},
 comercio:()=>{for(let i=0;i<7;i++)T(1500+(i*37%5)*210,i*.09,.16,.11,'triangle')},obras:()=>{for(let i=0;i<5;i++){T(i%2?880:720,i*.26,.09,.16,'square',i%2?700:560);R(i*.26,.05,.2,3500)}},
 marcha:()=>{for(let i=0;i<8;i++){bombo(i*.42,.45);caja(i*.42+.21);caja(i*.42+.315,.1)}},bomba:()=>bum(0),batalla:()=>[0,.32,.55,.95,1.3,1.75].forEach((t,i)=>bum(t,.35+(i%3)*.12)),misil:()=>{R(0,1.4,.2,700,4200);bum(2.4,.7)},
 conquista:()=>[523,659,784,1047].forEach((f,i)=>{T(f,i*.12,.34,.16,'sawtooth');T(f/2,i*.12,.34,.12)}),derrota:()=>[392,349,311,262].forEach((f,i)=>T(f,i*.2,.4,.18)),balance:()=>[440,554,659].forEach((f,i)=>T(f,i*.13,.5,.15)),
 hambre:()=>[0,.8].forEach(t=>{T(196,t,1.3,.26,'sine');T(294,t,.9,.1,'sine')}),alarma:()=>[0,.25,.5].forEach(t=>T(880,t,.18,.2,'square')),tic:()=>T(1200,0,.04,.12,'square'),victoria:()=>{[523,523,523,698,880,784,698,880,1047].forEach((f,i)=>{T(f,i*.19,.36,.17,'sawtooth');T(f/2,i*.19,.36,.13)});bombo(0);bombo(.57);bombo(1.5)},probar:()=>S.orden()};
/** Si la pagina todavia no puede sonar, el sonido se pierde: no se guarda para despues. */
export function suena(k){if(mudo||!S[k])return;const ya=()=>{try{S[k]()}catch(e){}};if(haySonido())return ya();const u=navigator.userActivation;if(u&&u.isActive)despertar().then(ok=>ok&&haySonido()&&ya())}
