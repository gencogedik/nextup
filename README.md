# NextUp — kuaförler için online randevu

Çok salonlu bir platform. Her kuaförün kendi bağlantısı, kuaförleri ve randevuları var.

| Adres | Kimin için | Ne yapar |
|---|---|---|
| `/` | Herkes | Ürün sayfası; kuaförün bağlantı adını yazıp gider |
| `/<salon>` (örn. `/salon-01`) | Müşteri | Kuaförü ve saati seçer, talep gönderir, durumunu ve ne kadar kaldığını görür, iptal eder |
| `/panel` | Salon sahibi ve kuaförler | Salon kodu + kullanıcı adı + şifre ile girer |
| `/yonetim` | Sen (NextUp'ı satan kişi) | Salon hesabı oluşturur, sahip şifresini yeniler, salonu açar/kapatır |

## Randevu akışı

1. Müşteri saati seçer → randevu **onay bekliyor** olarak düşer (saat tutulur).
2. Kuaför panelinde **Onayla** ya da **Reddet** (isteğe bağlı neden). Reddedilince saat açılır.
3. Aynı telefon numarasıyla aynı salonda **tek açık randevu** olur; yenisi için eskisi iptal edilmeli.
4. Telefonla alınan randevular kuaför panelinden eklenir ve doğrudan onaylıdır.

## Kuaförler

- Her kuaförün kendi **randevu dilimi** (10–60 dk), çalışma saatleri, öğle arası ve izinli günleri var.
- Kuaför girişi olan kuaför yalnızca kendi ajandasını, müşterilerini ve saatlerini görür.
- Sahip; kuaförleri ekler, düzenler, gizler, siler, giriş hesabı verir ve şifre yeniler.

## Kurulum (Vercel)

1. [vercel.com/new](https://vercel.com/new) → bu repoyu içe aktar → **Deploy**.
2. **Storage** → **Redis** ya da **Upstash for Redis** ekle, projeye bağla → **Redeploy**.
3. `/yonetim` adresini aç ve **yönetici hesabını kur** (ilk açan kurar — yayına alır almaz yap).
4. **Hesapları oluştur** ile salon hesaplarını üret; listeyi kopyala ya da CSV indir.
5. Sattığın kuaföre bağlantıyı, salon kodunu, kullanıcı adını ve şifreyi ilet.

Eski tek salonlı sürümün verileri, yönetici hesabı kurulurken kendiliğinden yeni yapıya taşınır.

## Güvenlik

- Şifreler `scrypt` ile saklanır; oturumlar `HttpOnly` imzalı çerezlerle tutulur; giriş denemeleri sınırlıdır.
- Aynı saate iki randevu, kuaförün gününü 5 dakikalık birimlere bölen atomik kilitlerle engellenir (Redis `SET NX`).
- Müşteri sayfası diğer müşterilerin adını ya da telefonunu almaz; sadece dolu aralıkları görür.
- Salonların verileri birbirinden ayrıdır; bir salonun hesabı başka salona giremez.

## Yerelde çalıştırma

```bash
npm install
node dev.mjs        # http://localhost:3000 — REDIS_URL yoksa bellek içi çalışır
python3 test/e2e.py # uçtan uca test (redis-server ve Playwright gerekli)
```
