const $=q=>document.querySelector(q);
let walk=null,loading=false,opening=false,fallback=false,current='entrance';
const canvas=$('#bwalk-canvas'), poster=$('#bwalk-poster'), controls=$('#bwalk-controls'),catalog=$('#bwalk-catalog'), hint=$('#bwalk-hover');
const stations={entrance:'نمای کامل سالن',left:'خانه و دکور',rear:'دیجیتال',right:'مد و اکسسوری',upper:'قفسهٔ بالا'};
const fa=new Intl.NumberFormat('fa-IR',{maximumFractionDigits:2});
const guide=$('#bwalk-guide'),bayMap=$('#bwalk-bays');
const names=['دیجیتال','خانه و دکور','مد و اکسسوری','منتخب بارچین','دکور و روشنایی','سبک زندگی','تکنولوژی'];
const znum=new Intl.NumberFormat('fa-IR',{minimumIntegerDigits:2,useGrouping:false});
bayMap.replaceChildren(...Array.from({length:14},(_,i)=>{
 const b=document.createElement('button');b.type='button';b.dataset.bay=String(i);b.textContent=znum.format(i+1);
 b.setAttribute('aria-label','قفسهٔ '+znum.format(i+1)+'، '+names[i%7]);
 b.setAttribute('aria-pressed','false');
 b.addEventListener('click',()=>{if(fallback)return;walk?.bay(i);$('#shelf-walk').scrollIntoView();});
 return b;
}));
function status(msg){$('#bwalk-status').textContent=msg;}
const bridge=()=>window.bargchenShelfWalk;
function preview(n){poster.src='/bargchen-portal-'+n+'.webp?v=portal-6';}
function showHUD(v){
 $('#bwalk-loc').textContent=v.zone;
 $('#bwalk-alt').textContent='ارتفاع دید: '+fa.format(v.height)+' متر';
 bayMap.querySelectorAll('[data-bay]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.bay)===v.bay)));
 controls.querySelectorAll('[data-tier]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.tier)===v.tier)));
}
function hover(p){
 hint.hidden=!p;
 hint.textContent=p?p.name+' • '+fa.format(p.price)+' تومان':'';
}
function selectStation(n){
 if(!Object.hasOwn(stations,n))return;
 current=n;
 if(fallback){preview(n);$('#bwalk-loc').textContent=stations[n];}
 else walk?.station(n);
 controls.querySelectorAll('[data-station]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.station===n)));
}
function refreshCatalog(){
 catalog.replaceChildren(...bridge().products().map(p=>{
  const card=document.createElement('div');card.className='rot-catalog-card';
  const choose=document.createElement('button');choose.type='button';
  const name=document.createElement('span');name.textContent=p.name;
  const price=document.createElement('small');price.textContent=fa.format(p.price)+' تومان';
  choose.append(name,price);choose.addEventListener('click',()=>bridge().details(p.id));card.append(choose);
  if(!fallback){
   const locate=document.createElement('button');locate.className='rot-locate';locate.type='button';locate.textContent='نمایش روی قفسه';
   locate.setAttribute('aria-label','نمایش روی قفسه: '+p.name);
   locate.addEventListener('click',()=>{walk?.hunt(p.id);$('#shelf-walk').scrollIntoView();canvas.focus({preventScroll:true});});
   card.append(locate);
  }return card;
 }));catalog.hidden=false;
}
function ready(){
 $('#bwalk-cover').hidden=true;$('#bwalk-hud').hidden=false;controls.hidden=false;
 guide.hidden=fallback;$('#bwalk-alt').hidden=fallback;controls.querySelectorAll('[data-spatial]').forEach(b=>b.hidden=fallback);
 refreshCatalog();selectStation(current);
}
function lowMode(){
 fallback=true;hover(null);canvas.hidden=true;poster.hidden=false;ready();
 $('#bwalk-help').textContent='با دکمه‌های بخش‌های سالن بین نماها برو؛ جزئیات و قیمت کالاها در فهرست زیره.';
 status('نمای زنده در این مرورگر در دسترس نیست؛ می‌تونی نمای بخش‌ها و قفسهٔ بالا رو عوض کنی و کالا انتخاب کنی.');
 controls.querySelector('[data-station][aria-pressed=true]')?.focus({preventScroll:true});
}
async function enter(){
 $('#shelf-walk').scrollIntoView();
 if(walk&&!fallback){canvas.focus({preventScroll:true});walk.draw();return;}
 if(fallback){controls.querySelector('[data-station][aria-pressed=true]')?.focus({preventScroll:true});return;}
 if(loading)return;loading=true;status('دارم سالن گرد رو آماده می‌کنم…');
 try{
  const [{initWalk}]=await Promise.all([
   import('./bargchen-floor.js?v=portal-6'),
   Promise.race([Promise.allSettled([document.fonts.load('800 58px "Bargchen Estedad"','بارچین'),document.fonts.load('700 29px "Bargchen Vazirmatn"','تومان')]),new Promise(resolve=>setTimeout(resolve,1150))])
  ]);
  walk=initWalk(canvas,{pick:bridge().details,location:showHUD,availability:(msg,failed)=>failed?lowMode():status(msg),hover});
  walk.setProducts(bridge().products());canvas.hidden=false;poster.hidden=true;ready();walk.draw();canvas.focus({preventScroll:true});
  status('روی مدل کالا بزن، یا از گزینهٔ «نمایش روی قفسه» مستقیم کنارش برو.');
 }catch{lowMode();}
 finally{loading=false;}
}
async function openDoor(ev){
 if(ev.currentTarget.tagName==='A' && (ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey))return;
 ev.preventDefault();if(opening||loading)return;
 const trigger=ev.currentTarget;opening=true;trigger.classList.add('bwalk-opening');
 try{
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
   await new Promise(resolve=>setTimeout(resolve,695));
  await enter();
 }finally{trigger.classList.remove('bwalk-opening');opening=false;}
}
$('#bwalk-hero-cta')?.addEventListener('click',openDoor);
let held=null;
function stopHold(){if(!held)return;clearTimeout(held.to);clearInterval(held.int);held=null;}
controls.addEventListener('pointerdown',ev=>{
 const b=ev.target.closest('[data-direction]');if(!b||fallback||!walk||ev.button!==0)return;
 stopHold();const dir=b.dataset.direction;held={to:setTimeout(()=>{if(!held)return;walk.move(dir,.75);held.int=setInterval(()=>walk?.move(dir,.63),71);},230)};
 try{b.setPointerCapture(ev.pointerId);}catch{}
});
for(const k of ['pointerup','pointercancel','lostpointercapture'])controls.addEventListener(k,stopHold,true);
window.addEventListener('blur',stopHold);
controls.addEventListener('click',ev=>{
 const b=ev.target.closest('button');
 if(!b)return;
 if(b.dataset.station)selectStation(b.dataset.station);
 if(!walk||fallback)return;
 if(b.dataset.direction)walk.move(b.dataset.direction);
 if(b.dataset.circle)walk.circle(Number(b.dataset.circle));
 if(b.dataset.tier)walk.tier(Number(b.dataset.tier));
});
