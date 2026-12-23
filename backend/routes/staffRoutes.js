/**
 * Định tuyến /api/staff (nhân viên và quản trị viên): xử lý đơn hàng.
 */
const router = require('express').Router();
const controller = require('../controllers/staffController');
const wrap = require('../utils/asyncHandler');
const { requireAuth, requireRole } = require('../middleware/auth');

// Nhân viên và quản trị viên đều truy cập được
router.use(requireAuth, requireRole('staff', 'admin'));

router.get('/orders/summary', wrap(controller.summary));  // Đếm đơn theo trạng thái
router.get('/orders', wrap(controller.listOrders));  // Danh sách đơn
router.get('/orders/:id', wrap(controller.orderDetail));  // Chi tiết đơn
router.patch('/orders/:id/advance', wrap(controller.advanceStatus));  // Chuyển đơn sang bước tiếp theo
router.patch('/orders/:id/cancel', wrap(controller.cancelOrder));  // Hủy đơn
router.get('/customers/:id', wrap(controller.customerInfo));  // Thông tin khách đặt

module.exports = router;
