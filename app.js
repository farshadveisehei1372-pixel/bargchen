const cfg={q:document.getElementById('query'),c:document.getElementById('category'),r:document.getElementById('results'),n:document.getElementById('result-count')};
const norm=s=>String(s).toLowerCase().replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/\u200c/g,'').replace(/[\u064b-\u065f]/g,'').replace(/\s+/g,' ').trim();
const fa=n=>n.toLocaleString('fa-IR');
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e}
let plants=[];
function render(){
 const q=norm(cfg.q.value),cat=cfg.c.value;
 const filtered=plants.filter(p=>(!cat||p.category===cat)&&norm([p.name,p.scientific,p.region,p.part].join(' ')).includes(q));cfg.n.textContent=fa(filtered.length)+' مدخل';cfg.r.replaceChildren();
 if(!filtered.length){cfg.r.append(el('div','empty','گیاهی با این جست‌وجو پیدا نشد.'));return}
 for(const p of filtered){
  const card=el('article','plant'),top=el('div','top');top.append(el('span','category',p.category),el('span','icon','✳'));card.append(top,el('h3','',p.name));
  const lab=el('div','scientific',p.scientific);lab.setAttribute('lang','la');card.append(lab);
  if(p.region)card.append(el('p','', 'پراکندگی گزارش‌شده: '+p.region));
  if(p.part)card.append(el('p','', 'بخش مورد مطالعه: '+p.part));
  const link=el('a','','مشاهده مدخل در گزارش · ص '+fa(p.page)+' ←');link.href='research.pdf#page='+p.page;link.target='_blank';link.rel='noopener';card.append(link);cfg.r.append(card);
 }
}
cfg.q.addEventListener('input',render);cfg.c.addEventListener('change',render);
document.getElementById('reset').addEventListener('click',()=>{cfg.q.value='';cfg.c.value='';render();cfg.q.focus()});
fetch('plants.json').then(r=>{if(!r.ok)throw Error('load');return r.json()}).then(d=>{plants=d;for(const cat of new Set(plants.map(e=>e.category))){const opt=el('option','',cat);opt.value=cat;cfg.c.append(opt)}render()}).catch(()=>{cfg.r.append(el('div','empty','فهرست بارگیری نشد. گزارش کامل از بخش پژوهش‌ها قابل دریافت است.'))});
