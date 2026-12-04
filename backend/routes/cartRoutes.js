const router = require('express').Router();
const controller = require('../controllers/cartController');
const wrap = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

router.get('/', wrap(controller.get));
router.post('/items', wrap(controller.addItem));
router.put('/items/:productId', wrap(controller.updateItem));
router.delete('/items/:productId', wrap(controller.removeItem));
router.delete('/', wrap(controller.clear));
router.post('/merge', wrap(controller.merge));
router.post('/apply-promotion', wrap(controller.applyPromotion));

module.exports = router;
