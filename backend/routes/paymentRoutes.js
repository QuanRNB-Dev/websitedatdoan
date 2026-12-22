const router = require('express').Router();
const controller = require('../controllers/paymentController');
const wrap = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');

// VNPay gọi trực tiếp (không có token đăng nhập) nên phải đặt trước requireAuth
router.get('/vnpay/ipn', wrap(controller.vnpayIpn));
router.get('/vnpay/return', controller.vnpayReturn);

router.use(requireAuth);

router.get('/options', controller.options); // đặt trước '/:orderId'
router.get('/:orderId', wrap(controller.get));
router.post('/:orderId/simulate', wrap(controller.simulate));
router.post('/:orderId/vnpay', wrap(controller.createVnpay));

module.exports = router;
