import { json, fail, cookie, hashPassword, verifyPassword, sha256 } from './_utils.js';
const MAX_ATTEMPTS = 8; // حداکثر تلاش ناموفق برای هر IP در بازه ۱۵ دقیقه

export async function onRequestPost({ request, env }) {
  let body;
  try { body = await request.json(); } catch { return fail('Invalid JSON'); }

  const username = String(body.username || '').trim();
  const password = String(body.password || '');
  if (!username || !password || password.length > 200) {
    return fail('نام کاربری یا رمز عبور نامعتبر است', 400);
  }

  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const db = env.bargchen_db;
  if (!db) return fail('اتصال D1 در دسترس نیست.', 503);
  const countAttempts = () => db.prepare("SELECT COUNT(*) AS c FROM login_attempts WHERE ip=? AND created_at > datetime('now','-15 minutes')").bind(ip).first();
  let attempts;
  try {
    attempts = await countAttempts();
  } catch {
    // Apply the existing, additive migration 0003 if it has not been applied.
    // Never disable rate limiting or replace existing data.
    try {
      await db.batch([
        db.prepare("CREATE TABLE IF NOT EXISTS login_attempts (id INTEGER PRIMARY KEY AUTOINCREMENT, ip TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP)"),
        db.prepare("CREATE INDEX IF NOT EXISTS idx_login_attempts_ip ON login_attempts(ip, created_at)")
      ]);
      attempts = await countAttempts();
    } catch {
      return fail('سامانه محافظت ورود در دسترس نیست؛ اتصال D1 را بررسی کنید.', 503);
    }
  }

  if ((attempts?.c || 0) >= MAX_ATTEMPTS) {
    return fail('تلاش‌های ناموفق زیاد بود؛ ۱۵ دقیقه بعد دوباره امتحان کنید', 429);
  }

  let admin;
  try {
    admin = await db.prepare('SELECT id,username,password_hash FROM admins WHERE username=?').bind(username).first();
  } catch {
    return fail('جدول مدیران در D1 آماده نیست؛ حساب مدیر ایجاد یا تغییر داده نشد.', 503);
  }

  let verified = false;
  try {
    if (!admin) await hashPassword(password); // کاهش تفاوت زمان پاسخ
    else verified = await verifyPassword(password, admin.password_hash);
  } catch {
    return fail('پردازش امن رمز عبور موقتاً در دسترس نیست.', 503);
  }
  if (!verified) {
    try {
      await env.bargchen_db.prepare('INSERT INTO login_attempts (ip) VALUES (?)').bind(ip).run();
    } catch {
      return fail('ثبت تلاش ورود ناموفق نشد؛ ورود موقتاً غیرفعال شد', 503);
    }
    return fail('نام کاربری یا رمز عبور اشتباه است', 401);
  }

  try {
    await env.bargchen_db
      .prepare("DELETE FROM login_attempts WHERE ip=? OR created_at < datetime('now','-1 day')")
      .bind(ip).run();
  } catch {
    // پاک‌سازی قدیمی‌ها روی اعتبار نشست اثر ندارد؛ شمارنده همچنان محدودکننده است.
  }

  try {
    await db.prepare("DELETE FROM admin_sessions WHERE expires_at <= datetime('now')").run();
  } catch {
    // Repair only the session schema, using the existing migration 0002.
    try {
      await db.batch([
        db.prepare("CREATE TABLE IF NOT EXISTS admin_sessions (id INTEGER PRIMARY KEY AUTOINCREMENT, token_hash TEXT NOT NULL UNIQUE, admin_id INTEGER NOT NULL, expires_at TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(admin_id) REFERENCES admins(id) ON DELETE CASCADE)"),
        db.prepare("CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires ON admin_sessions(expires_at)")
      ]);
      await db.prepare("DELETE FROM admin_sessions WHERE expires_at <= datetime('now')").run();
    } catch {
      return fail('جدول نشست مدیر در D1 در دسترس نیست.',503);
    }
  }
  const token = [...crypto.getRandomValues(new Uint8Array(32))]
    .map(x => x.toString(16).padStart(2, '0')).join('');
  const tokenHash = await sha256(token);
  const expires = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().replace('T', ' ').slice(0, 19);

  try {
    await db.prepare('INSERT INTO admin_sessions (token_hash,admin_id,expires_at) VALUES (?,?,?)').bind(tokenHash, admin.id, expires).run();
  } catch {
    return fail('نشست مدیر ذخیره نشد؛ دوباره تلاش کنید.',503);
  }

  return json({ ok: true, username: admin.username }, 200, {
    'set-cookie': cookie('bargchen_admin', token, 8 * 60 * 60)
  });
}

