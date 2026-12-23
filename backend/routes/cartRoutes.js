/**
 * Định tuyến /api/cart: giỏ hàng của người dùng đã đăng nhập.
 */
const router = require('express').Router();
const controller = require('../controllers/cartController');
const wrap = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

router.get('/', wrap(controller.get));  // Xem giỏ hàng
router.post('/items', wrap(controller.addItem));  // Thêm món vào giỏ
router.put('/items/:productId', wrap(controller.updateItem));  // Sửa số lượng/tùy chọn
router.delete('/items/:productId', wrap(controller.removeItem));  // Xóa một món
router.delete('/', wrap(controller.clear));  // Xóa cả giỏ
router.post('/merge', wrap(controller.merge));  // Gộp giỏ của khách vãng lai sau khi đăng nhập
router.post('/apply-promotion', wrap(controller.applyPromotion));  // Áp dụng mã giảm giá

module.exports = router;
