import { createBargchenViewer } from './bargchen-forma.js?v=3';

const carousel=document.querySelector('#bc-carousel');
if(carousel){
 const slides=[...carousel.querySelectorAll('.bc-slide')];
 const dots=[...carousel.querySelectorAll('[data-bc-dot]')];
 const status=carousel.querySelector('.bc-carousel-status');
 const nav=carousel.querySelector('.bc-carousel-nav');
 const viewport=carousel.querySelector('.bc-carousel-viewport');
 let current=0,touch=null,engine=null,shown=null,seen=false,manualPause=false,failed=false,started=false;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const control=carousel.querySelector('.bc-motion-control'),toggle=control.querySelector('button');
 const palette={headphones:0x537a69,lamp:0xd9c38b,glasses:0x98633e,speaker:0x31667a,mug:0xf0cd98,bag:0xbb7d4d,clock:0x9b694c,bangle:0xd0a551};
 const canvasHost=document.createElement('div');canvasHost.className='bc-slide-mesh';
 function paint(){
  if(!engine||failed)return;
  const slide=slides[current],area=slide.querySelector('.bc-slide-visual');
  const model=area.querySelector('img').getAttribute('src').match(/bargchen-item-([a-z]+)\.webp/)?.[1];
  if(!model||!palette[model])return;
  if(shown!==slide){shown?.classList.remove('bc-motion-ready');area.append(canvasHost);engine.style(palette[model],false);engine.select(model);shown=slide;}
  engine.sizing();
  canvasHost.setAttribute('aria-label','مدل سه‌بعدی '+slide.getAttribute('aria-label')+'؛ برای چرخاندن از کلیدهای جهت استفاده کنید');
 }
 function animation(){
  engine?.move(seen&&!manualPause&&!reduce.matches&&!document.hidden&&!failed);
  control.hidden=!engine||reduce.matches||failed;
  toggle.setAttribute('aria-pressed',String(manualPause));
  const label=manualPause?'ادامهٔ حرکت محصولات':'توقف حرکت محصولات';
  toggle.setAttribute('aria-label',label);toggle.title=label;toggle.textContent=manualPause?'▶':'Ⅱ';
 }
 function fallback(){failed=true;shown?.classList.remove('bc-motion-ready');canvasHost.remove();animation();}
 async function boot(){
  if(started)return;started=true;
  try{
   const T=await import('./bargchen-three-0.169.0.min.js');
   slides[current].querySelector('.bc-slide-visual').append(canvasHost);
   engine=createBargchenViewer(T,{stage:carousel,canvasHost,showcase:true,showFallback:fallback,onFrame:()=>shown?.classList.add('bc-motion-ready')});
   paint();animation();
  }catch{fallback();}
 }
 toggle.addEventListener('click',()=>{manualPause=!manualPause;animation();});
 reduce.addEventListener?.('change',animation);
 document.addEventListener('visibilitychange',animation);
 if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{seen=e.isIntersecting;if(seen)boot();animation();},{threshold:.08}).observe(carousel);
 else {seen=true;boot();}

 function show(index){
  current=(index+slides.length)%slides.length;
  slides.forEach((s,i)=>s.hidden=i!==current);
  dots.forEach((d,i)=>i===current?d.setAttribute('aria-current','true'):d.removeAttribute('aria-current'));
  status.textContent=slides[current].getAttribute('aria-label')||'';
  paint();
 }
 if(slides.length>1&&dots.length===slides.length){
  nav.hidden=false;
  carousel.querySelector('[data-bc-prev]').addEventListener('click',()=>show(current-1));
  carousel.querySelector('[data-bc-next]').addEventListener('click',()=>show(current+1));
  dots.forEach((d,i)=>d.addEventListener('click',()=>show(i)));
  nav.addEventListener('keydown',e=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
   e.preventDefault();
   show(e.key==='Home'?0:e.key==='End'?slides.length-1:current+(e.key==='ArrowLeft'?1:-1));
   if(e.target.matches('[data-bc-dot]'))dots[current].focus();
  });
  viewport.addEventListener('pointerdown',e=>{
   if(e.pointerType==='touch'&&e.isPrimary&&!e.target.closest('a,button'))touch={id:e.pointerId,x:e.clientX,y:e.clientY};
  },{passive:true});
  viewport.addEventListener('pointerup',e=>{
   if(touch?.id!==e.pointerId)return;
   const dx=e.clientX-touch.x,dy=e.clientY-touch.y;touch=null;
   if(Math.abs(dx)>=55&&Math.abs(dx)>Math.abs(dy)*1.3)show(current+(dx<0?1:-1));
  },{passive:true});
  viewport.addEventListener('pointercancel',()=>touch=null,{passive:true});
 }
}
