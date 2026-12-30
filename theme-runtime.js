(()=>{"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], el=(tag,cl,text)=>{const x=document.createElement(tag);if(cl)x.className=cl;if(text!==undefined)x.textContent=text;return x};
const preview=new URLSearchParams(location.search).get('theme-preview')==='1';
function makeLink(l){const a=el('a','',l.text);a.href=l.url;return a}
function block(b){const x=el('section','bc-block');x.dataset.tone=b.tone;x.dataset.layout=b.layout;if(b.image){const media=el('div','bc-block-media'),im=el('img');im.src=b.image;im.alt=b.imageAlt||b.title;im.loading='lazy';media.append(im);x.append(media)}const inner=el('div');if(b.title)inner.append(el('h2','',b.title));if(b.text)inner.append(el('p','',b.text));if(b.button&&b.url){const a=makeLink({text:b.button,url:b.url});a.className='bc-button';inner.append(a)}x.append(inner);return x}
function replaceText(node,val){if(node&&val)node.textContent=val}
function apply(t){
 const css=el('link');css.rel='stylesheet';css.href='/api/theme-style.css'+(preview?'?draft=1':'');if(!document.querySelector('link[href="'+css.getAttribute('href')+'"]'))document.head.append(css);
 const home=!!$('#home')&&!!$('.hero');if(home){if(t.seo.title)document.title=t.seo.title;const dm=$('meta[name="description"]');if(dm)dm.content=t.seo.description;}
 $$('header .brand,footer .brand').forEach(b=>{replaceText(b.querySelector('b'),t.brand);const sm=b.querySelector('small');if(sm)sm.textContent=t.tagline;const logo=b.querySelector('.logo');if(logo&&t.logo){const i=el('img','bc-theme-logo');i.alt=t.brand;i.src=t.logo;logo.replaceChildren(i)}});
 const menu=$('#menu');const normalizedNavigation=t.navigation.map(x=>({...x,url:!home&&x.url.startsWith('#')?'/'+x.url:x.url}));if(menu){menu.replaceChildren(...normalizedNavigation.map(makeLink));if(menu.firstChild)menu.firstChild.classList.add('active')}else if(!home&&!$('.bc-page-head')&&normalizedNavigation.length){const bar=el('nav','bc-theme-global-nav');const brand=makeLink({text:t.brand,url:'/'});brand.className='bc-theme-global-brand';if(t.logo){const i=el('img','bc-theme-logo');i.src=t.logo;i.alt=t.brand;brand.prepend(i)}bar.append(brand,...normalizedNavigation.map(makeLink));document.body.prepend(bar)}
 const navCTA=$('.nav-cta');if(navCTA){navCTA.classList.toggle('bc-theme-hide',!t.navCTA||!t.navCTAUrl);if(t.navCTA&&t.navCTAUrl){navCTA.textContent=t.navCTA;navCTA.href=t.navCTAUrl}}
 const main=home?$('#home'):null, map={hero:$('.hero'),submissions:$('#bc-submit-slot'),collections:$('#collections'),news:$('#bc-live-news'),atlas:$('#atlas'),research:$('#research'),sources:$('#sources')};
 if(main){let custom=el('section','bc-theme-custom');custom.id='bc-custom';custom.append(...t.blocks.map(block));map.custom=custom;
 for(const sec of t.sections){let target=map[sec.id];if(!target)continue;target.classList.toggle('bc-theme-hide',!sec.enabled);if(sec.id==='custom'&&!t.blocks.length)target.classList.add('bc-theme-hide');
  if(sec.id!=='hero'&&sec.id!=='submissions'&&sec.id!=='news'&&sec.id!=='custom'){replaceText(target.querySelector('.section-heading h2,h2'),sec.title);replaceText(target.querySelector('.section-heading p,p'),sec.description)}
  main.append(target);
 }}
 const visual=$('#visual');if(visual)visual.classList.toggle('bc-theme-hide',!t.slider.showVisual);const stats=$('.hero-bottom');if(stats)stats.classList.toggle('bc-theme-hide',!t.slider.showStats);if(!t.slider.showVisual){const g=$('.hero-grid');if(g)g.style.gridTemplateColumns='1fr'}
 const foot=$('.footer-content'),links=t.footerLinks.map(x=>({...x,url:!home&&x.url.startsWith('#')?'/'+x.url:x.url}));if(foot){const brand=foot.querySelector('.brand');foot.replaceChildren(...(brand?[brand]:[]),el('span','',t.footerText),...links.map(makeLink))}else if(!home&&!$('.bc-page-footer')){const f=$('footer');if(f){const line=el('div','bc-theme-global-footer');line.append(el('span','',t.footerText),...links.map(makeLink));f.append(line)}}
 if(preview){const tag=el('div','bc-theme-preview','پیش‌نمایش خصوصی · ');tag.append(makeLink({text:'بازگشت به ویرایشگر',url:'/admin/design/'}));document.body.append(tag)}
}
window.bcThemePromise=(async()=>{try{const r=await fetch('/api/theme'+(preview?'?draft=1':''),{cache:'no-store',credentials:'same-origin'});if(!r.ok)return null;const d=await r.json();if(!d.ok||!d.configured)return null;apply(d.theme);return d.theme}catch{return null}})();
})();
