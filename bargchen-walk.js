const $=q=>document.querySelector(q);
let walk=null,loading=false,opening=false,fallback=false,current='entrance';
const canvas=$('#bwalk-canvas'), poster=$('#bwalk-poster'), controls=$('#bwalk-controls');
const stations=[['entrance','ورودی'],['left','خانه و دکور'],['rear','منتخب بارچین'],['right','دیجیتال و اکسسوری']];
const groups={left:['lamp','clock','mug'],rear:[],right:['speaker','headphones','bag','bangle','glasses'],entrance:[]};
function status(msg){$('#bwalk-status').textContent=msg;}
function selectStation(n){
 current=n;
 const label=stations.find(([name])=>name===n)?.[1];
 if(!label)return;
 if(fallback){poster.src='/bargchen-hall-'+n+'.webp';$('#bwalk-loc').textContent=label;}
 else{walk?.station(n);}
 controls.querySelectorAll('[data-station]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.station===n)));
 const group=groups[n];
 const bridge=window.bargchenShelfWalk;
 const items=bridge.products().filter(p=>!group.length||group.includes(p.model)).map(p=>{
  const button=document.createElement('button');button.type='button';
  const strong=document.createElement('span');strong.textContent=p.name;
  const price=document.createElement('small');price.textContent=p.price.toLocaleString('fa-IR')+' تومان';
  button.append(strong,price);button.addEventListener('click',()=>bridge.details(p.id));return button;
 });
 $('#bwalk-catalog').replaceChildren(...items);
 $('#bwalk-catalog').hidden=false;
}
function ready(){
 $('#bwalk-cover').hidden=true;$('#bwalk-hud').hidden=false;controls.hidden=false;
 selectStation('entrance');
}
async function enter(){
 $('#shelf-walk').scrollIntoView();
 if(walk){canvas.focus({preventScroll:true});walk.draw();return;}
 if(fallback){controls.querySelector('[data-station]:checked,[data-station][aria-pressed=true]')?.focus({preventScroll:true});return;}
 if(loading)return;loading=true;status('دارم قفسه‌ها رو آماده می‌کنم…');
 try{
  const {initWalk}=await import('./bargchen-floor.js?v=hall-2');
  const bridge=window.bargchenShelfWalk;
  walk=initWalk(canvas,{pick:bridge.details,location:value=>$('#bwalk-loc').textContent=value,availability:status});
  walk.setProducts(bridge.products());canvas.hidden=false;poster.hidden=true;
  ready();walk.draw();canvas.focus({preventScroll:true});
  status('روی بسته یا نام کالا بزن تا جزئیات و گزینهٔ افزودن به سبد باز بشه.');
 }catch{
  walk=null;fallback=true;canvas.hidden=true;poster.hidden=false;
  controls.querySelectorAll('[data-direction]').forEach(b=>b.parentElement.hidden=true);
  ready();
  status('این مرورگر نمای سه‌بعدی رو اجرا نمی‌کنه. می‌تونی نمای هر قفسه رو عوض کنی و از فهرست زیر کالا انتخاب کنی.');
  controls.querySelector('[data-station][aria-pressed=true]')?.focus({preventScroll:true});
 }finally{loading=false;}
}
async function openDoor(ev){
 if(ev.currentTarget.tagName==='A' && (ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey))return;
 ev.preventDefault();if(opening||loading)return;
 const trigger=ev.currentTarget;opening=true;trigger.classList.add('bwalk-opening');
 try{
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
   await new Promise(resolve=>setTimeout(resolve,510));
  await enter();
 }finally{trigger.classList.remove('bwalk-opening');opening=false;}
}
$('#bwalk-hero-cta')?.addEventListener('click',openDoor);
controls.addEventListener('click',ev=>{
 const b=ev.target.closest('button');
 if(!b)return;
 if(b.dataset.direction)walk?.move(b.dataset.direction);
 if(b.dataset.station)selectStation(b.dataset.station);
});
