/**
 * Định tuyến /api/auth: đăng ký, đăng nhập, quên/đặt lại/đổi mật khẩu.
 */
const router = require('express').Router();
const controller = require('../controllers/authController');
const wrap = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');

router.post('/register', wrap(controller.register));  // Đăng ký
router.post('/login', wrap(controller.login));  // Đăng nhập
router.get('/me', requireAuth, wrap(controller.me));  // Lấy thông tin người đang đăng nhập
router.post('/forgot-password', wrap(controller.forgotPassword));  // Gửi yêu cầu quên mật khẩu
router.post('/reset-password', wrap(controller.resetPassword));  // Đặt lại mật khẩu bằng mã
router.post('/change-password', requireAuth, wrap(controller.changePassword));  // Đổi mật khẩu

module.exports = router;
