import {requireAdmin} from './_utils.js';
import {ensure,settings,overlays,rowByPath,baseList,validateSettings,savePlant,readBody,json,fail,sameOrigin,clean,validPath} from '../../_shared/botany.js';
async function auth(request,env){try{return await requireAdmin(request,env)}catch{return null}}
export async function onRequestGet({env,request}){
 if(!await auth(request,env))return fail('ورود مدیر لازم است.',401);
 try{const db=env.bargchen_db;await ensure(db);const u=new URL(request.url),id=u.searchParams.get('submission'),path=u.searchParams.get('plant');
 if(id){if(!/^[0-9a-f-]{36}$/.test(id))return fail('پیشنهاد نامعتبر است.',400);const r=await db.prepare('SELECT id,record,images,state,created_at FROM bc_cms_submissions WHERE id=?').bind(id).first();return r?json({ok:true,submission:{...JSON.parse(r.record),id:r.id,state:r.state,created_at:r.created_at,images:JSON.parse(r.images)}}):fail('یافت نشد',404)}
 if(path){if(!validPath(path))return fail('مدخل نامعتبر است.',400);const r=await db.prepare('SELECT image FROM bc_cms_plants WHERE path=?').bind(path).first();return json({ok:true,image:r?.image||''})}
 const [base,entries,s,{results=[]}]=await Promise.all([baseList(env,request),overlays(db,true),settings(db),db.prepare('SELECT id,record,state,created_at FROM bc_cms_submissions ORDER BY created_at DESC LIMIT 500').all()]);
 return json({ok:true,base,entries,settings:s,submissions:results.map(r=>({...JSON.parse(r.record),id:r.id,state:r.state,created_at:r.created_at}))})
 }catch{return fail('راه‌اندازی یا خواندن داده‌ها ناموفق بود. وضعیت اتصال پایگاه داده بررسی شود.',503)}
}
export async function onRequestPost({env,request}){
 if(!sameOrigin(request))return fail('مبدأ درخواست مجاز نیست.',403);if(!await auth(request,env))return fail('ورود مدیر لازم است.',401);
 try{const b=await readBody(request);const db=env.bargchen_db;await ensure(db);
 if(b.action==='savePlant'){const r=await savePlant(db,env,request,b);return json({ok:true,...r})}
 if(b.action==='settings'){const s=validateSettings(b.settings||{});await db.prepare("INSERT INTO bc_cms_settings(id,value) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET value=excluded.value,updated_at=CURRENT_TIMESTAMP").bind(JSON.stringify(s)).run();return json({ok:true,settings:s})}
 if(b.action==='submissionState'){const id=clean(b.id,36);if(!/^[0-9a-f-]{36}$/.test(id)||!['pending','reviewed','rejected'].includes(b.state))return fail('اطلاعات نامعتبر است.');await db.prepare('UPDATE bc_cms_submissions SET state=? WHERE id=?').bind(b.state,id).run();return json({ok:true})}
 if(b.action==='deleteSubmission'){const id=clean(b.id,36);if(!/^[0-9a-f-]{36}$/.test(id))return fail('اطلاعات نامعتبر است.');await db.prepare('DELETE FROM bc_cms_submissions WHERE id=?').bind(id).run();return json({ok:true})}
 if(b.action==='resetPlant'){const p=clean(b.path,160);if(!validPath(p))return fail('مسیر نامعتبر است.');await db.prepare('DELETE FROM bc_cms_plants WHERE path=?').bind(p).run();return json({ok:true})}
 return fail('عملیات نامعتبر است.')
 }catch(e){return fail(e.message&&/[^\x00-\x7F]/.test(e.message)?e.message:'ذخیره انجام نشد؛ دوباره تلاش کنید.',400)}
}
