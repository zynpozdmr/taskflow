# TaskFlow — Proje Tanıtımı

**TaskFlow**, yazılım geliştirme ekiplerinin sprint süreçlerindeki ekip üyelerini ve görev dağılımlarını tek bir yerden, merkezi bir REST API üzerinden yönetmesini sağlayan hafif ve sade bir backend uygulamasıdır. Node.js + Express ile geliştirilmiş olup verilerini JSON dosyalarında saklar. Böylece veritabanı kurulumu gerektirmeden çalışır.

# 1. Projenin Amacı ve Senaryosu

# Amaç

Sprint bazlı çalışan yazılım ekiplerinde "kim, ne yapıyor?" sorusuna güvenilir bir cevap bulmak zordur: üye listeleri dağınıktır, görevler mesaj uygulamaları arasında kaybolur, sprint sonunda kimin ne kadar iş bitirdiği belirsiz kalır. TaskFlow tam bu noktada, ekip üyeleri ve görevler için tek bir doğruluk kaynağı (single source of truth) sunmayı amaçlar.

# Senaryo

Tipik bir kullanım akışı şöyle işler:

1. **Sprint başlangıcı:** Ekip lideri, TaskFlow'a sprint kadrosunu üye olarak kaydeder. Her üyenin adı, e-postası ve rolü (`developer`, `designer`, `pm`, `qa`) tutulur.
2. **Backlog hazırlığı:** Sprint backlog'undaki işler görev olarak açılır. Her görevin başlığı, açıklaması, önceliği (`dusuk` → `kritik`), etiketleri ve son teslim tarihi bulunur.
3. **Görev ataması:** Görevler üyelere atanır. API, gönderilen `atananId` değerinin kayıtlı bir üyeye ait olup olmadığını kontrol eder; olmayan bir üyeye görev atanamaz.
4. **Sprint takibi:** Görevlerin durumu (`beklemede` → `devam_ediyor` → `incelemede` → `tamamlandi`) sprint boyunca güncellenir. Filtreleme, sıralama ve sayfalama özellikleriyle ekip dilediği dilime odaklanır.
5. **Sprint kapanışı:** `/api/tasks/istatistikler` endpoint'i ile durum ve öncelik dağılımı, üye başına görev yükü ve gecikmiş görev sayısı tek istekte alınır.

Bu akışın tamamı standart HTTP istekleriyle yürütülür; her istek otomatik olarak loglanır ve tüm veri değişiklikleri güvenli biçimde diske yazılır.

# 2. Temel Sistem Özellikleri

# Ekip Üyesi ve Görev CRUD İşlemleri

Hem üyeler (`/api/members`) hem görevler (`/api/tasks`) için tam CRUD desteği vardır: listeleme, tek kayıt getirme, oluşturma, güncelleme (PUT/PATCH) ve silme. Yeni kayıtların ID'si `maxId + 1` mantığıyla üretilir; böylece silinen kayıtların ID'si tekrar kullanılmaz. E-posta benzersizliği kontrol edilir, aynı e-posta ikinci kez kaydedilemez (`409`).

# Üyeye Göre İlişkisel Görev Atama Doğrulaması

Görev oluşturulurken veya güncellenirken gönderilen `atananId` değeri üye listesinde aranarak doğrulanır. Kayıtlı olmayan bir üyeye görev atama girişimi `404` hata koduyla reddedilir. Böylece var olmayan bir üyeye "hayalet görev" atanması engellenir.

# Çoklu Filtreleme, Sıralama ve Sayfalama

`GET /api/tasks` endpoint'i tek istekte çok sayıda sorgu parametresini destekler:

- **Filtreleme:** `durum`, `oncelik`, `atananId`, `etiket` ve başlık/açıklamada serbest metin araması (`arama`).
- **Sıralama:** `sirala` ile `olusturmaTarihi`, `sonTarih` veya `oncelik` alanları; `yon` ile artan/azalan yön. Öncelik sıralaması kategori ağırlığına göre yapılır (`kritik > yuksek > orta > dusuk`).
- **Sayfalama:** `sayfa` ve `limit` parametreleri; yanıt, `toplam`, `sayfa`, `limit` ve `toplamSayfa` bilgilerini içeren `meta` alanıyla birlikte döner.

Üye listelemede de `rol` ve `aktif` filtreleri bulunur.

# Sprint İstatistikleri

`GET /api/tasks/istatistikler` endpoint'i, ekstra bir hesaplama aracı gerektirmeden sprint panosu özeti sunar: toplam görev sayısı, duruma ve önceliğe göre dağılım, üye başına görev sayısı ve son tarihi geçmiş (gecikmiş) görev sayısı.

# Özel Erişim Loglama Middleware'i

Her HTTP isteği, yanıt tamamlandığında ölçülen süre bilgisiyle birlikte `logs/erisim.log` dosyasına kaydedilir. Kayıt biçimi: `[zaman] METOT URL durumKodu süreMs`. Aynı satır konsola da basılır. Böylece hem denetim izi, hem canlı izleme sağlanır.

# Merkezi Girdi Doğrulama

Tüm yazma istekleri, rotalara bağlanan `dogrula.js` middleware'inden geçer. Zorunlu alan, tip, uzunluk ve izin verilen değer kontrolleri tek yerde toplanmıştır. Doğrulama hataları `400 Bad Request` ile, insan okur formatta döner:

```json
{ "basarili": false, 
"hatalar": ["baslik zorunludur ve en az 3 karakter olmalıdır"] }
```

# Atomik ve Yedekli JSON Dosya Kalıcılığı

Veriler `data/members.json` ve `data/tasks.json` dosyalarında tutulur. Her yazma işlemi üç adımda güvenle yapılır: mevcut dosyanın `.bak` yedeği alınır, yeni içerik `.tmp` dosyasına yazılır ve `.tmp` dosyası asıl dosyanın üzerine taşınır (`rename`). Yarım kalan bir yazma işlemi veriyi bozmaz, gerekirse `.bak` yedeği devreye girer. Dosya eksikse veya bozuksa okuma tarafı güvenli biçimde boş liste dönerür, uygulama çökmez.

# 3. Mimari ve Veri Modeli Özeti

# Katmanlı Mimari

Proje, klasik katmanlı Express yapısını kullanır. Bir isteğin izlediği yol şudur:

```
İstek → express.json() → logger → routes → dogrula (middleware) → controllers → utils/dosya.js → Yanıt
```

```
src/
├── app.js          → Express uygulaması; middleware sırası, rota bağlama, 404 ve hata yakalayıcı
├── server.js       → dotenv yapılandırması ve sunucuyu başlatma (PORT)
├── routes/         → URL yönlendirmeleri ve doğrulama middleware bağlantıları
├── controllers/    → İş mantığı: CRUD, filtreleme, sıralama, sayfalama, istatistikler
├── middleware/     → logger.js (erişim logu) ve dogrula.js (girdi doğrulama)
└── utils/          → dosya.js (korumalı JSON okuma, atomik + yedekli yazma)
```

Her katmanın tek bir sorumluluğu vardır: rotalar yalnızca yönlendirme yapar, controller'lar yalnızca iş mantığını bilir, middleware'ler yalnızca kesit (cross-cutting) işlerini üstlenir, utils ise yalnızca dosya erişiminden sorumludur.

# Veri Modeli

**Member (Ekip Üyesi)** — `data/members.json`:

```json
{
  "id": 1,
  "ad": "Zeynep Ozdemir",
  "eposta": "zeynep@taskflow.dev",
  "rol": "developer",
  "aktif": true,
  "olusturmaTarihi": "2026-12-04T20:16:52.772Z"
}
```

| Alan              | Açıklama                                       |
| ----------------- | ---------------------------------------------- |
| `id`              | Benzersiz sayısal kimlik (otomatik üretilir)   |
| `ad`              | Üye adı (en az 2 karakter)                     |
| `eposta`          | Benzersiz e-posta adresi                       |
| `rol`             | `developer`, `designer`, `pm`, `qa`            |
| `aktif`           | Üye aktif mi (`true` / `false`)                |
| `olusturmaTarihi` | Kayıt zamanı (ISO tarih)                       |

**Task (Görev)** — `data/tasks.json`:

```json
{
  "id": 1,
  "baslik": "Veritabanı yedekleme modülünü tamamla",
  "oncelik": "kritik",
  "durum": "devam_ediyor",
  "atananId": 1,
  "etiketler": ["backend", "guvenlik"],
  "aciklama": "Atomik yazma ve bak yedeği testleri",
  "sonTarih": "2026-11-20T18:00:00.000Z",
  "olusturmaTarihi": "2026-12-04T20:20:01.267Z",
  "guncellemeTarihi": null
}
```

| Alan               | Açıklama                                                        |
| ------------------ | --------------------------------------------------------------- |
| `id`               | Benzersiz sayısal kimlik (otomatik üretilir)                    |
| `baslik`           | Görev başlığı (en az 3 karakter)                                |
| `oncelik`          | `dusuk`, `orta`, `yuksek`, `kritik`                             |
| `durum`            | `beklemede`, `devam_ediyor`, `incelemede`, `tamamlandi`         |
| `atananId`         | Atanan üyenin ID'si; atanmamışsa `null`                         |
| `etiketler`        | Serbest etiket listesi                                          |
| `aciklama`         | Uzun açıklama                                                   |
| `sonTarih`         | Son teslim tarihi (ISO tarih); yoksa `null`                     |
| `olusturmaTarihi`  | Oluşturulma zamanı (ISO tarih)                                  |
| `guncellemeTarihi` | Son güncelleme zamanı; hiç güncellenmediyse `null`              |

İki model arasındaki ilişki, `Task.atananId` alanının `Member.id` alanına işaret etmesiyle kurulur; bu ilişki görev atama işlemlerinde aktif olarak doğrulanır.

