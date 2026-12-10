// Master-admin login. Credentials come from .env (ADMIN_EMAIL / ADMIN_PASSWORD);
// the session is an HMAC-signed, HttpOnly, SameSite=Strict cookie that lasts 8 hours.
// Every state-changing admin request must also carry the X-AHW header, which a
// cross-site form or image request cannot send (CSRF guard).

import crypto from 'node:crypto';

const COOKIE = 'ahw_admin';
const TTL_MS = 8 * 60 * 60 * 1000;
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();
const same = (a, b) => crypto.timingSafeEqual(sha(a), sha(b));

let secret = process.env.SESSION_SECRET;
if (!secret || secret.length < 32) {
  secret = crypto.randomBytes(32).toString('hex');
  console.warn('[auth] SESSION_SECRET missing or short: using a random one (admins are logged out on every restart).');
}

const sign = (payload) => {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const mac = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${mac}`;
};
function verify(token) {
  const [body, mac] = String(token || '').split('.');
  if (!body || !mac) return null;
  const expected = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  if (!same(mac, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString());
    return payload.exp > Date.now() ? payload : null;
  } catch { return null; }
}

const readCookie = (req) => Object.fromEntries((req.headers.cookie || '').split(';')
  .map((c) => c.trim().split('=')).filter(([k]) => k).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]))[COOKIE];

// Same-origin hosting (site and API on one domain) uses SameSite=Strict. When the site
// lives on another domain (CORS_ORIGIN set), the browser only sends the cookie with
// SameSite=None, which requires Secure (HTTPS). The X-AHW header still guards writes:
// a custom header forces a CORS preflight that only the allowed origins pass.
const CROSS_SITE = Boolean(process.env.CORS_ORIGIN);

function setCookie(req, res, value, maxAgeMs) {
  const secure = CROSS_SITE || req.secure || process.env.NODE_ENV === 'production' ? '; Secure' : '';
  const sameSite = CROSS_SITE ? 'None' : 'Strict';
  res.setHeader('Set-Cookie', `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=${sameSite}; Max-Age=${Math.floor(maxAgeMs / 1000)}${secure}`);
}

// 5 failed attempts per IP → locked for 15 minutes
const failures = new Map();
const LOCK = { tries: 5, ms: 15 * 60 * 1000 };

export function login(req, res) {
  const ip = req.ip;
  const f = failures.get(ip);
  if (f && f.count >= LOCK.tries && Date.now() - f.at < LOCK.ms) {
    return res.status(429).json({ error: 'Too many attempts. Try again in 15 minutes.' });
  }
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return res.status(503).json({ error: 'Admin login is not configured: set ADMIN_EMAIL and ADMIN_PASSWORD in .env.' });

  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const ok = same(email, ADMIN_EMAIL.trim().toLowerCase()) & same(password, ADMIN_PASSWORD); // both always compared
  if (!ok) {
    failures.set(ip, { count: (f && Date.now() - f.at < LOCK.ms ? f.count : 0) + 1, at: Date.now() });
    return res.status(401).json({ error: 'Email or password is incorrect.' });
  }
  failures.delete(ip);
  setCookie(req, res, sign({ sub: email, role: 'master', exp: Date.now() + TTL_MS }), TTL_MS);
  res.json({ email, role: 'master' });
}

export function logout(req, res) {
  setCookie(req, res, '', 0);
  res.json({ ok: true });
}

export function me(req, res) {
  const s = verify(readCookie(req));
  res.json(s ? { signedIn: true, email: s.sub, role: s.role } : { signedIn: false });
}

export function requireAdmin(req, res, next) {
  const s = verify(readCookie(req));
  if (!s) return res.status(401).json({ error: 'Your session has ended. Please sign in again.' });
  if (req.method !== 'GET' && req.get('X-AHW') !== '1') return res.status(403).json({ error: 'Missing request header.' });
  req.admin = s;
  next();
}
