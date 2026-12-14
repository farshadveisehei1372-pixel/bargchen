import {makeSilvanaMotion} from './silvana-motion.js?v=mesh-1';
const $=q=>document.querySelector(q);
let walk=null,loading=false,opening=false,fallback=false,current='entrance';
const canvas=$('#bwalk-canvas'), poster=$('#bwalk-poster'), controls=$('#bwalk-controls'),catalog=$('#bwalk-catalog'), hint=$('#bwalk-hover');
const stations={entrance:'نمای کامل سالن',panorama:'پانوراما از بالا',table:'میز تجربه',concierge:'میز سیلوانا',
 left:'خانه و دکور',rear:'دیجیتال',right:'مد و اکسسوری',decor:'روشنایی و دکور',lifestyle:'سبک زندگی',
 featured:'منتخب بارچین',lower:'قفسهٔ پایین',upper:'قفسهٔ بالا',tv:'تلویزیون سالن'};
const cameraSelect=$('#bwalk-camera-select');
for(const [id,label] of Object.entries(stations)){const option=document.createElement('option');option.value=id;option.textContent=label;cameraSelect.append(option);}
cameraSelect.addEventListener('change',()=>selectStation(cameraSelect.value));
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
const tvDialog=$('#barg-tv'),tvVideo=$('#barg-tv-video'),tvLaunch=$('#barg-tv-launch'),tvMsg=$('#barg-tv-status');
const channelButtons=[...tvDialog.querySelectorAll('[data-tv-channel]')];
const tvBreak=12.5;let tvSeek=null,lastTvFocus=null,tvFailed=false,inRoom=false;
function tvLabel(){
 const active=tvVideo.currentTime>=tvBreak?'pustar':'bargchen';
 for(const b of channelButtons)b.setAttribute('aria-current',String(b.dataset.tvChannel===active));
}
function tvPlay(){
 if(tvFailed)return;
 tvVideo.play().then(()=>{tvMsg.textContent='بارچین و پوستارکو به‌ترتیب پخش می‌شن. کنترل صدا روی خود تلویزیونه.';}).catch(err=>{
  if(err.name!=='AbortError'&&tvDialog.open)tvMsg.textContent='برای شروع، دکمهٔ پخش روی تلویزیون رو بزن.';
 });
}
function switchAd(name){
 tvSeek=name==='pustar'?tvBreak:0;
 if(tvVideo.readyState>0){tvVideo.currentTime=tvSeek;tvSeek=null;tvLabel();}
 tvPlay();
}
tvVideo.addEventListener('loadedmetadata',()=>{if(tvSeek!==null){tvVideo.currentTime=tvSeek;tvSeek=null;}tvLabel();});
tvVideo.addEventListener('timeupdate',tvLabel);
tvVideo.addEventListener('seeked',()=>walk?.draw());
tvVideo.addEventListener('pause',()=>walk?.draw());
tvVideo.addEventListener('error',()=>{tvFailed=true;tvMsg.textContent='ویدیو فعلاً در دسترس نیست. متن تبلیغ‌ها و لینک‌ها همین‌جا هستن.';});
for(const button of channelButtons)button.addEventListener('click',()=>switchAd(button.dataset.tvChannel));
function openTv(){
 if(tvDialog.open)return;
 lastTvFocus=document.activeElement;
 if(!panel.hidden)hideSilvana();else stopVoice();
 inRoom=false;selectStation('tv',false);tvInRoom.hidden=fallback||!walk;tvDialog.showModal();tvPlay();
}
tvLaunch.addEventListener('click',openTv);
const tvInRoom=$('#barg-tv-inroom');
$('#barg-tv-close').addEventListener('click',()=>tvDialog.close());
$('#tv-bargchen-link').addEventListener('click',()=>tvDialog.close('products'));
tvInRoom.addEventListener('click',()=>{
 if(!walk||fallback)return;
 tvDialog.close('room');inRoom=true;selectStation('tv',false);
 tvVideo.play().catch(()=>{inRoom=false;openTv();});
});
tvDialog.addEventListener('close',()=>{
 const intoRoom=tvDialog.returnValue==='room';inRoom=intoRoom;
 if(!intoRoom)tvVideo.pause();
 walk?.draw();
 if(intoRoom){canvas.focus({preventScroll:true});walk?.tvFrames(inFrame);}
 else if(tvDialog.returnValue!=='products')(lastTvFocus?.isConnected?lastTvFocus:tvLaunch)?.focus({preventScroll:true});
 tvDialog.returnValue='';
});
const inFrame=()=>inRoom&&!tvDialog.open&&!document.hidden;
tvVideo.addEventListener('playing',()=>walk?.tvFrames(inFrame));
new IntersectionObserver(es=>{if(inRoom&&!tvDialog.open&&!es[0].isIntersecting){inRoom=false;tvVideo.pause();}},{threshold:.1}).observe(canvas);
document.addEventListener('visibilitychange',()=>{if(document.hidden){inRoom=false;tvVideo.pause();}});
let canTalk=true,player=null;
function stopVoice(){if(player){player.pause();player=null;}motion.voice(null,'');}
function readSilvana(key){
 stopVoice();if(!canTalk)return;
 const clip=new Audio('/silvana-guide-'+key+'.mp3?v=1');player=clip;motion.voice(clip,key);
 clip.play().catch(()=>{if(player===clip){player=null;motion.voice(null,'');}});
}
function say(key,message){reply.textContent=message;readSilvana(key);}
function showSilvana(from){
 tvVideo.pause();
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
 home:{camera:'left',models:['lamp','clock','mug'],text:'برای خانه و دکور، چراغ رومیزی، ساعت و ماگ رو ببین.'},
 digital:{camera:'rear',models:['headphones','speaker'],text:'در دیجیتال، هدفون بی‌سیم و اسپیکر بلوتوثی رو ببین.'},
 style:{camera:'right',models:['bag','glasses','bangle'],text:'برای مد و اکسسوری، کیف، عینک و اکسسوری روزمره رو ببین.'}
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
 if(fallback){selectStation(byModel[p.model]||'entrance');return;}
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
function preview(n){poster.src='/bargchen-studio-'+n+'.webp?v=1';}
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
function selectStation(n,open=true){
 if(!Object.hasOwn(stations,n))return;
 current=n;cameraSelect.value=n;
 if(fallback){if(n!=='tv')preview(n);$('#bwalk-loc').textContent=stations[n];}
 else walk?.station(n);
 controls.querySelectorAll('[data-station]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.station===n)));
 if(n==='tv'&&open)openTv();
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
 $('#bwalk-cover').hidden=true;$('#bwalk-hud').hidden=false;controls.hidden=false;
 guide.hidden=fallback;launcher.hidden=false;$('#bwalk-camera-dock').hidden=false;$('#bwalk-alt').hidden=fallback;controls.querySelectorAll('[data-spatial]').forEach(b=>b.hidden=fallback);
 tvLaunch.hidden=false;refreshCatalog();selectStation(current,false);
}
function lowMode(){
 fallback=true;motion.detail(false);hover(null);canvas.hidden=true;poster.hidden=false;ready();
 $('#bwalk-help').textContent='با دکمه‌های بخش‌های سالن بین ۱۲ نمای ثابت برو؛ جزئیات و قیمت کالاها در فهرست زیره.';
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
   import('./bargchen-floor.js?v=tv-1'),
   Promise.race([Promise.allSettled([document.fonts.load('800 58px "Bargchen Estedad"','بارچین'),document.fonts.load('700 29px "Bargchen Vazirmatn"','تومان')]),new Promise(resolve=>setTimeout(resolve,1150))])
  ]);
  walk=initWalk(canvas,{pick:bridge().details,location:showHUD,availability:(msg,failed)=>failed?lowMode():status(msg),hover,motion,concierge:()=>showSilvana('model'),television:openTv,tvVideo});
  walk.setProducts(bridge().products());canvas.hidden=false;poster.hidden=true;ready();walk.draw();canvas.focus({preventScroll:true});
  status('روی مدل کالا بزن، یا از گزینهٔ «نمایش روی قفسه» مستقیم کنارش برو.');
 }catch{lowMode();}
 finally{loading=false;}
}
async function openDoor(ev){
 if(ev.currentTarget.tagName==='A' && (ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey))return;
 ev.preventDefault();if(opening||loading)return;
 const trigger=$('#bwalk-hero-cta');opening=true;trigger.classList.add('bwalk-opening');
 try{
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
   await new Promise(resolve=>setTimeout(resolve,695));
  await enter();
 }finally{trigger.classList.remove('bwalk-opening');opening=false;}
}
$('#bwalk-hero-cta')?.addEventListener('click',openDoor);
$('#bwalk-side-entry')?.addEventListener('click',openDoor);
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
