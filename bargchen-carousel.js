const carousel=document.querySelector('#bc-carousel');
if(carousel){
 const slides=[...carousel.querySelectorAll('.bc-slide')];
 const dots=[...carousel.querySelectorAll('[data-bc-dot]')];
 const status=carousel.querySelector('.bc-carousel-count');
 const nav=carousel.querySelector('.bc-carousel-nav');
 const viewport=carousel.querySelector('.bc-carousel-viewport');
 let current=0,touch=null;
 const fa=new Intl.NumberFormat('fa-IR');
 function show(index){
  current=(index+slides.length)%slides.length;
  slides.forEach((s,i)=>s.hidden=i!==current);
  dots.forEach((d,i)=>i===current?d.setAttribute('aria-current','true'):d.removeAttribute('aria-current'));
  status.textContent=fa.format(current+1)+' از '+fa.format(slides.length);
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
