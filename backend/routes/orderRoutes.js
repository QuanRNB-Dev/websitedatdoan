/**
 * Định tuyến /api/orders: đặt hàng và theo dõi đơn của khách.
 */
const router = require('express').Router();
const controller = require('../controllers/orderController');
const wrap = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

router.post('/', wrap(controller.create));  // Đặt hàng
router.get('/', wrap(controller.listMine));  // Đơn hàng của tôi
router.get('/:id', wrap(controller.detail));  // Chi tiết đơn
router.patch('/:id/cancel', wrap(controller.cancel));  // Khách hủy đơn
router.patch('/:id/received', wrap(controller.confirmReceived));  // Khách xác nhận đã nhận hàng

module.exports = router;
