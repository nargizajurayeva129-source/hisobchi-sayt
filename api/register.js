// Vercel serverless function: ro'yxatdan o'tgan mijoz ma'lumotini Telegram botga yuboradi.
// Kerakli muhit o'zgaruvchilari (Vercel > Settings > Environment Variables):
//   TELEGRAM_BOT_TOKEN  — @BotFather bergan token
//   TELEGRAM_CHAT_ID    — xabar boradigan chat / guruh ID si

function esc(s) {
  return String(s || "")
    .slice(0, 300)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.status(405).json({ ok: false, error: "Faqat POST" });
    return;
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    res.status(500).json({ ok: false, error: "Bot sozlanmagan (TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID)" });
    return;
  }

  let body = req.body || {};
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }

  const name = (body.name || "").trim();
  const phone = (body.phone || "").trim();
  if (name.length < 2 || phone.replace(/\D/g, "").length < 9) {
    res.status(400).json({ ok: false, error: "Ism va telefon raqamni to'g'ri kiriting" });
    return;
  }
  // honeypot — botlarga qarshi
  if (body.website) {
    res.status(200).json({ ok: true });
    return;
  }

  const time = new Date().toLocaleString("uz-UZ", { timeZone: "Asia/Tashkent" });
  const text =
    "🟣 <b>Yangi ro'yxatdan o'tish</b>\n\n" +
    `👤 <b>Ism:</b> ${esc(name)}\n` +
    `📞 <b>Telefon:</b> ${esc(phone)}\n` +
    `🏢 <b>Korxona:</b> ${esc(body.company) || "—"}\n` +
    `📋 <b>Xizmat:</b> ${esc(body.service) || "—"}\n` +
    `💬 <b>Izoh:</b> ${esc(body.comment) || "—"}\n\n` +
    `🕒 ${time}`;

  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
    });
    const data = await r.json();
    if (!data.ok) {
      res.status(502).json({ ok: false, error: "Telegram xatosi: " + (data.description || "noma'lum") });
      return;
    }
    res.status(200).json({ ok: true });
  } catch (e) {
    res.status(502).json({ ok: false, error: "Telegramga ulanib bo'lmadi" });
  }
};
