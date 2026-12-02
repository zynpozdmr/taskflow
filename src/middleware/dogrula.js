const GECERLI_ROLLER = ['developer', 'designer', 'pm', 'qa'];
const GECERLI_ONCELIKLER = ['dusuk', 'orta', 'yuksek', 'kritik'];
const GECERLI_DURUMLAR = ['beklemede', 'devam_ediyor', 'incelemede', 'tamamlandi'];
const UYE_ALANLARI = ['ad', 'eposta', 'rol', 'aktif'];
const GOREV_ALANLARI = ['baslik', 'oncelik', 'durum', 'atananId'];

function epostaGecerliMi(eposta) {
  return typeof eposta === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(eposta.trim());
}

function adKontrol(govde, hatalar) {
  if (typeof govde.ad !== 'string' || govde.ad.trim().length < 2) {
    hatalar.push('ad zorunludur ve en az 2 karakter olmalıdır');
  }
}

function epostaKontrol(govde, hatalar) {
  if (!epostaGecerliMi(govde.eposta)) {
    hatalar.push('eposta zorunludur ve geçerli bir e-posta adresi olmalıdır');
  }
}

function rolKontrol(govde, hatalar) {
  if (!GECERLI_ROLLER.includes(govde.rol)) {
    hatalar.push('rol zorunludur ve yalnızca şu değerlerden biri olabilir: ' + GECERLI_ROLLER.join(', '));
  }
}

function aktifKontrol(govde, hatalar) {
  if (typeof govde.aktif !== 'boolean') {
    hatalar.push('aktif yalnızca true veya false olabilir');
  }
}

function baslikKontrol(govde, hatalar) {
  if (typeof govde.baslik !== 'string' || govde.baslik.trim().length < 3) {
    hatalar.push('baslik zorunludur ve en az 3 karakter olmalıdır');
  }
}

function oncelikKontrol(govde, hatalar) {
  if (!GECERLI_ONCELIKLER.includes(govde.oncelik)) {
    hatalar.push('oncelik zorunludur ve yalnızca şu değerlerden biri olabilir: ' + GECERLI_ONCELIKLER.join(', '));
  }
}

function durumKontrol(govde, hatalar) {
  if (!GECERLI_DURUMLAR.includes(govde.durum)) {
    hatalar.push('durum yalnızca şu değerlerden biri olabilir: ' + GECERLI_DURUMLAR.join(', '));
  }
}

function atananIdKontrol(govde, hatalar) {
  const deger = govde.atananId;
  if (deger !== null && !(typeof deger === 'number' && Number.isInteger(deger) && deger > 0)) {
    hatalar.push('atananId sayısal bir ID veya null olmalıdır');
  }
}

function hataYolla(res, hatalar) {
  return res.status(400).json({ basarili: false, hatalar });
}

function uyeDogrula(req, res, next) {
  const govde = req.body || {};
  const hatalar = [];

  adKontrol(govde, hatalar);
  epostaKontrol(govde, hatalar);
  rolKontrol(govde, hatalar);

  if (hatalar.length > 0) {
    return hataYolla(res, hatalar);
  }
  next();
}

function uyeGuncellemeDogrula(req, res, next) {
  const govde = req.body || {};

  const gonderilen = UYE_ALANLARI.filter((alan) => alan in govde);
  if (gonderilen.length === 0) {
    return hataYolla(res, ['Güncellenecek en az bir alan gönderilmelidir: ' + UYE_ALANLARI.join(', ')]);
  }

  const hatalar = [];
  if ('ad' in govde) adKontrol(govde, hatalar);
  if ('eposta' in govde) epostaKontrol(govde, hatalar);
  if ('rol' in govde) rolKontrol(govde, hatalar);
  if ('aktif' in govde) aktifKontrol(govde, hatalar);

  if (hatalar.length > 0) {
    return hataYolla(res, hatalar);
  }
  next();
}

// durum ve atananId isteğe bağlı; gönderildiyse doğrulanır
function gorevDogrula(req, res, next) {
  const govde = req.body || {};
  const hatalar = [];

  baslikKontrol(govde, hatalar);
  oncelikKontrol(govde, hatalar);
  if ('durum' in govde) durumKontrol(govde, hatalar);
  if ('atananId' in govde) atananIdKontrol(govde, hatalar);

  if (hatalar.length > 0) {
    return hataYolla(res, hatalar);
  }
  next();
}

function gorevGuncellemeDogrula(req, res, next) {
  const govde = req.body || {};

  const gonderilen = GOREV_ALANLARI.filter((alan) => alan in govde);
  if (gonderilen.length === 0) {
    return hataYolla(res, ['Güncellenecek en az bir alan gönderilmelidir: ' + GOREV_ALANLARI.join(', ')]);
  }

  const hatalar = [];
  if ('baslik' in govde) baslikKontrol(govde, hatalar);
  if ('oncelik' in govde) oncelikKontrol(govde, hatalar);
  if ('durum' in govde) durumKontrol(govde, hatalar);
  if ('atananId' in govde) atananIdKontrol(govde, hatalar);

  if (hatalar.length > 0) {
    return hataYolla(res, hatalar);
  }
  next();
}

module.exports = { uyeDogrula, uyeGuncellemeDogrula, gorevDogrula, gorevGuncellemeDogrula };