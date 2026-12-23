/**
 * Định tuyến /api/payments: thanh toán đơn hàng (VNPAY và thanh toán giả lập).
 */
const router = require('express').Router();
const controller = require('../controllers/paymentController');
const wrap = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');

// VNPay gọi trực tiếp (không có token đăng nhập) nên phải đặt trước requireAuth
router.get('/vnpay/ipn', wrap(controller.vnpayIpn));
router.get('/vnpay/return', controller.vnpayReturn);  // VNPAY chuyển khách về sau khi thanh toán

router.use(requireAuth);

router.get('/options', controller.options); // đặt trước '/:orderId'
router.get('/:orderId', wrap(controller.get));  // Trạng thái thanh toán của đơn
router.post('/:orderId/simulate', wrap(controller.simulate));  // Thanh toán giả lập (môi trường thử)
router.post('/:orderId/vnpay', wrap(controller.createVnpay));  // Tạo link thanh toán VNPAY

module.exports = router;
