const fs = require('fs');
const path = require('path');

const LOG_KLASOR = path.join(__dirname, '../../logs');
const LOG_DOSYA = path.join(LOG_KLASOR, 'erisim.log');

fs.mkdirSync(LOG_KLASOR, { recursive: true });

function logger(req, res, next) {
  const baslangic = Date.now();

  res.on('finish', () => {
    const sure = Date.now() - baslangic;
    const satir = `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} ${sure}ms\n`;

    console.log(satir.trim());
    fs.appendFile(LOG_DOSYA, satir, () => {});
  });

  next();
}

module.exports = logger;