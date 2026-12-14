// Customer-facing API: no login. Every call names a shop by its link (?shop=<slug>).
import { notifyShop } from "./_lib.js";
import { send, fail, body, query, ip, rateLimit, handle, getCfg, publicCfg, hallJSON, hgetJSON, createBooking, closeBooking, customerView,
  trNow, addDays, sha, startTs, hasDb, shopBySlug, K, OPEN } from "./_lib.js";

export default handle(async (req, res) => {
  const q = query(req), a = q.action;
  if (req.method === "GET" && a === "only") {   // the home page opens the salon directly when the platform has exactly one
    const open = Object.values(await hallJSON("shops")).filter(s => !s.disabled);
    return send(res, 200, { slug: open.length === 1 ? open[0].slug : null });
  }
  const shop = await shopBySlug(q.shop);
  if (!shop) return fail(res, 404, "Salon bulunamadı. Bağlantıyı kontrol et.");
  if (shop.disabled) return fail(res, 403, "Bu salon şu an online randevu almıyor.");
  const c = await getCfg(shop.id);
  if (req.method === "GET" && a === "manifest") {   // lets customers add this salon's page to the home screen
    const name = String(c.shopName || "Randevu").slice(0, 40), start = "/" + shop.slug;
    return send(res, 200, { id: start, name, short_name: name.length > 12 ? name.split(/\s+/)[0].slice(0, 12) : name, description: name + " online randevu", lang: "tr", start_url: start, scope: "/", display: "standalone", orientation: "portrait", background_color: "#f6f6f5", theme_color: "#f6f6f5",
      icons: [{ src: "/assets/app-192.png", sizes: "192x192", type: "image/png" }, { src: "/assets/app-512.png", sizes: "512x512", type: "image/png" }, { src: "/assets/app-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }] },
      { "Content-Type": "application/manifest+json; charset=utf-8", "Cache-Control": "public, max-age=300" });
  }
  if (req.method === "GET" && a === "init") {
    const now = trNow(), from = now.date, to = addDays(now.date, Number(c.horizon) - 1);
    const [bk, bl] = await Promise.all([hallJSON(K(shop.id, "bk")), hallJSON(K(shop.id, "bl"))]);
    const busy = [];
    for (const b of Object.values(bk)) if (OPEN.has(b.status) && b.date >= from && b.date <= to) busy.push([b.date, b.barberId, b.time, b.dur]);
    for (const b of Object.values(bl)) if (b.date >= from && b.date <= to) busy.push([b.date, b.barberId, b.time, b.dur]);
    return send(res, 200, { shop: { slug: shop.slug, name: c.shopName }, cfg: publicCfg(c), busy, now, setup: !publicCfg(c).barbers.length, demo: !hasDb });
  }
  if (req.method === "GET" && a === "booking") {
    const bk = await hgetJSON(K(shop.id, "bk"), String(q.id || ""));
    if (!bk || bk.keyHash !== sha(q.k || "")) return fail(res, 404, "Randevu bulunamadı.");
    return send(res, 200, { booking: customerView(bk, c), canCancel: canCancel(bk, c) });
  }
  if (req.method === "POST" && a === "book") {
    if (!(await rateLimit("book:" + ip(req), 12, 3600))) return fail(res, 429, "Çok fazla deneme. Biraz sonra tekrar dene.");
    const r = await createBooking(shop.id, c, body(req), { source: "online" });
    if (r.error) return fail(res, r.code === "taken" ? 409 : r.code === "open" ? 423 : 400, r.error, { code: r.code || null });
    const nb = r.booking;
    await notifyShop(shop.id, nb.barberId, { title: "Yeni randevu talebi", body: `${nb.name} · ${nb.serviceName} · ${trDay(nb.date)} ${nb.time}${c.barbers.length > 1 ? " · " + ((c.barbers.find(x => x.id === nb.barberId) || {}).name || "") : ""}`, tag: "bk-" + nb.id, url: "/panel" });
    return send(res, 200, { booking: customerView(r.booking, c), key: r.key });
  }
  if (req.method === "POST" && a === "cancel") {
    const b = body(req);
    const bk = await hgetJSON(K(shop.id, "bk"), String(b.id || ""));
    if (!bk || bk.keyHash !== sha(b.k || "")) return fail(res, 404, "Randevu bulunamadı.");
    if (!OPEN.has(bk.status)) return send(res, 200, { booking: customerView(bk, c) });
    if (!canCancel(bk, c)) return fail(res, 400, `İptal için en geç ${c.cancelHours} saat önce haber vermelisin. Salonu ara.`);
    await closeBooking(shop.id, bk, "iptal", "musteri");
    await notifyShop(shop.id, bk.barberId, { title: "Randevu iptal edildi", body: `${bk.name} · ${trDay(bk.date)} ${bk.time} randevusunu iptal etti. Saat boşaldı.`, tag: "bk-" + bk.id, url: "/panel" });
    return send(res, 200, { booking: customerView(bk, c) });
  }
  return fail(res, 404, "Bilinmeyen istek.");
});
// A pending request can always be withdrawn; an accepted one only up to the shop's limit.
const trDay = (d) => { const x = new Date(d + "T12:00:00Z"); return ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"][x.getUTCDay()] + " " + x.getUTCDate() + " " + ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"][x.getUTCMonth()]; };
function canCancel(bk, c) { if (bk.status === "talep") return startTs(bk.date, bk.time) > Date.now(); return bk.status === "onayli" && startTs(bk.date, bk.time) - Date.now() > Number(c.cancelHours || 0) * 3600e3; }
