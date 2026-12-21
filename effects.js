// AFTERIMAGE 0.9.8. Paint each palette once. Motion stays on composited layers.
(()=>{
'use strict';
const cache=new WeakMap(),grain=.60;
let seed=937;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const noise=document.createElement('canvas');
noise.width=noise.height=180;
const nc=noise.getContext('2d'),im=nc.createImageData(180,180);
for(let i=0;i<im.data.length;i+=4){
 const n=random()+random()-1;
 im.data[i]=im.data[i+1]=im.data[i+2]=n>0?255:0;
 im.data[i+3]=Math.abs(n)*105*grain;
}
nc.putImageData(im,0,0);
function paint(host,kind){
 if(!host)return;
 const color=(key,fallback)=>host.style.getPropertyValue('--'+key).trim()||fallback;
 const a=color('left1','#ff5736'),b=color('left2','#6352ff'),c=color('right1','#167dff');
 const key=[kind,a,b,c].join('|'),old=cache.get(host);
 if(old?.key===key&&old.canvas.parentNode===host)return;
 const canvas=document.createElement('canvas');
 canvas.className='opticalfield field-'+kind;
 canvas.setAttribute('aria-hidden','true');
 const w=540,h=kind==='promo'?300:780,scale=2;
 canvas.width=w*scale;canvas.height=h*scale;
 const ctx=canvas.getContext('2d');
 if(!ctx)return;
 ctx.scale(scale,scale);
 ctx.fillStyle='#09090e';ctx.fillRect(0,0,w,h);
 function glow(x,y,rx,ry,col,alpha,angle=0){
  ctx.save();ctx.translate(w*x,h*y);ctx.rotate(angle);ctx.scale(w*rx,h*ry);
  const g=ctx.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,col);g.addColorStop(1,'transparent');
  ctx.globalAlpha=alpha;ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 if(kind==='duel'){
  glow(0,-.1,.78,.42,a,.84);glow(1,-.04,.68,.38,c,.86);
 }else if(kind==='detail'||kind==='victory'){
  glow(.48,-.1,.99,.74,a,.96);
  glow(.82,.09,.63,.24,b,.84,-.56);
  glow(.25,-.08,.54,.24,b,.94,.33);
  glow(.43,-.14,.42,.23,'#fff2dc',.58);
 }else if(kind==='promo'){
  glow(.86,.43,.69,.97,'#3926da',1);
  glow(.92,.7,.41,.42,'#00cbff',.92,-.75);
  glow(.77,.15,.48,.56,'#ff401d',1,.64);
  glow(.69,.03,.35,.3,'#ffde97',1,.52);
  for(let i=0;i<44;i++){
   let x=w*(.62+random()*.42);
   ctx.beginPath();ctx.moveTo(x-88,-10);ctx.bezierCurveTo(x+90,125,x-110,170,x+100,h+12);
   ctx.strokeStyle=i%3?'#fff5db35':'#9aecff55';ctx.lineWidth=random()*1.45;ctx.stroke();
  }
 }else{
  glow(.88,.16,.74,.3,'#4735fc',.78,-.63);
  glow(.04,-.09,.86,.37,'#6168ff',.9,.45);
  glow(.06,-.12,.52,.33,'#ffd3ec',.84,.32);
  glow(.76,.19,.56,.11,'#22baff',.46,-.72);
 }
 // Draw grain at native backing resolution, not at the coarse logical-canvas resolution.
 // The intensity constant is unchanged. Bake the vertical fade into alpha so even
 // when Safari scrolls/composites the layer there is no rectangular edge.
 ctx.setTransform(1,0,0,1,0,0);
 ctx.globalCompositeOperation='overlay';ctx.fillStyle=ctx.createPattern(noise,'repeat');ctx.fillRect(0,0,canvas.width,canvas.height);
 if(kind!=='promo'){
  ctx.globalCompositeOperation='destination-in';
  const fade=ctx.createLinearGradient(0,0,0,canvas.height);
  fade.addColorStop(0,'#000');fade.addColorStop(kind==='home'?.42:.40,'#000');fade.addColorStop(.76,'#0002');fade.addColorStop(1,'#0000');
  ctx.fillStyle=fade;ctx.fillRect(0,0,canvas.width,canvas.height);
 }
 ctx.globalCompositeOperation='source-over';
 if(old?.canvas.parentNode===host)old.canvas.replaceWith(canvas);else host.prepend(canvas);
 cache.set(host,{key,canvas});
}
function sync(){
 const dialog=document.querySelector('dialog[open]'),arena=document.querySelector('.battle');
 if(dialog){
  if(dialog.matches('.matchinfo,.detailpage')&&!dialog.matches('.loading-detail'))paint(dialog,'detail');
  else if(dialog.matches('.matchsetup'))paint(dialog,'duel');
  return;
 }
 if(arena){
  const shield=arena.querySelector('.victory-shield');
  if(shield){if(shield.matches('.filling'))paint(shield,'victory');return}
  paint(arena,'duel');return;
 }
 paint(document.querySelector('.light'),'home');paint(document.querySelector('.matchhero'),'promo');
}
new MutationObserver(records=>{
 if(records.some(r=>r.type==='childList'||r.target.matches('dialog,.battle,.victory-shield')))sync();
}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','style','open']});
sync();
})();
