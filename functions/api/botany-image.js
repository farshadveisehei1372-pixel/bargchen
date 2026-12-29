import {ensure,validPath,fail} from '../_shared/botany.js';
export async function onRequestGet({env,request}){
 const path=new URL(request.url).searchParams.get('path')||'';if(!validPath(path))return fail('Not found',404);
 try{const db=env.bargchen_db;await ensure(db);const row=await db.prepare("SELECT image FROM bc_cms_plants WHERE path=? AND state='published'").bind(path).first();if(!row?.image)return fail('Not found',404);const m=/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(row.image);if(!m)return fail('Not found',404);const bytes=Uint8Array.from(atob(m[2]),x=>x.charCodeAt(0));return new Response(bytes,{headers:{'content-type':m[1],'cache-control':'no-store','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'"}})}catch{return fail('Not found',404)}
}
