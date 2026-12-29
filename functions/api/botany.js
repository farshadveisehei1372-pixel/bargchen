import {ensure,settings,overlays,submit,readBody,json,fail,sameOrigin} from '../_shared/botany.js';
export async function onRequestGet({env}){
 try{const db=env.bargchen_db;await ensure(db);const s=await settings(db),entries=await overlays(db);return json({ok:true,settings:s,entries:entries.map(r=>r.state==='hidden'?{path:r.path,state:r.state}:r)})}catch{return fail('سامانه مدیریت موقتاً در دسترس نیست.',503)}
}
export async function onRequestPost({env,request}){
 if(!sameOrigin(request))return fail('مبدأ درخواست مجاز نیست.',403);
 try{const b=await readBody(request);const db=env.bargchen_db;await ensure(db);const id=await submit(db,request,b);return json({ok:true,id},201)}catch(e){return fail(e.message&&/[^\x00-\x7F]/.test(e.message)?e.message:'ارسال پیشنهاد انجام نشد؛ دوباره تلاش کنید.',400)}
}
