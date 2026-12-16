const collections={
 desk:{label:'گوشهٔ کار',ids:[3,5]},sound:{label:'موسیقی، با تو',ids:[1,7]},
 style:{label:'همراه هر روز',ids:[2,6,8]},gifts:{label:'هدیه‌های کوچک',ids:[3,4,8]}
};
document.querySelector('#home')?.addEventListener('click',event=>{
 const button=event.target.closest('button[data-bc-category],button[data-bc-item],button[data-bc-collection]');
 if(!button)return;
 const {bcCategory,bcItem,bcCollection}=button.dataset;
 if(bcCategory){window.resetFilters();window.filter(bcCategory);document.querySelector('.catalog-title h1').focus({preventScroll:true});}
 else if(bcItem){window.openDetail(Number(bcItem),'spec');document.querySelector('#pdModal .close')?.focus();}
 else if(collections[bcCollection]){const {label,ids}=collections[bcCollection];window.browseShopSelection(label,ids);}
});

const halo=document.getElementById('bc-halo');
const motion=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference) and (forced-colors:none)');
let card=null, pending=0, pointer=null;
function resetTilt(){if(!card)return;card.style.removeProperty('--bc-rx');card.style.removeProperty('--bc-ry');card=null;}
function clear(){halo?.classList.remove('bc-on');document.body.classList.remove('bc-pointer');resetTilt();pointer=null;}
function render(){
 pending=0;
 if(!pointer||!motion.matches||!halo)return;
 const {x,y,target}=pointer;
 const eligible=target instanceof Element&&target.closest('#home,.shop-nav')&&!target.closest('input,textarea,select,label,summary,.bf-canvas,[contenteditable]');
 halo.classList.toggle('bc-on',Boolean(eligible));document.body.classList.toggle('bc-pointer',Boolean(eligible));
 if(eligible)halo.style.transform='translate3d('+x+'px,'+y+'px,0)';
 const next=eligible?target.closest('[data-bc-tilt],#grid .product'):null;
 if(card!==next){resetTilt();card=next;}
 if(card){
  const r=card.getBoundingClientRect();
  const clamp=n=>Math.max(-1,Math.min(1,n));
  card.style.setProperty('--bc-rx',(-clamp((y-r.top)/r.height*2-1)*5).toFixed(2)+'deg');
  card.style.setProperty('--bc-ry',(clamp((x-r.left)/r.width*2-1)*5).toFixed(2)+'deg');
 }
}
window.addEventListener('pointermove',event=>{
 if(!motion.matches||event.pointerType!=='mouse'){clear();return;}
 pointer={x:event.clientX,y:event.clientY,target:event.target};
 if(!pending)pending=requestAnimationFrame(render);
},{passive:true});
document.documentElement.addEventListener('pointerleave',clear);
window.addEventListener('blur',clear);
window.addEventListener('scroll',clear,{passive:true});
motion.addEventListener('change',clear);
