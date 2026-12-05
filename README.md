# TaskFlow — Ekip ve Görev Yönetim REST API'si

TaskFlow, yazılım geliştirme ekiplerinin ekip üyelerini ve sprint görevlerini tek bir yerden yönetmesini sağlayan sade bir REST API'dir. Node.js + Express ile geliştirilmiştir ve verilerini JSON dosyalarında saklar; bu yüzden ek bir veritabanı kurulumu gerektirmez.

# Gereksinimler

- Node.js (18 ve üzeri önerilir)
- npm (Node.js ile birlikte kurulur)
- Git

# Kurulum ve Çalıştırma

# 1. Projeyi klonlayın

```bash
git clone https://github.com/zynpozdmr/taskflow.git
cd taskflow
```

# 2. Bağımlılıkları yükleyin

```bash
npm install
```

# 3. Ortam dosyasını oluşturun

`.env.example` dosyasını `.env` adıyla kopyalayın:

```bash
# Windows (PowerShell)
copy .env.example .env

# Linux / macOS
cp .env.example .env
```

Ardından `.env` dosyasını istediğiniz gibi düzenleyin:

```env
PORT=3000
NODE_ENV=development
```

> Not: `PORT` tanımlanmazsa sunucu varsayılan olarak **3000** portunda çalışır.

# 4. Sunucuyu başlatın

Geliştirme sırasında (dosya kaydedince otomatik yeniden başlatır):

```bash
npm run dev
```

Normal çalıştırma için:

```bash
npm start
```

Sunucu `http://localhost:3000` adresinde çalışır. Çalıştığını kontrol etmek için:

```bash
curl http://localhost:3000
# → {"basarili":true,"mesaj":" taskflow çalışıyor"}
```

# Klasör Yapısı

```
taskflow/
├── src/
│   ├── app.js                  # Express uygulaması ve middleware sırası
│   ├── server.js               # Sunucuyu başlatır (PORT ayarı)
│   ├── routes/                 # URL yönlendirmeleri
│   │   ├── memberRoutes.js     # /api/members rotaları
│   │   └── taskRoutes.js       # /api/tasks rotaları
│   ├── controllers/            # İş mantığı (CRUD, filtreleme, sıralama, sayfalama)
│   │   ├── memberController.js
│   │   └── taskController.js
│   ├── middleware/
│   │   ├── logger.js           # İstekleri logs/erisim.log dosyasına kaydeder
│   │   └── dogrula.js          # Girdi doğrulama (hatalıysa 400 döner)
│   └── utils/
│       └── dosya.js            # JSON okuma/yazma (atomik yazma + .bak yedeği)
├── data/                       # members.json ve tasks.json (veriler burada tutulur)
├── logs/                       # erisim.log (erişim kayıtları)
├── .env.example                # Örnek ortam değişkenleri
└── package.json
```

# API Endpoint'leri

Tüm yanıtlar ortak bir formatta döner:

- Başarılı: `{ "basarili": true, "mesaj": "...", "data": ... }`
- Hatalı: `{ "basarili": false, "hata": "...", "hatalar": [...] }`

# `/api/members` — Ekip Üyeleri

| Metot  | Endpoint          | Açıklama                                                                                  |
| ------ | ----------------- | ----------------------------------------------------------------------------------------- |
| GET    | /api/members      | Tüm üyeleri listeler. `?rol=developer` ve `?aktif=true` filtreleri kullanılabilir.        |
| GET    | /api/members/:id  | Belirtilen ID'ye sahip üyeyi getirir.                                                     |
| POST   | /api/members      | Yeni üye oluşturur. `ad`, `eposta` ve `rol` zorunludur.                                   |
| PUT    | /api/members/:id  | Üyeyi günceller (`ad`, `eposta`, `rol`, `aktif` alanlarından en az biri gönderilmelidir). |
| PATCH  | /api/members/:id  | Üyeyi kısmen günceller.                                                                   |
| DELETE | /api/members/:id  | Üyeyi siler.                                                                              |

Üye oluşturma örneği:

```bash
curl -X POST http://localhost:3000/api/members -H "Content-Type: application/json" -d '{"ad": "Ali Yilmaz", "eposta": "ali@taskflow.dev", "rol": "developer"}'
```

# `/api/tasks` — Görevler

| Metot  | Endpoint                 | Açıklama                                                              |
| ------ | ------------------------ | --------------------------------------------------------------------- |
| GET    | /api/tasks               | Tüm görevleri listeler (filtreleme, sıralama ve sayfalama destekli).  |
| GET    | /api/tasks/istatistikler | Sprint istatistiklerini döner (durum, öncelik ve üye dağılımı).       |
| GET    | /api/tasks/:id           | Belirtilen ID'ye sahip görevi getirir.                                |
| POST   | /api/tasks               | Yeni görev oluşturur. `baslik` ve `oncelik` zorunludur.               |
| PUT    | /api/tasks/:id           | Görevi günceller (en az bir alan gönderilmelidir).                    |
| PATCH  | /api/tasks/:id           | Görevi kısmen günceller.                                              |
| DELETE | /api/tasks/:id           | Görevi siler.                                                          |

`GET /api/tasks` sorgu parametreleri:

| Parametre | Açıklama                                                         | Varsayılan      |
| --------- | ---------------------------------------------------------------- | --------------- |
| durum     | `beklemede`, `devam_ediyor`, `incelemede`, `tamamlandi`          | —               |
| oncelik   | `dusuk`, `orta`, `yuksek`, `kritik`                              | —               |
| atananId  | Belirli bir üyeye atanmış görevler                              | —               |
| etiket    | Bu etikete sahip görevler                                       | —               |
| arama     | Başlık ve açıklama içinde metin arar                             | —               |
| sirala    | `olusturmaTarihi`, `sonTarih` veya `oncelik`                     | olusturmaTarihi |
| yon       | `asc` (artan) veya `desc` (azalan)                               | desc            |
| sayfa     | Sayfa numarası                                                   | 1               |
| limit     | Sayfa başına kayıt sayısı                                        | 10              |

Örnek:

```bash
curl "http://localhost:3000/api/tasks?durum=devam_ediyor&sirala=oncelik&yon=asc&sayfa=1&limit=5"
```

> Not: Görev oluştururken veya güncellerken `atananId` gönderirseniz, bu ID'ye sahip bir üye yoksa istek `404` ile reddedilir.

# Daha Fazla Bilgi

Projenin amacı, senaryosu, özellikleri ve mimarisi hakkında ayrıntılı bilgi için [PROJE_TANITIMI.md](PROJE_TANITIMI.md) dosyasına bakabilirsiniz.
