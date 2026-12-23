/**
 * Định tuyến /api/account: hồ sơ, sổ địa chỉ và đánh giá của người dùng đã đăng nhập.
 */
const router = require('express').Router();
const controller = require('../controllers/accountController');
const wrap = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

router.put('/profile', wrap(controller.updateProfile));  // Cập nhật hồ sơ cá nhân

router.get('/addresses', wrap(controller.listAddresses));  // Danh sách địa chỉ
router.post('/addresses', wrap(controller.createAddress));  // Thêm địa chỉ
router.put('/addresses/:id', wrap(controller.updateAddress));  // Sửa địa chỉ
router.patch('/addresses/:id/default', wrap(controller.setDefaultAddress));  // Đặt địa chỉ mặc định
router.delete('/addresses/:id', wrap(controller.deleteAddress));  // Xóa địa chỉ

router.get('/reviews', wrap(controller.listMyReviews));  // Đánh giá của tôi
router.post('/reviews', wrap(controller.createReview));  // Gửi đánh giá món ăn

module.exports = router;
