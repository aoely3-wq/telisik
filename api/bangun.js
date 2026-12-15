// GET /api/bangun  — membangunkan bot Render tiap pagi (dijadwalkan di vercel.json). Ping cron-job.org tidak bisa
// membangunkan bot yang tidur. Tanpa kunci karena hanya memanggil /healthz; dibatasi jam kerja WIB supaya pemanggil
// luar tidak bisa membuat bot menyala di luar jam itu (jatah gratis Render 750 jam/bulan).
module.exports = async (req, res) => {
  const wib = new Date(Date.now() + 7 * 3600e3); // baca sebagai UTC = jam dinding WIB
  const hari = wib.getUTCDay(), jam = wib.getUTCHours();
  res.setHeader("Cache-Control", "no-store");
  if (hari === 0 || hari === 6 || jam < 8 || jam >= 17) return res.status(200).json({ state: "di luar jam kerja" });
  const base = (process.env.BOT_URL || "").replace(/\/+$/, "");
  if (!base) return res.status(503).json({ error: "BOT_URL belum diisi di server" });
  const mulai = Date.now();
  try {
    const r = await fetch(`${base}/healthz`, { signal: AbortSignal.timeout(55000) });
    const isi = await r.text();
    // byte > 2 berarti yang dibalas bukan "ok" dari bot (mis. halaman tunggu Render)
    return res.status(r.ok && isi.trim() === "ok" ? 200 : 502).json({ status: r.status, byte: isi.length, ms: Date.now() - mulai });
  } catch (e) {
    return res.status(502).json({ error: "Bot tidak menjawab", ms: Date.now() - mulai });
  }
};
