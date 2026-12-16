const departmentMenu=document.getElementById('bm-departments');
if(departmentMenu){
 const summary=departmentMenu.querySelector('summary');
 departmentMenu.querySelectorAll('a').forEach(a=>a.addEventListener('click',e=>{
  const c=a.dataset.bmCategory;
  departmentMenu.open=false;
  if(c&&typeof window.filter==='function'){
   e.preventDefault();window.resetFilters();window.filter(c);
   document.querySelector('#products h1')?.focus({preventScroll:true});
  }
 }));
 document.addEventListener('click',e=>{if(departmentMenu.open&&!departmentMenu.contains(e.target))departmentMenu.open=false;});
 departmentMenu.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();departmentMenu.open=false;summary?.focus();}});
}
const filterBox=document.getElementById('bm-filters'), compact=matchMedia('(max-width:760px)');
if(filterBox){
 const adapt=()=>{filterBox.open=!compact.matches;};
 adapt();compact.addEventListener('change',adapt);
}
