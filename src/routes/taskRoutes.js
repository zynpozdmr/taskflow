const express = require('express');
const { gorevDogrula, gorevGuncellemeDogrula } = require('../middleware/dogrula');
const {
  tumGorevleriGetir,
  gorevGetir,
  gorevOlustur,
  gorevGuncelle,
  gorevSil,
  istatistikGetir,
} = require('../controllers/taskController');

const router = express.Router();

router.get('/', tumGorevleriGetir);
// statik rota /:id ile çakışmasın diye önce tanımlanmalı
router.get('/istatistikler', istatistikGetir);
router.get('/:id', gorevGetir);
router.post('/', gorevDogrula, gorevOlustur);
router.put('/:id', gorevGuncellemeDogrula, gorevGuncelle);
router.patch('/:id', gorevGuncellemeDogrula, gorevGuncelle);
router.delete('/:id', gorevSil);

module.exports = router;
