import { json, fail } from './admin/_utils.js';

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
const digits = v => String(v || '')
  .replace(/[۰-۹]/g, c => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c))
  .replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c));

// The public catalog is currently static. Keep this table in sync with
// index.html until the shop and API share a single catalog source.
const catalog = new Map([
  [1,['هدفون بی‌سیم استودیویی',1290000]],[2,['کیف دستی طراحی مدرن',890000]],
  [3,['چراغ رومیزی مینیمال',690000]],[4,['ماگ سرامیکی خاص',280000]],
  [5,['ساعت رومیزی مدرن',540000]],[6,['عینک آفتابی کلاسیک',760000]],
  [7,['اسپیکر بلوتوثی',980000]],[8,['اکسسوری روزمره',390000]],
]);
export async function onRequestPost({ request, env }) {
  if (!env.bargchen_db) return fail('Database is not configured', 503);
  if (Number(request.headers.get('content-length') || 0) > 20000) return fail('Payload too large', 413);
  let body;
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > 20000) return fail('Payload too large', 413);
    body = JSON.parse(raw);
  } catch { return fail('Invalid JSON'); }
  const o = body && body.order;
  if (!o || typeof o !== 'object') return fail('Invalid order');

  const a = o.addr || {};
  const name = clean(a.rcv, 60);
  const phone = digits(clean(a.mob, 20));
  const zip = digits(clean(a.zip, 12));
  const street = clean(a.addr, 300);
  if (name.length < 2 || !/^09\d{9}$/.test(phone) || !/^\d{10}$/.test(zip) || street.length < 10) return fail('Invalid address data');
  const province=clean(a.prov,40), city=clean(a.city,40);
  if (!province || !city) return fail('Invalid address data');
  const address = [province, city, street].join('، ') + ' — کدپستی ' + zip;

  const code = clean(o.code, 20);
  if (!/^BC-[A-Z0-9]{6,16}$/.test(code)) return fail('Invalid order code');
  if (!Array.isArray(o.items) || !o.items.length || o.items.length > catalog.size) return fail('Invalid order items');
  const ids = new Set(), items = [];
  for (const i of o.items) {
    if (!i || !Number.isSafeInteger(i.id) || !Number.isSafeInteger(i.q) || i.q < 1 || i.q > 99 || ids.has(i.id)) return fail('Invalid order item');
    const product = catalog.get(i.id);
    if (!product || i.p !== product[1]) return fail('Catalog changed', 409);
    ids.add(i.id);
    items.push({ id:i.id, n:product[0], q:i.q, p:product[1] });
  }
  const total = items.reduce((sum, i) => sum + i.p * i.q, 0);
  const stored = JSON.stringify({ code, pay: clean(o.pay, 80), date: clean(o.date, 20), items });
  try {
    const r = await env.bargchen_db
      .prepare('INSERT INTO orders (customer_name,phone,address,items_json,total_price,status) VALUES (?,?,?,?,?,?)')
      .bind(name, phone, address, stored, total, 'pending').run();
    return json({ ok: true, id: r.meta?.last_row_id, code }, 201);
  } catch (e) {
    return fail('Could not save order', 500);
  }
}
