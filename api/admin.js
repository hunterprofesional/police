const crypto = require("crypto");
const hash = s => crypto.createHash("sha256").update(s).digest();

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ ok: false });
  const secret = process.env.ADMIN_PASSWORD;
  if (!secret) return res.status(500).json({ ok: false, error: "ADMIN_PASSWORD ayarlanmamış" });
  const given = String((req.body && req.body.password) || "");
  const ok = crypto.timingSafeEqual(hash(given), hash(secret));
  if (!ok) await new Promise(r => setTimeout(r, 1500)); // deneme-yanılmayı yavaşlatır
  res.status(ok ? 200 : 401).json({ ok });
};
