// NextUp login card (QR) and QR scanner, shared by the kuaför panel and the admin panel.
(function () {
  const CDN_QR = "/assets/vendor/qrcode.js";
  const CDN_JSQR = "/assets/vendor/jsQR.js";
  const loaded = {};
  const load = (src) => loaded[src] || (loaded[src] = new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => { delete loaded[src]; no(new Error("Kütüphane yüklenemedi. İnternet bağlantını kontrol et.")); }; document.head.appendChild(s); }));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const css = `
.sc-ov{position:fixed;inset:0;z-index:200;background:rgba(11,11,11,.9);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:16px;padding-bottom:calc(16px + env(safe-area-inset-bottom,0px))}
.sc-ov img{max-width:min(420px,100%);max-height:calc(100dvh - 150px);border-radius:0;box-shadow:0 18px 50px rgba(0,0,0,.45);background:#f6f6f5}
.sc-ov .sc-acts{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.sc-ov .sc-acts button{letter-spacing:.12em;text-transform:uppercase;font:500 .8rem/1 "JetBrains Mono",system-ui,sans-serif;border:0;border-radius:0;padding:12px 16px;background:#f6f6f5;color:#0b0b0b;cursor:pointer}
.sc-ov .sc-acts button.y{background:#a9ccf4;color:#0b0b0b}
.sc-ov .sc-acts button.ghost{background:transparent;color:#f6f6f5;box-shadow:inset 0 0 0 1.5px rgba(244,246,245,.5)}
.sc-ov .sc-note{color:#f6f6f5;font:500 .9rem/1.4 "Archivo",system-ui,sans-serif;text-align:center;max-width:420px;opacity:.85}
.sc-full{position:fixed;inset:0;z-index:210;background:#f6f6f5;display:flex;align-items:center;justify-content:center}
.sc-full img{width:100%;height:100%;object-fit:contain}
.sc-cam{position:relative;width:min(420px,100%);aspect-ratio:3/4;border-radius:0;overflow:hidden;background:#000}
.sc-cam video{width:100%;height:100%;object-fit:cover}
.sc-cam .sc-frame{position:absolute;inset:18%;border:3px solid #e9a9cf;border-radius:0;box-shadow:0 0 0 999px rgba(0,0,0,.35)}`;
  function style() { if (document.getElementById("sc-css")) return; const s = document.createElement("style"); s.id = "sc-css"; s.textContent = css; document.head.appendChild(s); }

  const img = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  function wrap(ctx, text, maxW) { const words = String(text).split(/\s+/), lines = []; let cur = ""; for (const w of words) { const t = cur ? cur + " " + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur); return lines; }
  function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  // draws a 1080x1920 login card: square, white, QR inside corner brackets
  async function render(d) {
    await load(CDN_QR);
    try { await Promise.all([document.fonts.load('800 80px "Archivo"'), document.fonts.load('500 40px "JetBrains Mono"')]); } catch (e) {}
    const HEAD = '"Archivo", "Helvetica Neue", Arial, sans-serif', MONO = '"JetBrains Mono", ui-monospace, monospace';
    const W = 1080, H = 1920, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const ctx = cv.getContext("2d");
    const INK = "#0b0b0b", SOFT = "#6b6b6b", PAPER = "#f6f6f5", PINK = "#e9a9cf", RED = "#c0261c";
    const track = (t, x, y, sp) => { let cx = x; for (const ch of t) { ctx.fillText(ch, cx, y); cx += ctx.measureText(ch).width + sp; } };
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    // mascot marks scattered behind everything, same layout for the same user
    const marks = await Promise.all([1, 2, 3, 4, 5].map((i) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = `/assets/marks/m${i}.png`; })));
    let seed = 0; for (const c of String(d.username || "x") + (d.shopName || "")) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const placed = [];
    for (let k = 0; k < 400 && placed.length < 26; k++) {
      const s = 70 + rnd() * 90, x = rnd() * W, y = 40 + rnd() * (H - 80);
      if (placed.some((p) => Math.hypot(p.x - x, p.y - y) < (p.s + s) * 0.62)) continue;
      placed.push({ x, y, s });
      const im = marks[Math.floor(rnd() * 5)]; if (!im) continue;
      const r = (rnd() - 0.5) * 0.9, h = s * im.height / im.width;
      ctx.save(); ctx.globalAlpha = 0.09 + rnd() * 0.06; ctx.translate(x, y); ctx.rotate(r); ctx.drawImage(im, -s / 2, -h / 2, s, h); ctx.restore();
    }
    ctx.fillStyle = PINK; ctx.fillRect(0, 0, W, 14); ctx.textBaseline = "alphabetic";
    // logo: box with two chamfered corners
    const lx = 90, ly = 100, lw = 330, lh = 110, ch = 30;
    const cham = (x, y, w, h, c) => { ctx.beginPath(); ctx.moveTo(x + c, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h - c); ctx.lineTo(x + w - c, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, y + c); ctx.closePath(); };
    ctx.fillStyle = INK; cham(lx, ly, lw, lh, ch); ctx.fill(); ctx.fillStyle = PAPER; cham(lx + 5, ly + 5, lw - 10, lh - 10, ch - 3); ctx.fill();
    ctx.fillStyle = INK; ctx.font = `800 62px ${HEAD}`; ctx.textAlign = "center"; ctx.fillText("NextUp", lx + lw / 2, ly + 77); ctx.textAlign = "left";
    ctx.fillStyle = SOFT; ctx.font = `500 30px ${MONO}`; track("KUAFÖR // GİRİŞ KARTI", 90, 300, 7);
    // salon name
    ctx.fillStyle = INK; ctx.font = `800 104px ${HEAD}`;
    const shopLines = wrap(ctx, d.shopName || "Salon", W - 180).slice(0, 2); let y = 410;
    for (const ln of shopLines) { ctx.fillText(ln, 86, y); y += 100; }
    // QR inside corner brackets
    const box = shopLines.length > 1 ? 700 : 780, px = Math.round((W - box) / 2), py = y + 10;
    ctx.fillStyle = "#fff"; ctx.fillRect(px, py, box, box);
    const L = 70, T = 10; ctx.fillStyle = INK;
    for (const [cx, cy, sx, sy] of [[px, py, 1, 1], [px + box, py, -1, 1], [px, py + box, 1, -1], [px + box, py + box, -1, -1]]) {
      ctx.fillRect(sx > 0 ? cx : cx - L, sy > 0 ? cy : cy - T, L, T); ctx.fillRect(sx > 0 ? cx : cx - T, sy > 0 ? cy : cy - L, T, L); }
    const qr = qrcode(0, "M"); qr.addData(d.url); qr.make();
    const n = qr.getModuleCount(), pad = 70, cell = Math.floor((box - pad * 2) / n), q = cell * n, qx = Math.round(px + (box - q) / 2), qy = Math.round(py + (box - q) / 2);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) ctx.fillRect(qx + c * cell, qy + r * cell, cell + 0.5, cell + 0.5);
    // who
    y = py + box + 100;
    ctx.fillStyle = INK; ctx.font = `800 84px ${HEAD}`; ctx.fillText(wrap(ctx, d.name || d.username, W - 180)[0], 86, y);
    ctx.fillStyle = SOFT; ctx.font = `500 32px ${MONO}`; track((d.username + (d.role === "sahip" ? " // SALON SAHİBİ" : " // KUAFÖR")).toLocaleUpperCase("tr-TR"), 90, y + 62, 5);
    ctx.fillStyle = INK; ctx.fillRect(90, y + 100, W - 180, 3);
    ctx.font = `400 34px ${HEAD}`; y += 160;
    for (const ln of wrap(ctx, "Kuaför panelinde QR ile giriş'e bas ve bu kartı okut. Telefon kamerasıyla okutmak da olur.", W - 180)) { ctx.fillText(ln, 90, y); y += 46; }
    ctx.fillStyle = RED; ctx.font = `500 26px ${MONO}`; track("BU KART GİRİŞ ANAHTARIDIR. MÜŞTERİYLE PAYLAŞMA.", 90, Math.min(H - 70, y + 50), 2);
    const blob = await new Promise((ok) => cv.toBlob(ok, "image/png"));
    return { blob, url: cv.toDataURL("image/png") };
  }

  async function show(d, opts = {}) {
    style();
    const ov = document.createElement("div"); ov.className = "sc-ov"; ov.innerHTML = `<p class="sc-note">Kart hazırlanıyor…</p>`; document.body.appendChild(ov);
    const close = () => { ov.remove(); document.removeEventListener("keydown", onKey); };
    const onKey = (e) => { if (e.key === "Escape") close(); }; document.addEventListener("keydown", onKey);
    let out;
    try { out = await render(d); } catch (e) { ov.innerHTML = `<p class="sc-note">${esc(e.message)}</p><div class="sc-acts"><button data-x="close">Kapat</button></div>`; ov.onclick = (e) => { if (e.target.dataset.x === "close" || e.target === ov) close(); }; return; }
    const file = new File([out.blob], `nextup-kart-${d.username}.png`, { type: "image/png" });
    const canShare = !!(navigator.canShare && navigator.canShare({ files: [file] }));
    ov.innerHTML = `<img alt="Giriş kartı: ${esc(d.name || d.username)}" src="${out.url}">
      <div class="sc-acts"><button class="y" data-x="full">Tam ekran göster</button>${canShare ? `<button data-x="share">Paylaş</button>` : ""}<button data-x="dl">Resmi indir</button>${opts.onRenew ? `<button class="ghost" data-x="renew">Yeni kart (eskisi çalışmaz)</button>` : ""}<button class="ghost" data-x="close">Kapat</button></div>
      <p class="sc-note">Kartı kuaförün telefonuna gönder ya da ekranda okut. Kart kaybolursa “Yeni kart” ile eskisini iptal et.</p>`;
    ov.onclick = async (e) => {
      const x = e.target.dataset && e.target.dataset.x; if (e.target === ov) return close(); if (!x) return;
      if (x === "close") close();
      if (x === "dl") { const a = document.createElement("a"); a.href = out.url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); }
      if (x === "share") { try { await navigator.share({ files: [file], title: "NextUp giriş kartı" }); } catch (err) {} }
      if (x === "full") { const f = document.createElement("div"); f.className = "sc-full"; f.innerHTML = `<img alt="" src="${out.url}">`; f.onclick = () => { f.remove(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }; document.body.appendChild(f); try { await f.requestFullscreen(); } catch (err) {} }
      if (x === "renew") { if (!confirmRenew(e.target)) return; close(); opts.onRenew(); }
    };
  }
  function confirmRenew(btn) { if (btn.dataset.sure) return true; btn.dataset.sure = "1"; btn.textContent = "Emin misin? Eski kart çalışmayacak"; return false; }

  // camera scanner; calls onToken(token) once a NextUp card is read
  async function scan(onToken) {
    style();
    const ov = document.createElement("div"); ov.className = "sc-ov";
    ov.innerHTML = `<div class="sc-cam"><video playsinline muted></video><div class="sc-frame"></div></div><p class="sc-note">Giriş kartındaki QR kodu çerçevenin içine getir.</p><div class="sc-acts"><button class="y" data-x="pick">Galeriden seç</button><button data-x="close">Vazgeç</button></div><input type="file" accept="image/*" hidden>`;
    document.body.appendChild(ov);
    const picker = ov.querySelector("input[type=file]");
    picker.onchange = async () => {
      const f = picker.files && picker.files[0]; picker.value = ""; if (!f) return;
      fail("Fotoğraf okunuyor…");
      const txt = await readImage(f).catch(() => null), tok = txt && parse(txt);
      if (tok) { close(); onToken(tok); return; }
      fail(txt ? "Bu bir NextUp giriş kartı değil." : "Bu fotoğrafta QR kod bulunamadı. Kartın tamamı görünen net bir fotoğraf seç.");
    };
    let stream = null, stop = false;
    const close = () => { stop = true; if (stream) stream.getTracks().forEach(t => t.stop()); ov.remove(); };
    ov.onclick = (e) => { const x = e.target.dataset && e.target.dataset.x; if (x === "close") close(); if (x === "pick") picker.click(); };
    const fail = (m) => { ov.querySelector(".sc-note").textContent = m; };
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return fail("Bu tarayıcı kamerayı açamıyor. Kartın fotoğrafını galeriden seçebilirsin.");
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false }); }
    catch (e) { return fail("Kamera izni verilmedi. Kartın fotoğrafını galeriden seçebilir ya da tarayıcı ayarlarından kameraya izin verebilirsin."); }
    if (stop) return close();
    const v = ov.querySelector("video"); v.srcObject = stream; await v.play().catch(() => {});
    let detect;
    if ("BarcodeDetector" in window) { try { const bd = new BarcodeDetector({ formats: ["qr_code"] }); detect = async () => { const r = await bd.detect(v); return r[0] && r[0].rawValue; }; } catch (e) {} }
    if (!detect) {
      try { await load(CDN_JSQR); } catch (e) { return fail(e.message); }
      const cv = document.createElement("canvas"), cx = cv.getContext("2d", { willReadFrequently: true });
      detect = async () => { const w = v.videoWidth, h = v.videoHeight; if (!w) return null; const s = Math.min(1, 640 / Math.max(w, h)); cv.width = w * s; cv.height = h * s; cx.drawImage(v, 0, 0, cv.width, cv.height); const r = jsQR(cx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height); return r && r.data; };
    }
    const tick = async () => {
      if (stop) return;
      let txt = null; try { txt = await detect(); } catch (e) {}
      const tok = txt && parse(txt);
      if (tok) { close(); onToken(tok); return; }
      if (txt) fail("Bu bir NextUp giriş kartı değil.");
      setTimeout(tick, 180);
    };
    tick();
  }
  // reads a QR code from a photo (gallery / screenshot of the card)
  async function readImage(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
      if ("BarcodeDetector" in window) { try { const r = await new BarcodeDetector({ formats: ["qr_code"] }).detect(img); if (r[0]) return r[0].rawValue; } catch (e) {} }
      await load(CDN_JSQR);
      for (const max of [1200, 800, 1800]) {
        const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), cv = document.createElement("canvas");
        cv.width = Math.round(img.naturalWidth * s); cv.height = Math.round(img.naturalHeight * s);
        const cx = cv.getContext("2d", { willReadFrequently: true }); cx.drawImage(img, 0, 0, cv.width, cv.height);
        const r = jsQR(cx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: "attemptBoth" });
        if (r && r.data) return r.data;
      }
      return null;
    } finally { URL.revokeObjectURL(url); }
  }
  function parse(txt) {
    try { const u = new URL(txt); const k = u.searchParams.get("k"); if (k) return k; } catch (e) {}
    return /^[A-Za-z0-9]+~[a-z0-9._-]+~[A-Za-z0-9]+$/.test(txt) ? txt : null;
  }
  window.NextUpCard = { show, scan, parse };
})();
