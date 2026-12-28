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
  const card=el('article','plant'),top=el('div','top');top.append(el('span','category',p.category),el('span','icon','✳'));
  const figure=el('figure','plant-photo');
  if (p.photo) {
   const photo=p.photo;
   const img=el('img','plant-image');img.src=photo.path;img.alt=p.name+' · '+photo.taxon;img.loading='lazy';img.decoding='async';
   if(photo.kind==='نمونه هرباریومی')img.className+=' herbarium';
   img.addEventListener('error',()=>{img.hidden=true;figure.prepend(el('div','photo-unavailable','تصویر فعلاً بارگیری نشد.'))},{once:true});
   const photoLink=el('a','photo-open');photoLink.href=photo.source;photoLink.target='_blank';photoLink.rel='noopener noreferrer';photoLink.setAttribute('aria-label','مشاهده منبع تصویر '+p.name);photoLink.append(img);
   const caption=el('figcaption','photo-caption',photo.kind+' · '+photo.taxon);
   const details=el('details','photo-credit'),summary=el('summary','','منبع و مجوز تصویر');
   const source=el('a','',photo.provider); source.href=photo.source;source.target='_blank';source.rel='noopener noreferrer';
   const lic=el('a','',photo.license);lic.href=photo.licenseUrl;lic.target='_blank';lic.rel='noopener noreferrer';
   details.append(summary,el('div','credit-author',photo.author),source,' · ',lic,el('div','credit-adjustment','تصویر برای نمایش وب کوچک شده است.'));
   figure.append(photoLink,caption,details);
  } else {
   figure.append(el('div','photo-unavailable','✳'),el('figcaption','photo-caption',p.photoStatus||'تصویر معتبر این گونه هنوز ثبت نشده است.'));
  }
  card.append(figure,top,el('h3','',p.name));
  const lab=el('div','scientific',p.scientific);lab.setAttribute('lang','la');card.append(lab);
  if(p.region)card.append(el('p','', 'پراکندگی گزارش‌شده: '+p.region));
  if(p.part)card.append(el('p','', 'بخش مورد مطالعه: '+p.part));
  const link=el('a','','مشاهده مدخل در گزارش · ص '+fa(p.page)+' ←');link.href='research.pdf#page='+p.page;link.target='_blank';link.rel='noopener';card.append(link);cfg.r.append(card);
 }
}
cfg.q.addEventListener('input',render);cfg.c.addEventListener('change',render);
document.getElementById('reset').addEventListener('click',()=>{cfg.q.value='';cfg.c.value='';render();cfg.q.focus()});
fetch('/plants.json?v=photos2').then(r=>{if(!r.ok)throw Error('load');return r.json()}).then(d=>{plants=d;for(const cat of new Set(plants.map(e=>e.category))){const opt=el('option','',cat);opt.value=cat;cfg.c.append(opt)}render()}).catch(()=>{cfg.r.append(el('div','empty','فهرست بارگیری نشد. گزارش کامل از بخش پژوهش‌ها قابل دریافت است.'))});
