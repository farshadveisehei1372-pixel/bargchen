import {makeSilvanaMotion} from './silvana-motion.js?v=mesh-1';
const $=q=>document.querySelector(q);
let walk=null,loading=false,fallback=false,current=new URLSearchParams(location.search).get('view')==='display'?'street-display':'street';
const street=$('.bwalk-portico-shell'),streetBack=$('#bwalk-street-return'),pad=$('#bwalk-street-pad');
const canvas=$('#bwalk-canvas'), poster=$('#bwalk-poster'), controls=$('#bwalk-controls'),catalog=$('#bwalk-catalog'), hint=$('#bwalk-hover');
const road=['street','street-step1','street-step2','street-step3','street-step4','street-step5'];
const shops=[{n:'street-digital',s:-1,i:1},{n:'street-home',s:1,i:2},{n:'street-style',s:-1,i:3},{n:'street-display',s:1,i:4}];
let roadStep=0;
const stations={street:'ابتدای راسته','street-step1':'راسته · کنار دیجیتال','street-step2':'راسته · کنار خانه و دکور','street-step3':'راسته · کنار مد و اکسسوری','street-step4':'راسته · کنار میز نمایش','street-step5':'انتهای راسته', 'street-digital':'غرفهٔ دیجیتال','street-home':'غرفهٔ خانه و دکور','street-style':'غرفهٔ مد و اکسسوری','street-display':'میز دوربین و عینک در خیابان',entrance:'نمای کامل سالن',panorama:'پانوراما از بالا',table:'میز دوربین و عینک',concierge:'میز سیلوانا',
 left:'خانه و دکور',rear:'دیجیتال',right:'مد و اکسسوری',decor:'روشنایی و دکور',lifestyle:'سبک زندگی',
 featured:'منتخب بارچین',lower:'قفسهٔ پایین',upper:'قفسهٔ بالا'};
const cameraSelect=$('#bwalk-camera-select');
for(const [id,label] of Object.entries(stations)){const option=document.createElement('option');option.value=id;option.textContent=label;cameraSelect.append(option);}
cameraSelect.addEventListener('change',()=>selectStation(cameraSelect.value));
const outdoors=()=>current.startsWith('street');
const streetByModel={headphones:'street-digital',speaker:'street-digital',lamp:'street-home',clock:'street-home',mug:'street-home',bag:'street-style',glasses:'street-style',bangle:'street-style'};
const byModel={headphones:'rear',speaker:'rear',bag:'right',glasses:'right',bangle:'right',lamp:'decor',clock:'left',mug:'lifestyle'};
const cameraByBay=['rear','left','right','featured','decor','lifestyle','rear'];
const panel=$('#silvana-panel'), launcher=$('#silvana-launch'), reply=$('#silvana-reply'), results=$('#silvana-result'),
 audioPref=$('#silvana-audio');
const motion=makeSilvanaMotion();
const modelCanvas=$('#silvana-model-view'),orbitBar=$('#silvana-orbit');
let model=null,creatingModel=null;
function setupSilvanaModel(){
 if(model){modelCanvas.hidden=false;orbitBar.hidden=false;model.show(true);motion.onViewer((t,v,b,still)=>model.draw(t,v,b,still));return;}
 if(creatingModel)return;
 creatingModel=import('./silvana-character-3d.js?v=studio-1').then(({mountSilvanaViewer})=>{
  const viewer=mountSilvanaViewer(modelCanvas);
  if(!viewer)return;
  model=viewer;
  if(panel.hidden)return;
  modelCanvas.hidden=false;orbitBar.hidden=false;
  viewer.show(true);
  motion.onViewer((time,voice,blink,still)=>viewer.draw(time,voice,blink,still));
 }).catch(()=>{});
}
for(const button of orbitBar.querySelectorAll('button')){
 button.addEventListener('click',()=>{model?.go(button.dataset.view);
  for(const other of orbitBar.querySelectorAll('button'))other.setAttribute('aria-pressed',String(other===button));
 });
}
let canTalk=true,player=null;
function stopVoice(){if(player){player.pause();player=null;}motion.voice(null,'');}
function readSilvana(key){
 stopVoice();if(!canTalk)return;
 const clip=new Audio('/silvana-guide-'+key+'.mp3?v=1');player=clip;motion.voice(clip,key);
 clip.play().catch(()=>{if(player===clip){player=null;motion.voice(null,'');}});
}
function say(key,message){reply.textContent=message;readSilvana(key);}
function showSilvana(from){
 if(!panel.hidden){if(from==='launcher'){hideSilvana();return;}panel.scrollIntoView({block:'nearest'});return;}
 panel.hidden=false;motion.portrait(true);setupSilvanaModel();launcher.setAttribute('aria-expanded','true');
 say('hello','سلام! من سیلوانا هستم. اسم کالا رو بگو یا یکی از بخش‌های سالن رو انتخاب کن.');
 panel.scrollIntoView({block:'nearest'});$('#silvana-close').focus({preventScroll:true});
}
function hideSilvana(){panel.hidden=true;model?.show(false);motion.portrait(false);launcher.setAttribute('aria-expanded','false');stopVoice();launcher.focus({preventScroll:true});}
launcher.addEventListener('click',()=>showSilvana('launcher'));
$('#silvana-close').addEventListener('click',hideSilvana);
panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();hideSilvana();}});
audioPref.addEventListener('click',()=>{
 canTalk=!canTalk;audioPref.setAttribute('aria-pressed',String(canTalk));
 audioPref.textContent=canTalk?'صدا روشن':'صدا خاموش';
 audioPref.setAttribute('aria-label',canTalk?'خاموش کردن صدای سیلوانا':'روشن کردن صدای سیلوانا');
 if(canTalk)readSilvana('hello');else stopVoice();
});
const suggestions={
 home:{camera:'street-home',models:['lamp','clock','mug'],text:'برای خانه و دکور، چراغ رومیزی، ساعت و ماگ رو ببین.'},
 digital:{camera:'street-digital',models:['headphones','speaker'],text:'در دیجیتال، هدفون بی‌سیم و اسپیکر بلوتوثی رو ببین.'},
 style:{camera:'street-style',models:['bag','glasses','bangle'],text:'برای مد و اکسسوری، کیف، عینک و اکسسوری روزمره رو ببین.'}
};
const aliases={headphones:'هدست هدفون هندزفری',speaker:'اسپیکر بلندگو پخش صدا',bag:'کیف ساک',lamp:'چراغ روشنایی آباژور نور',clock:'ساعت زمان',mug:'ماگ لیوان فنجان سرامیک',glasses:'عینک آفتابی',bangle:'اکسسوری دستبند بَنگِل زیورآلات'};
const norm=s=>s.toLowerCase().replace(/ي|ى/g,'ی').replace(/ك/g,'ک').replace(/[\u064b-\u065f]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function productButtons(products,camera){
 results.replaceChildren();
 if(camera){
  const button=document.createElement('button');button.type='button';button.textContent='برو به نمای این بخش';
  button.addEventListener('click',()=>jump(()=>selectStation(camera)));results.append(button);
 }
 for(const p of products){
  const btn=document.createElement('button');btn.type='button';btn.textContent=p.name+' · '+fa.format(p.price)+' تومان';
  btn.addEventListener('click',()=>{stopVoice();bridge().details(p.id);});results.append(btn);
  const locate=document.createElement('button');locate.type='button';locate.textContent='روی قفسه';
  locate.setAttribute('aria-label','روی قفسه: '+p.name);locate.addEventListener('click',()=>jump(()=>locateProduct(p)));
  results.append(locate);
 }
}
function jump(act){
 act();$('.bwalk-stage').scrollIntoView({block:'start'});
 if(!fallback)canvas.focus({preventScroll:true});
}
function locateProduct(p){
 if(fallback){selectStation((outdoors()?streetByModel:byModel)[p.model]||(outdoors()?'street':'entrance'));return;}
 walk?.hunt(p.id);
}
panel.querySelectorAll('[data-silvana]').forEach(button=>button.addEventListener('click',()=>{
 const key=button.dataset.silvana;
 if(key==='buy'){results.replaceChildren();say(key,'کالا رو باز کن، تعداد رو مشخص کن و به سبد اضافه کن. از فهرست عادی فروشگاه هم می‌تونی ادامه بدی.');return;}
 const group=suggestions[key];
 say(key,group.text);productButtons(bridge().products().filter(p=>group.models.includes(p.model)),group.camera);
}));
$('#silvana-search').addEventListener('submit',ev=>{
 ev.preventDefault();const q=norm($('#silvana-query').value);
 const words=q.split(' ').filter(x=>x.length>1&&!['میخوام','می','خوام','میشه','دارین','دارید','رو','لطفا','بده','یه','یک','قیمت','چند'].includes(x));
 const matches=words.length?bridge().products().map(p=>({p,n:words.filter(w=>norm(p.name+' '+(aliases[p.model]||'')).includes(w)).length})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n).map(x=>x.p):[];
 if(matches.length){say('found',matches.length===1?'این کالا رو پیدا کردم: '+matches[0].name+'.':'این کالاها با جست‌وجوت جورند.');productButtons(matches.slice(0,4));}
 else{results.replaceChildren();say('other','با این اسم کالایی توی فهرست فعلی پیدا نکردم. اسم کوتاه‌تری مثل «چراغ»، «کیف» یا «هدفون» امتحان کن.');}
});
const fa=new Intl.NumberFormat('fa-IR',{maximumFractionDigits:2});
const guide=$('#bwalk-guide'),bayMap=$('#bwalk-bays');
const names=['دیجیتال','خانه و دکور','مد و اکسسوری','منتخب بارچین','دکور و روشنایی','سبک زندگی','تکنولوژی'];
const znum=new Intl.NumberFormat('fa-IR',{minimumIntegerDigits:2,useGrouping:false});
bayMap.replaceChildren(...Array.from({length:18},(_,i)=>{
 const b=document.createElement('button');b.type='button';b.dataset.bay=String(i);b.textContent=znum.format(i+1);
 b.setAttribute('aria-label','قفسهٔ '+znum.format(i+1)+'، '+names[i%7]);
 b.setAttribute('aria-pressed','false');
 b.addEventListener('click',()=>{if(fallback)selectStation(cameraByBay[i%cameraByBay.length]);else walk?.bay(i);$('.bwalk-stage').scrollIntoView({block:'start'});});
 return b;
}));
function status(msg){$('#bwalk-status').textContent=msg;}
const bridge=()=>window.bargchenShelfWalk;
function preview(n){poster.src=n.startsWith('street')?'/bargchen-'+n+'-walk.webp?v=2':n==='table'?'/bargchen-display-table.webp?v=1':'/bargchen-real-'+n+'.webp?v=3';}
function showHUD(v){
 $('#bwalk-loc').textContent=v.zone;
 $('#bwalk-alt').textContent='ارتفاع دید: '+fa.format(v.height)+' متر';
 bayMap.querySelectorAll('[data-bay]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.bay)===v.bay)));
 controls.querySelectorAll('[data-tier]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.tier)===v.tier)));
}
function hover(p){
 hint.hidden=!p;
 hint.textContent=p?(p.price!=null?p.name+' • '+fa.format(p.price)+' تومان':p.name):'';
}
function selectStation(n){
 if(!Object.hasOwn(stations,n))return;
 current=n;cameraSelect.value=n;
 const exterior=outdoors();streetBack.hidden=exterior;guide.hidden=fallback||exterior;pad.hidden=!exterior;
 const step=road.indexOf(n);if(step>=0)roadStep=step;else{const shop=shops.find(x=>x.n===n);if(shop)roadStep=shop.i;}
 if(fallback){pad.querySelector('[data-direction="forward"]').disabled=step===road.length-1;pad.querySelector('[data-direction="back"]').disabled=step===0;}
 if(fallback&&exterior)status('نمای سبک خیابان فعاله. با «جلو» و «عقب» قدم‌به‌قدم جابه‌جا شو.');
 $('#bwalk-world-name').textContent=exterior?'بارچین • بازار خیابانی':'بارچین • سالن فروش';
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
  {
   const locate=document.createElement('button');locate.className='rot-locate';locate.type='button';locate.textContent='نمایش روی قفسه';
   locate.setAttribute('aria-label','نمایش روی قفسه: '+p.name);
   locate.addEventListener('click',()=>{jump(()=>locateProduct(p));});
   card.append(locate);
  }return card;
 }));catalog.hidden=false;
}
function ready(){
 street.classList.add('street-inside');canvas.tabIndex=0;$('#bwalk-hud').hidden=false;controls.hidden=false;
 guide.hidden=fallback;launcher.hidden=false;$('#bwalk-camera-dock').hidden=false;$('#bwalk-alt').hidden=fallback;controls.querySelectorAll('[data-spatial]').forEach(b=>b.hidden=fallback);
 refreshCatalog();selectStation(current);
}
function lowMode(){
 fallback=true;motion.detail(false);hover(null);canvas.hidden=true;poster.hidden=false;ready();
 $('#bwalk-help').textContent='در نمای سبک هم می‌تونی با «جلو» و «عقب» توی خیابون جابه‌جا بشی. برای انتخاب کالا از فهرست پایین استفاده کن.';
}
async function enter(){
 if(loading||walk||fallback)return;
 loading=true;
 try{
  const probe=document.createElement('canvas').getContext('webgl2');
  if(!probe){lowMode();return;}
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  const load=new AbortController();
  const fail=setTimeout(()=>load.abort(),6500);
  const pictures=Promise.all(Object.entries({ekbatan:'ekbatan',roshan:'roshan',arch:'roshan-arch',etehadieh:'etehadieh'}).map(async ([id,file])=>{
   try{
    const reply=await fetch('/bargchen-iran-'+file+'.webp',{signal:load.signal});
    if(!reply.ok)throw Error('Missing artwork');
    return [id,await createImageBitmap(await reply.blob(),{imageOrientation:'flipY'})];
   }catch{return [id,null];}
  })).finally(()=>clearTimeout(fail));
  const [{initWalk},photos]=await Promise.all([
   import('./bargchen-floor.js?v=street-photo-1'), pictures,
   Promise.race([Promise.allSettled([document.fonts.load('800 58px "Bargchen Estedad"','بارچین'),document.fonts.load('700 29px "Bargchen Vazirmatn"','تومان')]),new Promise(resolve=>setTimeout(resolve,1150))])
  ]);
  walk=initWalk(canvas,{pick:bridge().details,location:showHUD,availability:(msg,failed)=>failed?lowMode():status(msg),hover,motion,facadeImages:Object.fromEntries(photos),concierge:()=>showSilvana('model')});
  walk.setProducts(bridge().products());canvas.hidden=false;ready();walk.draw();
  status('روی کالا بزن تا مشخصات و قیمت باز بشه.');
  // Keep the poster visible during loading, but never block the live canvas.
  requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!fallback)poster.hidden=true;}));
 }catch{lowMode();}
 finally{loading=false;}
}
streetBack.addEventListener('click',()=>{selectStation('street');if(!fallback)canvas.focus({preventScroll:true});else cameraSelect.focus();});
document.querySelectorAll('[data-street-quick]').forEach(button=>button.addEventListener('click',()=>{selectStation(button.dataset.streetQuick);street.scrollIntoView({block:'start'});}));
const whenVisible=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){whenVisible.disconnect();enter();}},{rootMargin:'220px'});
whenVisible.observe(street);
function moveStreet(dir){
 if(!fallback){walk?.move(dir);canvas.focus({preventScroll:true});return;}
 if(!outdoors())return;
 if(dir==='forward'||dir==='back'){
  const next=roadStep+(dir==='forward'?1:-1);
  if(next>=0&&next<road.length)selectStation(road[next]);
  else if(!road.includes(current))selectStation(road[roadStep]);
  return;
 }
 if(dir==='left'||dir==='right'){
  const side=dir==='left'?-1:1;
  const nearest=shops.filter(b=>b.s===side).sort((a,b)=>Math.abs(a.i-roadStep)-Math.abs(b.i-roadStep))[0];
  if(nearest)selectStation(current===nearest.n?road[roadStep]:nearest.n);
 }
}
pad.addEventListener('keydown',e=>{
 const dir={ArrowUp:'forward',ArrowDown:'back',ArrowLeft:'left',ArrowRight:'right'}[e.key];if(!dir)return;
 e.preventDefault();moveStreet(dir);
});
let held=null;
function stopHold(){if(!held)return;clearTimeout(held.to);clearInterval(held.int);held=null;}
for(const surface of [controls,pad]){
surface.addEventListener('pointerdown',ev=>{
 const b=ev.target.closest('[data-direction]');if(!b||fallback||!walk||ev.button!==0)return;
 stopHold();const dir=b.dataset.direction;held={to:setTimeout(()=>{if(!held)return;walk.move(dir,.75);held.int=setInterval(()=>walk?.move(dir,.63),71);},230)};
 try{b.setPointerCapture(ev.pointerId);}catch{}
});
for(const k of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(k,stopHold,true);
window.addEventListener('blur',stopHold);
surface.addEventListener('click',ev=>{
 const b=ev.target.closest('button');
 if(!b)return;
 if(b.dataset.station)selectStation(b.dataset.station);
 if(surface===pad&&b.dataset.direction){moveStreet(b.dataset.direction);return;}
 if(!walk||fallback)return;
 if(b.dataset.direction)walk.move(b.dataset.direction);
 if(b.dataset.circle)walk.circle(Number(b.dataset.circle));
 if(b.dataset.tier)walk.tier(Number(b.dataset.tier));
});
}
