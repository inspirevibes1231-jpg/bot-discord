const express = require('express');
const jwt     = require('jsonwebtoken');
const db      = require('../src/utils/database');
const { completeVerification } = require('../src/systems/verify');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'secret';
const app = express();
app.use(express.json());

app.get('/verify', async (req, res) => {
  const { token } = req.query;
  if (!token) return res.status(400).send(page('❌ שגיאה', 'לא סופק טוקן.', false));
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const row = db.prepare('SELECT * FROM verify_tokens WHERE token = ?').get(token);
    if (!row || row.used) return res.send(page('⚠️ פג תוקף', 'קישור זה כבר שומש או שפג תוקפו.', false));
    db.prepare('UPDATE verify_tokens SET used = 1 WHERE token = ?').run(token);
    const client = req.app.get('discordClient');
    const ok = await completeVerification(client, payload.userId, payload.guildId);
    res.send(ok ? page('✅ אומתת!', 'קיבלת תפקיד מאומת. ניתן לסגור דף זה.', true) : page('❌ שגיאה', 'לא הצלחנו לתת תפקיד. פנה לאדמין.', false));
  } catch { res.send(page('❌ שגיאה', 'טוקן לא תקף.', false)); }
});

app.get('/health', (req, res) => res.json({ status: 'ok' }));

function page(title, msg, ok) {
  const c = ok ? '#57F287' : '#ED4245';
  return `<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="UTF-8"><title>${title}</title><style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:'Segoe UI',sans-serif;background:#23272A;color:#fff;display:flex;align-items:center;justify-content:center;min-height:100vh}.card{background:#2C2F33;border-radius:16px;padding:48px 40px;text-align:center;max-width:420px;width:90%;box-shadow:0 8px 32px rgba(0,0,0,.4)}.emoji{font-size:64px;margin-bottom:16px}h1{color:${c};font-size:28px;margin-bottom:12px}p{color:#B9BBBE;font-size:16px}.badge{display:inline-block;margin-top:20px;background:${c}22;color:${c};border:1px solid ${c};padding:6px 18px;border-radius:20px;font-size:14px}</style></head><body><div class="card"><div class="emoji">${ok?'🎉':'😕'}</div><h1>${title}</h1><p>${msg}</p><div class="badge">Discord Verify</div></div></body></html>`;
}

function startWebServer(client, port = process.env.WEB_PORT || 3000) {
  app.set('discordClient', client);
  app.listen(port, () => console.log(`🌐 Web server: http://localhost:${port}`));
}

module.exports = { startWebServer };
