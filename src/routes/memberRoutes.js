const express = require('express');
const { uyeDogrula, uyeGuncellemeDogrula } = require('../middleware/dogrula');
const { tumUyeleriGetir, uyeGetir, uyeOlustur, uyeGuncelle, uyeSil } = require('../controllers/memberController');

const router = express.Router();

router.get('/', tumUyeleriGetir);
router.get('/:id', uyeGetir);
router.post('/', uyeDogrula, uyeOlustur);
router.put('/:id', uyeGuncellemeDogrula, uyeGuncelle);
router.patch('/:id', uyeGuncellemeDogrula, uyeGuncelle);
router.delete('/:id', uyeSil);

module.exports = router;