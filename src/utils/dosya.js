const fs = require('fs');
const path = require('path');

const DATA_KLASOR = path.join(__dirname, '../../data');

function tamYol(dosyaAdi) {
  return path.join(DATA_KLASOR, dosyaAdi);
}

function veriOku(dosyaAdi) {
  try {
    return JSON.parse(fs.readFileSync(tamYol(dosyaAdi), 'utf8'));
  } catch (hata) {
    if (hata.code === 'ENOENT' || hata instanceof SyntaxError) {
      return [];
    }
    throw hata;
  }
}

// atomik yazma: .bak yedeği -> .tmp -> rename
function guvenliYaz(dosyaAdi, veri) {
  const asilYol = tamYol(dosyaAdi);
  const geciciYol = asilYol + '.tmp';
  const yedekYol = asilYol + '.bak';

  fs.mkdirSync(DATA_KLASOR, { recursive: true });

  if (fs.existsSync(asilYol)) {
    fs.copyFileSync(asilYol, yedekYol);
  }

  fs.writeFileSync(geciciYol, JSON.stringify(veri, null, 2), 'utf8');
  fs.renameSync(geciciYol, asilYol);
}

module.exports = { veriOku, guvenliYaz };