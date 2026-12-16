(()=>{
'use strict';
const form=document.querySelector('#mag-search'),inp=document.querySelector('#search-q'),storyGrid=document.querySelector('.story-grid'),library=[...storyGrid.children],productBox=document.querySelector('#catalog-results'),productList=document.querySelector('#catalog-list'),allProducts=[...productList.children],filters=[...document.querySelectorAll('[data-filter]')],count=document.querySelector('#find-count'),empty=document.querySelector('#find-empty'),engines=[...document.querySelectorAll('[data-engine]')];
const engineURLs={google:'https://www.google.com/search',bing:'https://www.bing.com/search',duck:'https://duckduckgo.com/'};
const arab='٠١٢٣٤٥٦٧٨٩',pers='۰۱۲۳۴۵۶۷۸۹',number=new Intl.NumberFormat('fa-IR');
const norm=s=>String(s).normalize('NFKC').toLowerCase().replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[ً-ٰٟ]/g,'').replace(/[٠-٩۰-۹]/g,c=>''+Math.max(arab.indexOf(c),pers.indexOf(c))).replace(/[٬,،]/g,' ').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const matches=(list,terms,filter=false)=>list.map(el=>{
 const title=norm(el.dataset.title),text=title+' '+norm(el.dataset.search);
 let score=0;
 for(const t of terms){const inTitle=title.includes(t)||title.replaceAll(' ','').includes(t);if(!inTitle&&!text.includes(t)&&!text.replaceAll(' ','').includes(t))return [el,-1];score+=inTitle?4:1;}
 if(filter&&category!=='all'&&el.dataset.tag!==category)return [el,-1];
 return [el,score];
}).sort((a,b)=>b[1]-a[1]);
const show=(container,items)=>{
 let total=0;for(const [el,score] of items){el.hidden=score<0;container.append(el);if(score>=0)total++}return total;
};
let category='all';
function render(){
 const raw=inp.value.trim().slice(0,120),terms=norm(raw).split(' ').filter(Boolean);
 const resultCount=show(storyGrid,matches(library,terms,true)),hits=show(productList,matches(allProducts,terms));
 productBox.hidden=!terms.length||!hits;
 count.textContent=number.format(resultCount)+' مطلب'+(terms.length?' · '+number.format(hits)+' کالا':'');
 empty.hidden=resultCount>0||(!productBox.hidden&&hits>0);
 for(const link of engines){const u=new URL(engineURLs[link.dataset.engine]);if(raw)u.searchParams.set('q',raw);link.href=u.href;}
}
function apply(newCategory){category=newCategory;filters.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===category)));render();}
inp.addEventListener('input',render);
form.addEventListener('submit',e=>{e.preventDefault();render();count.focus();});
for(const f of filters)f.addEventListener('click',()=>apply(f.dataset.filter));
document.querySelector('#find-reset').addEventListener('click',()=>{inp.value='';apply('all');inp.focus();});
const q=new URLSearchParams(location.search).get('q');if(q)inp.value=q.slice(0,120);
render();
})();
