const { veriOku, guvenliYaz } = require('../utils/dosya');

const DOSYA = 'members.json';

function tumUyeleriGetir(req, res) {
  let uyeler = veriOku(DOSYA);
  const { rol, aktif } = req.query;

  if (rol) {
    uyeler = uyeler.filter((u) => u.rol === rol);
  }

  if (aktif !== undefined) {
    if (aktif !== 'true' && aktif !== 'false') {
      return res.status(400).json({
        basarili: false,
        hatalar: ['aktif parametresi yalnızca true veya false olabilir'],
      });
    }
    const aktifMi = aktif === 'true';
    uyeler = uyeler.filter((u) => u.aktif === aktifMi);
  }

  return res.status(200).json({ basarili: true, data: uyeler });
}

function uyeGetir(req, res) {
  const id = Number(req.params.id);
  const uye = veriOku(DOSYA).find((u) => u.id === id);

  if (!uye) {
    return res.status(404).json({ basarili: false, hata: 'Üye bulunamadı' });
  }

  return res.status(200).json({ basarili: true, data: uye });
}

function uyeOlustur(req, res) {
  const uyeler = veriOku(DOSYA);
  const eposta = req.body.eposta.trim();

  if (uyeler.some((u) => u.eposta === eposta)) {
    return res.status(409).json({ basarili: false, hata: 'Bu e-posta ile kayıtlı bir üye zaten var' });
  }

  // silinen kayıtların ID'si tekrar kullanılmasın diye maxId + 1
  const maxId = uyeler.reduce((enBuyuk, u) => Math.max(enBuyuk, u.id), 0);
  const yeniUye = {
    id: maxId + 1,
    ad: req.body.ad.trim(),
    eposta,
    rol: req.body.rol,
    aktif: true,
    olusturmaTarihi: new Date().toISOString(),
  };

  uyeler.push(yeniUye);
  guvenliYaz(DOSYA, uyeler);

  return res.status(201).json({ basarili: true, mesaj: 'Üye oluşturuldu', data: yeniUye });
}

function uyeGuncelle(req, res) {
  const id = Number(req.params.id);
  const uyeler = veriOku(DOSYA);
  const indeks = uyeler.findIndex((u) => u.id === id);

  if (indeks === -1) {
    return res.status(404).json({ basarili: false, hata: 'Üye bulunamadı' });
  }

  const { ad, eposta, rol, aktif } = req.body;

  if (eposta !== undefined && uyeler.some((u) => u.id !== id && u.eposta === eposta.trim())) {
    return res.status(409).json({ basarili: false, hata: 'Bu e-posta başka bir üyeye ait' });
  }

  const guncelUye = { ...uyeler[indeks] };
  if (ad !== undefined) guncelUye.ad = ad.trim();
  if (eposta !== undefined) guncelUye.eposta = eposta.trim();
  if (rol !== undefined) guncelUye.rol = rol;
  if (aktif !== undefined) guncelUye.aktif = aktif;

  uyeler[indeks] = guncelUye;
  guvenliYaz(DOSYA, uyeler);

  return res.status(200).json({ basarili: true, mesaj: 'Üye güncellendi', data: guncelUye });
}

function uyeSil(req, res) {
  const id = Number(req.params.id);
  const uyeler = veriOku(DOSYA);
  const indeks = uyeler.findIndex((u) => u.id === id);

  if (indeks === -1) {
    return res.status(404).json({ basarili: false, hata: 'Üye bulunamadı' });
  }

  const [silinenUye] = uyeler.splice(indeks, 1);
  guvenliYaz(DOSYA, uyeler);

  return res.status(200).json({ basarili: true, mesaj: 'Üye silindi', data: silinenUye });
}

module.exports = { tumUyeleriGetir, uyeGetir, uyeOlustur, uyeGuncelle, uyeSil };