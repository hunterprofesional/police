const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

async function redis(...cmd) {
  const r = await fetch(URL_, { method: "POST", headers: { Authorization: "Bearer " + TOKEN }, body: JSON.stringify(cmd) });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (!URL_ || !TOKEN) return res.status(500).json({ error: "Veritabanı bağlı değil" });
  try {
    if (req.method === "POST") {
      const { id, name, level } = req.body || {};
      const n = String(name || "").trim().slice(0, 16);
      if (!/^[a-z0-9]{8,40}$/.test(id) || !n || !Number.isInteger(level) || level < 1 || level > 500)
        return res.status(400).json({ error: "Geçersiz veri" });
      await redis("HSET", "names", id, n);
      await redis("ZADD", "levels", "GT", level, id);
      return res.status(200).json({ ok: true });
    }
    const flat = await redis("ZREVRANGE", "levels", 0, 99, "WITHSCORES");
    if (!flat.length) return res.status(200).json([]);
    const names = await redis("HMGET", "names", ...flat.filter((_, i) => i % 2 === 0));
    res.status(200).json(names.map((name, i) => ({ name, level: Number(flat[i * 2 + 1]) })));
  } catch (e) {
    res.status(500).json({ error: "Tablo okunamadı" });
  }
};
