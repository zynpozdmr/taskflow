const express = require('express');
const logger = require('./middleware/logger');
const memberRoutes = require('./routes/memberRoutes');
const taskRoutes = require('./routes/taskRoutes');

const app = express();

app.use(express.json());
app.use(logger);

app.get('/', (req, res) => {
  return res.status(200).json({ basarili: true, mesaj: ' taskflow çalışıyor' });
});

app.use('/api/members', memberRoutes);
app.use('/api/tasks', taskRoutes);

app.use((req, res) => {
  return res.status(404).json({ basarili: false, hata: 'İstek bulunamadı' });
});

app.use((hata, req, res, next) => {
  console.error(hata);
  return res.status(500).json({ basarili: false, hata: 'Sunucu hatası' });
});

module.exports = app;