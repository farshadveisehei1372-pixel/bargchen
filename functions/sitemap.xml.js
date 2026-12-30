import {ensure,overlays,validPath} from './_shared/botany.js';
import {readTheme} from './_shared/theme.js';
export async function onRequestGet(ctx){
 try{const db=ctx.env.bargchen_db;await ensure(db);const [entries,asset]=await Promise.all([overlays(db),ctx.env.ASSETS.fetch(new URL('/sitemap.xml',ctx.request.url))]);if(!asset.ok)return ctx.next();let xml=await asset.text();if(!xml.includes('</urlset>'))return ctx.next();
 const hidden=new Set(entries.filter(r=>r.state==='hidden').map(r=>'https://bargchen.ir'+r.path));
 xml=xml.replace(/<url>\s*<loc>([^<]+)<\/loc>[\s\S]*?<\/url>/g,(m,url)=>hidden.has(url)?'':m);
 const found=new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]));const theme=await readTheme(db).catch(()=>null);const pages=theme?.configured?theme.theme.pages.filter(p=>p.state==='published').map(p=>'https://bargchen.ir/pages/'+p.slug+'/'):[];const newUrls=['https://bargchen.ir/catalog/',...pages,...entries.filter(r=>r.state==='published'&&validPath(r.path)).map(r=>'https://bargchen.ir'+r.path)].filter(u=>!found.has(u));
 xml=xml.replace('</urlset>',newUrls.map(u=>'  <url><loc>'+u+'</loc></url>\n').join('')+'</urlset>');
 return new Response(xml,{headers:{'content-type':'application/xml; charset=utf-8','cache-control':'no-store'}})
 }catch{return ctx.next()}
}
