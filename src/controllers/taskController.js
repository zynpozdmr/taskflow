const { veriOku, guvenliYaz } = require('../utils/dosya');

const DOSYA = 'tasks.json';
const UYE_DOSYASI = 'members.json';

const GECERLI_SIRALAMALAR = ['olusturmaTarihi', 'sonTarih', 'oncelik'];
const ONCELIK_SIRASI = { dusuk: 1, orta: 2, yuksek: 3, kritik: 4 };

function uyeVarMi(id) {
  return veriOku(UYE_DOSYASI).some((u) => u.id === id);
}

function tumGorevleriGetir(req, res) {
  const { durum, oncelik, atananId, etiket, arama, sirala, yon, sayfa, limit } = req.query;
  const hatalar = [];

  let atananIdSayi = null;
  if (atananId) {
    atananIdSayi = Number(atananId);
    if (!Number.isInteger(atananIdSayi) || atananIdSayi < 1) {
      hatalar.push('atananId parametresi pozitif bir tam sayı olmalıdır');
    }
  }

  if (sirala && !GECERLI_SIRALAMALAR.includes(sirala)) {
    hatalar.push('sirala parametresi yalnızca şu değerlerden biri olabilir: ' + GECERLI_SIRALAMALAR.join(', '));
  }

  if (yon && yon !== 'asc' && yon !== 'desc') {
    hatalar.push('yon parametresi yalnızca asc veya desc olabilir');
  }

  let sayfaSayi = 1;
  if (sayfa) {
    sayfaSayi = Number(sayfa);
    if (!Number.isInteger(sayfaSayi) || sayfaSayi < 1) {
      hatalar.push('sayfa parametresi pozitif bir tam sayı olmalıdır');
    }
  }

  let limitSayi = 10;
  if (limit) {
    limitSayi = Number(limit);
    if (!Number.isInteger(limitSayi) || limitSayi < 1) {
      hatalar.push('limit parametresi pozitif bir tam sayı olmalıdır');
    }
  }

  if (hatalar.length > 0) {
    return res.status(400).json({ basarili: false, hatalar });
  }

  let gorevler = veriOku(DOSYA);

  if (durum) {
    gorevler = gorevler.filter((g) => g.durum === durum);
  }

  if (oncelik) {
    gorevler = gorevler.filter((g) => g.oncelik === oncelik);
  }

  if (atananIdSayi !== null) {
    gorevler = gorevler.filter((g) => g.atananId === atananIdSayi);
  }

  if (etiket) {
    gorevler = gorevler.filter((g) => Array.isArray(g.etiketler) && g.etiketler.includes(etiket));
  }

  if (arama) {
    const aranan = arama.trim().toLowerCase();
    gorevler = gorevler.filter(
      (g) =>
        (g.baslik || '').toLowerCase().includes(aranan) ||
        (g.aciklama || '').toLowerCase().includes(aranan)
    );
  }

  // öncelik sırası: kritik > yuksek > orta > dusuk
  const siralamaAlani = sirala || 'olusturmaTarihi';
  const yonCarpani = yon === 'asc' ? 1 : -1;

  gorevler.sort((a, b) => {
    if (siralamaAlani === 'oncelik') {
      return (ONCELIK_SIRASI[a.oncelik] - ONCELIK_SIRASI[b.oncelik]) * yonCarpani;
    }
    const degerA = a[siralamaAlani];
    const degerB = b[siralamaAlani];
    if (!degerA && !degerB) return 0;
    if (!degerA) return 1; // tarihi olmayanlar en sona kalsın
    if (!degerB) return -1;
    if (degerA === degerB) return 0;
    return (degerA < degerB ? -1 : 1) * yonCarpani;
  });

  const toplam = gorevler.length;
  const toplamSayfa = Math.ceil(toplam / limitSayi);
  const baslangic = (sayfaSayi - 1) * limitSayi;

  return res.status(200).json({
    basarili: true,
    meta: { toplam, sayfa: sayfaSayi, limit: limitSayi, toplamSayfa },
    data: gorevler.slice(baslangic, baslangic + limitSayi),
  });
}

function gorevGetir(req, res) {
  const id = Number(req.params.id);
  const gorev = veriOku(DOSYA).find((g) => g.id === id);

  if (!gorev) {
    return res.status(404).json({ basarili: false, hata: 'Görev bulunamadı' });
  }

  return res.status(200).json({ basarili: true, data: gorev });
}

function gorevOlustur(req, res) {
  const { atananId } = req.body;

  if (atananId !== undefined && atananId !== null && !uyeVarMi(atananId)) {
    return res.status(404).json({ basarili: false, hata: 'Atanan ekip üyesi bulunamadı' });
  }

  const gorevler = veriOku(DOSYA);

  // silinen kayıtların ID'si tekrar kullanılmasın diye maxId + 1
  const maxId = gorevler.reduce((enBuyuk, g) => Math.max(enBuyuk, g.id), 0);
  const yeniGorev = {
    id: maxId + 1,
    baslik: req.body.baslik.trim(),
    oncelik: req.body.oncelik,
    durum: req.body.durum !== undefined ? req.body.durum : 'beklemede',
    atananId: atananId !== undefined ? atananId : null,
    etiketler: req.body.etiketler !== undefined ? req.body.etiketler : [],
    aciklama: req.body.aciklama !== undefined ? req.body.aciklama : '',
    sonTarih: req.body.sonTarih !== undefined ? req.body.sonTarih : null,
    olusturmaTarihi: new Date().toISOString(),
    guncellemeTarihi: null,
  };

  gorevler.push(yeniGorev);
  guvenliYaz(DOSYA, gorevler);

  return res.status(201).json({ basarili: true, mesaj: 'Görev oluşturuldu', data: yeniGorev });
}

function gorevGuncelle(req, res) {
  const id = Number(req.params.id);
  const gorevler = veriOku(DOSYA);
  const indeks = gorevler.findIndex((g) => g.id === id);

  if (indeks === -1) {
    return res.status(404).json({ basarili: false, hata: 'Görev bulunamadı' });
  }

  const { baslik, oncelik, durum, atananId } = req.body;

  if (atananId !== undefined && atananId !== null && !uyeVarMi(atananId)) {
    return res.status(404).json({ basarili: false, hata: 'Atanan ekip üyesi bulunamadı' });
  }

  const guncelGorev = { ...gorevler[indeks] };
  if (baslik !== undefined) guncelGorev.baslik = baslik.trim();
  if (oncelik !== undefined) guncelGorev.oncelik = oncelik;
  if (durum !== undefined) guncelGorev.durum = durum;
  if (atananId !== undefined) guncelGorev.atananId = atananId;
  guncelGorev.guncellemeTarihi = new Date().toISOString();

  gorevler[indeks] = guncelGorev;
  guvenliYaz(DOSYA, gorevler);

  return res.status(200).json({ basarili: true, mesaj: 'Görev güncellendi', data: guncelGorev });
}

function gorevSil(req, res) {
  const id = Number(req.params.id);
  const gorevler = veriOku(DOSYA);
  const indeks = gorevler.findIndex((g) => g.id === id);

  if (indeks === -1) {
    return res.status(404).json({ basarili: false, hata: 'Görev bulunamadı' });
  }

  const [silinenGorev] = gorevler.splice(indeks, 1);
  guvenliYaz(DOSYA, gorevler);

  return res.status(200).json({ basarili: true, mesaj: 'Görev silindi', data: silinenGorev });
}

function istatistikGetir(req, res) {
  const gorevler = veriOku(DOSYA);
  const simdi = new Date();

  const durumaGore = {};
  const onceligeGore = {};
  const uyelereGore = {};
  let gecikmisGorevSayisi = 0;

  for (const gorev of gorevler) {
    durumaGore[gorev.durum] = (durumaGore[gorev.durum] || 0) + 1;
    onceligeGore[gorev.oncelik] = (onceligeGore[gorev.oncelik] || 0) + 1;

    if (gorev.atananId !== null && gorev.atananId !== undefined) {
      uyelereGore[gorev.atananId] = (uyelereGore[gorev.atananId] || 0) + 1;
    }

    if (gorev.sonTarih && gorev.durum !== 'tamamlandi' && new Date(gorev.sonTarih) < simdi) {
      gecikmisGorevSayisi += 1;
    }
  }

  return res.status(200).json({
    basarili: true,
    data: {
      toplamGorev: gorevler.length,
      durumaGore: durumaGore,
      onceligeGore: onceligeGore,
      uyelereGore: uyelereGore,
      gecikmisGorevSayisi: gecikmisGorevSayisi,
    },
  });
}

module.exports = {
  tumGorevleriGetir,
  gorevGetir,
  gorevOlustur,
  gorevGuncelle,
  gorevSil,
  istatistikGetir,
};
