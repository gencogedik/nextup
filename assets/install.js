// "add to home screen" helper shared by the customer page and the kuaför panel
(function () {
  let ev = null;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const ping = () => document.dispatchEvent(new Event("nextup-install"));
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); ev = e; ping(); });
  window.addEventListener("appinstalled", () => { ev = null; ping(); });
  window.NextUpInstall = {
    // installed | prompt (Android/Chrome can install with one tap) | ios | manual
    state() { if (standalone()) return "installed"; if (ev) return "prompt"; if (ios) return "ios"; return "manual"; },
    async prompt() { if (!ev) return false; const e = ev; ev = null; e.prompt(); const r = await e.userChoice.catch(() => ({})); ping(); return r.outcome === "accepted"; },
    help(st) {
      if (st === "ios") return "Safari'de alttaki Paylaş düğmesine bas, listeden “Ana Ekrana Ekle”yi seç.";
      if (st === "manual") return "Tarayıcının menüsünü (⋮) aç, “Ana ekrana ekle” ya da “Uygulamayı yükle”yi seç.";
      return "";
    },
  };
})();
