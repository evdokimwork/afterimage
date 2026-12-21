/* AFTERIMAGE heat typography: affine x-only glyph widening, stationary y-axis.
   Fine texture restricted to heated glyphs; no animation/video assets and no catalogue requests. */
(()=>{
'use strict';
const host=document.getElementById('ai-splash');
if(!host)return;
const logo=host.querySelector('.ai-logo'),ring=host.querySelector('.ai-dots'),close=host.querySelector('.ai-preview-close');
const word=[...'AFTERIMAGE.'], expansion=[1.3,1.45,1.3,1.5,1.35,2.7,1.23,1.28,1.3,1.5,.20];
const cycle=10000, bootCycle=2900, motion=matchMedia('(prefers-reduced-motion: reduce)');
let frame=0,fadeTimer=0,readyTimer=0,visible=true,isPreview=false,closing=false,start=performance.now(),last=0,metrics=null,onDone=null;
const palette=['#ffd299','#ffb56a','#ff9650','#ff793f','#ffb065','#ffd79c','#a5eaff','#79d9ff','#48baff','#4c9fff','#6abfff','#b3edff'];
for(let i=0;i<12;i++){
 const dot=document.createElement('i'),th=i*Math.PI/6-Math.PI/2;
 dot.style.cssText=`--x:${50+39*Math.cos(th)}%;--y:${50+39*Math.sin(th)}%;--c:${palette[i]};--d:${(i-12)*.1375}s`;
 ring.appendChild(dot);
}
const letters=word.map(ch=>{const el=document.createElement('span');el.className='ai-letter';el.textContent=ch;el.setAttribute('aria-hidden','true');logo.appendChild(el);return el});
// Backward compatible interpolation: monotonic smoothstep between slow movement milestones.
const pos=[[0,-1.3],[.16,1.3],[.34,4.2],[.45,5.8],[.61,6.12],[.77,8.5],[.89,10.6],[1,12]];
const amp=[[0,0],[.075,.32],[.2,.88],[.4,1],[.59,1],[.78,.85],[.9,.18],[1,0]];
function smooth(seq,t){let j=1;while(j<seq.length-1&&t>seq[j][0])j++;const [a,x]=seq[j-1],[b,y]=seq[j];let u=Math.max(0,Math.min(1,(t-a)/(b-a)));u=u*u*(3-2*u);return x+(y-x)*u}
function measure(){
 if(host.hidden)return;
 const width=logo.clientWidth;if(!width)return;
 const widths=letters.map(el=>el.offsetWidth);
 // No canvas filter/WebGL dependency. The font may arrive after first paint; remeasure then.
 if(widths.some(w=>w<=0))return;
 const tracking=Math.max(.6,parseFloat(getComputedStyle(logo).fontSize)*.018);
 metrics={width,widths,tracking};logo.classList.add('ai-glyph-ready');
}
function draw(ms){
 if(!metrics)measure();if(!metrics)return;
 const t=motion.matches?0:((ms%cycle)+cycle)%cycle/cycle;
 const c=smooth(pos,t),a=smooth(amp,t);
 const w=metrics.widths,track=metrics.tracking;
 const heat=word.map((_,i)=>Math.exp(-.5*Math.pow((i-c)/.78,2))*a);
 const cell=w.map((v,i)=>(v+track)*(1+heat[i]*expansion[i]));
 const ratio=metrics.width/cell.reduce((s,n)=>s+n,0);
 let x=0;
 for(let i=0;i<letters.length;i++){
  const h=heat[i],el=letters[i],scale=cell[i]/(w[i]+track)*ratio;
  el.style.transform=`translate3d(${(x+track*scale*.5).toFixed(2)}px,-50%,0) scaleX(${scale.toFixed(4)})`;
  // Orange incandescence with a cold blue optical fringe, no positional y wobble.
  const e=Math.min(1,h*1.35);
  el.style.setProperty('--heat-grain',(e*.25).toFixed(3));
  el.style.color=`rgb(255,${Math.round(250-39*e)},${Math.round(246-127*e)})`;
  el.style.textShadow=`-.7px 0 ${1.4+e*1.7}px rgba(113,225,255,${.10+.82*e}),.7px 0 ${1.6+e*2.7}px rgba(255,172,78,${.1+.92*e}),0 0 ${4+e*6}px rgba(255,91,15,${.04+.95*e}),0 0 ${8+e*12}px rgba(16,155,255,${.08+.94*e}),0 0 ${13+e*16}px rgba(52,192,255,${.025+.32*e})`;
  x+=cell[i]*ratio;
 }
}
function cancel(){if(frame)cancelAnimationFrame(frame);frame=0}
function tick(now){
 frame=0;if(!visible||host.hidden)return;
 if(isPreview&&now-start>=cycle){finish();return}
 if(now-last>=32){last=now;draw((now-start)*(isPreview?1:cycle/bootCycle))}
 if(!document.hidden&&!motion.matches)frame=requestAnimationFrame(tick);
}
function run(){cancel();if(!visible||host.hidden)return;metrics=null;measure();draw((performance.now()-start)*(isPreview?1:cycle/bootCycle));if(!document.hidden&&!motion.matches)frame=requestAnimationFrame(tick)}
function finish(){
 if(host.hidden||closing)return;
 closing=true;clearTimeout(window.aiSplashGuard);clearTimeout(fadeTimer);clearTimeout(readyTimer);readyTimer=0;cancel();visible=false;
 document.documentElement.classList.remove('ai-splash-active');host.classList.add('ai-fade');host.setAttribute('aria-hidden','true');close.hidden=true;
 const cb=onDone;onDone=null;
 const hide=()=>{host.hidden=true;delete host.dataset.preview;host.classList.remove('ai-fade');closing=false;isPreview=false;if(cb)cb()};
 if(motion.matches)hide();else fadeTimer=setTimeout(hide,460);
}
function ready(){
 if(isPreview)return;
 if(host.hidden||closing)return;
 // Branded intro: one visible pass even when startup is nearly instant.
 if(readyTimer)return;
 const remaining=Math.max(0,bootCycle-(performance.now()-start));
 if(remaining>0){readyTimer=setTimeout(()=>{readyTimer=0;if(!isPreview)finish()},remaining)}else finish();
}
function preview(cb){
 clearTimeout(window.aiSplashGuard);clearTimeout(fadeTimer);clearTimeout(readyTimer);readyTimer=0;cancel();
 document.documentElement.classList.add('ai-splash-active');closing=false;onDone=typeof cb==='function'?cb:null;host.hidden=false;host.dataset.preview='1';host.classList.remove('ai-fade');host.removeAttribute('aria-hidden');host.setAttribute('aria-label','Предпросмотр заставки AFTERIMAGE');close.hidden=false;
 visible=true;isPreview=true;start=performance.now();last=0;run();close.focus({preventScroll:true});
 if(motion.matches)fadeTimer=setTimeout(finish,cycle);
}
close.addEventListener('click',finish);
document.addEventListener('keydown',e=>{if(isPreview&&e.key==='Escape'){e.preventDefault();finish()}});
window.addEventListener('resize',()=>{if(visible)run()},{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();else if(visible)run()});
window.addEventListener('pagehide',()=>{cancel();clearTimeout(readyTimer);readyTimer=0;document.documentElement.classList.remove('ai-splash-active');if(!host.hidden){clearTimeout(fadeTimer);host.hidden=true;visible=false;isPreview=false;onDone=null;delete host.dataset.preview}});
if(document.fonts){document.fonts.load('700 36px AfterimageSplash').then(()=>{if(visible)run()}).catch(()=>{})}
window.AfterimageSplash={ready,preview};run();
})();
