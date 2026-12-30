// Banderas de los paises y dibujos de las tropas: los mismos trazos sirven para el lienzo y para la pagina
const B='#fffaf0';
/** Cada bandera mide 24 x 16: [color, trazo]. */
export const BAN=[
 [['#c63f4d','M0 0H24V16H0Z'],[B,'M0 16V12L18 0H24V4L6 16Z']],
 [['#e0a02a','M0 0H24V16H0Z'],['#5b3a06','M12 3a5 5 0 1 0 .01 0Z'],['#ffe9a8','M12 5.4a2.6 2.6 0 1 0 .01 0Z']],
 [['#3f8f5a','M0 0H24V16H0Z'],[B,'M0 6H24V10H0Z'],['#1d5534','M0 0L9 8L0 16Z']],
 [['#7b57a6','M0 0H24V16H0Z'],['#ffe07a','M12 2.2L13.6 6.3L18 6.5L14.6 9.2L15.7 13.4L12 11L8.3 13.4L9.4 9.2L6 6.5L10.4 6.3Z']],
 [['#d96f35','M0 0H24V16H0Z'],[B,'M8 0H16V16H8Z'],['#8a3a10','M12 4L15 8L12 12L9 8Z']],
 [['#2f5590','M0 0H24V16H0Z'],['#9fd0ea','M0 9Q3 6 6 9T12 9T18 9T24 9V12Q21 15 18 12T12 12T6 12T0 12Z'],[B,'M12 1.8a2.4 2.4 0 1 0 .01 0Z']]];
/** Tropas en una caja de 24 x 24 centrada en el cero: [1 = cuerpo, 0 = detalle, trazo]. */
export const UNI={
 inf:[[1,'M-4.4-6.4a4 4.4 0 0 1 8 0l1 1.4H-5.4ZM-3-4.2H2.2V-3a2.6 2.6 0 0 1-5.2 0ZM-5.4-.2H4.4L5.8 4.6L3.6 5.2L3.4 11H.4L-.5 6.4L-1.4 11H-4.4L-4.6 5.2L-6.8 4.6Z'],[1,'M6.6-9H8.2V4.6H9V7.4H5.8V4.6H6.6Z']],
 art:[[1,'M-7.5 1.5L7.6-9.4L10-6.2L-5 4.8Z'],[1,'M-1 3.2L-11.5 9.4L-10.6 11L1 6.6Z'],[1,'M1 0a5.6 5.6 0 1 0 .01 0Z'],[0,'M1 3a2.6 2.6 0 1 0 .01 0Z']],
 tan:[[1,'M-5.5-6.5H3L5-2.4H-7Z'],[1,'M3.4-5.8H12V-3.8H3.4Z'],[1,'M-11-2H9.6L11.5 1.6H-11.8Z'],[1,'M-9.4 2.4H8.8a3.4 3.4 0 0 1 0 6.8H-9.4a3.4 3.4 0 0 1 0-6.8Z'],[0,'M-8.6 4.2a1.6 1.6 0 1 0 .01 0ZM-2.8 4.2a1.6 1.6 0 1 0 .01 0ZM3 4.2a1.6 1.6 0 1 0 .01 0ZM8.2 4.2a1.6 1.6 0 1 0 .01 0Z']],
 dro:[[1,'M-12-5H-3.4V-3.4H-12ZM3.4-5H12V-3.4H3.4Z'],[1,'M-8.5-4H-6.9V0H-8.5ZM6.9-4H8.5V0H6.9Z'],[1,'M-9-.6H9L5 4.6H-5Z'],[1,'M-5 4.6L-7.4 8.4H-5.6L-3 4.6ZM5 4.6L7.4 8.4H5.6L3 4.6Z'],[0,'M0 .4a1.6 1.6 0 1 0 .01 0Z']],
 bar:[[1,'M-12 2H12L8.4 9H-9.4Z'],[1,'M-7-2.6H3.6V1.4H-7Z'],[1,'M-4.6-6.6H.6V-3H-4.6Z'],[1,'M-2.6-11H-1.2V-6H-2.6Z'],[1,'M4.6-1H10.6V.4H4.6Z'],[0,'M-5.4-1.4H-3.8V.2H-5.4ZM-2.4-1.4H-.8V.2H-2.4ZM.6-1.4H2.2V.2H.6Z']],
 avi:[[1,'M0-11.5Q1.8-9 1.9-5L11.5 2V4.6L1.9 1.8L1.4 7.2L4.4 9.6V11.4L0 10.2L-4.4 11.4V9.6L-1.4 7.2L-1.9 1.8L-11.5 4.6V2L-1.9-5Q-1.8-9 0-11.5Z']],
 sub:[[1,'M-12 4Q-12-.4-6-.4H6Q12-.4 12 3.6T6 7.6H-6Q-12 7.6-12 4Z'],[1,'M-3 0L-2-4.6H2.6L3.6 0Z'],[1,'M.4-9H1.8V-4H.4ZM.4-9H4V-7.6H.4Z'],[0,'M-6 2.2a1.3 1.3 0 1 0 .01 0ZM-1 2.2a1.3 1.3 0 1 0 .01 0ZM4 2.2a1.3 1.3 0 1 0 .01 0Z']],
 mis:[[1,'M0-12Q3.4-8 3.4-4V4.6L6.6 8.6V10.6H-6.6V8.6L-3.4 4.6V-4Q-3.4-8 0-12Z'],[0,'M-3.4-2.4H3.4V-.8H-3.4Z']]};
export const ORDEN=['inf','tan','art','dro','avi','bar','sub','mis'];
export const banSvg=(i,c='')=>i<0?'':`<svg class="ban ${c}" viewBox="0 0 24 16" aria-hidden="true">${BAN[i].map(([k,d])=>`<path fill="${k}" d="${d}"/>`).join('')}</svg>`;
export const uniSvg=(k,c='currentColor',f='#fffaf0')=>`<svg class="uni" viewBox="-13 -13 26 26" aria-hidden="true">${UNI[k].map(([q,d])=>`<path fill="${q?c:f}" d="${d}"/>`).join('')}</svg>`;
let PB=null,PU=null;const hace=()=>{PB=BAN.map(b=>b.map(([c,d])=>[c,new Path2D(d)]));PU={};for(const k in UNI)PU[k]=UNI[k].map(([q,d])=>[q,new Path2D(d)])};
/** Bandera centrada en X,Y; e es la escala. */
export function bandera(x,i,X,Y,e){if(!PB)hace();x.save();x.translate(X,Y);x.scale(e,e);x.translate(-12,-8);x.fillStyle='#17242b';x.fillRect(-1.4,-1.4,26.8,18.8);x.fillStyle='#fffaf0';x.fillRect(-.7,-.7,25.4,17.4);for(const[c,p]of PB[i]){x.fillStyle=c;x.fill(p)}x.restore()}
export function dibujo(x,k,X,Y,e,c,f){if(!PU)hace();x.save();x.translate(X,Y);x.scale(e,e);for(const[q,p]of PU[k]){x.fillStyle=q?c:f;x.fill(p)}x.restore()}
