const $=q=>document.querySelector(q);
let walk=null,loading=false;
const canvas=$('#bwalk-canvas');
function status(msg){$('#bwalk-status').textContent=msg;}
async function enter(ev){
 ev?.preventDefault();
 $('#shelf-walk').scrollIntoView();
 if(walk){canvas.focus({preventScroll:true});walk.draw();return;}
 if(loading)return;loading=true;status('دارم قفسه‌ها رو آماده می‌کنم…');
 try{
  const {initWalk}=await import('./bargchen-floor.js');
  const bridge=window.bargchenShelfWalk;
  walk=initWalk(canvas,{pick:bridge.details,location:value=>$('#bwalk-loc').textContent=value,availability:status});
  // Start close enough to recognize the products on the front shelf.
  walk.setProducts(bridge.products());canvas.hidden=false;
  $('#bwalk-cover').hidden=true;$('#bwalk-hud').hidden=false;$('#bwalk-controls').hidden=false;
  walk.station('rear');walk.draw();canvas.focus({preventScroll:true});
  status('برای دیدن قیمت و گزینهٔ افزودن به سبد، روی بستهٔ کالا بزن.');
 }catch{
  status('نمای سه‌بعدی در این مرورگر در دسترس نیست. از فهرست کالاها خرید کن.');
 }
 finally{loading=false;}
}
$('#bwalk-hero-cta')?.addEventListener('click',enter);
$('#bwalk-enter')?.addEventListener('click',enter);
$('#bwalk-controls')?.addEventListener('click',ev=>{
 const b=ev.target.closest('button');
 if(!b||!walk)return;
 if(b.dataset.direction)walk.move(b.dataset.direction);
 if(b.dataset.station)walk.station(b.dataset.station);
});
