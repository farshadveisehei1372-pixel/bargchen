import { json, fail } from './admin/_utils.js';

const statuses = new Set(['pending','confirmed','processing','shipped','completed','cancelled']);
const digits = s => s.replace(/[۰-۹]/g,c => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c))
  .replace(/[٠-٩]/g,c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c));

export async function onRequestGet({env}) {
  return env.bargchen_db?json({ok:true,available:true}):fail('Tracking unavailable',503);
}

export async function onRequestPost({request,env}) {
  if (!env.bargchen_db) return fail('Tracking unavailable',503);
  if (!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||'')) return fail('Expected JSON',415);
  if (Number(request.headers.get('content-length')||0)>1024) return fail('Request too large',413);
  let input;
  try {
    const raw=await request.text();
    if (new TextEncoder().encode(raw).byteLength>1024) return fail('Request too large',413);
    input=JSON.parse(raw);
  } catch { return fail('Invalid request',400); }
  if (typeof input?.code!=='string'||typeof input?.phone!=='string') return fail('Invalid credentials',400);
  const code=digits(input.code.trim()).toUpperCase(),phone=digits(input.phone.trim());
  // Only the randomly generated 16-hex codes support public status lookup.
  if (!/^BC-[A-F0-9]{16}$/.test(code)||!/^09\d{9}$/.test(phone)) return fail('Invalid credentials',400);
  try {
    const row=await env.bargchen_db.prepare(
      "SELECT status FROM orders WHERE phone = ? AND (CASE WHEN json_valid(items_json) THEN json_extract(items_json, '$.code') ELSE NULL END) = ? ORDER BY id DESC LIMIT 1"
    ).bind(phone,code).first();
    // Same response when the order is absent or the provided mobile does not match.
    if (!row) return json({ok:false,code:'NOT_FOUND'},404);
    if (!statuses.has(row.status)) return fail('Tracking unavailable',503);
    return json({ok:true,status:row.status});
  } catch { return fail('Tracking unavailable',503); }
}
