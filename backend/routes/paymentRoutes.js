const router = require('express').Router();
const controller = require('../controllers/paymentController');
const wrap = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

router.get('/:orderId', wrap(controller.get));
router.post('/:orderId/simulate', wrap(controller.simulate));

module.exports = router;
