const router = require('express').Router();
const controller = require('../controllers/staffController');
const wrap = require('../utils/asyncHandler');
const { requireAuth, requireRole } = require('../middleware/auth');

// Nhân viên và quản trị viên đều truy cập được
router.use(requireAuth, requireRole('staff', 'admin'));

router.get('/orders/summary', wrap(controller.summary));
router.get('/orders', wrap(controller.listOrders));
router.get('/orders/:id', wrap(controller.orderDetail));
router.patch('/orders/:id/advance', wrap(controller.advanceStatus));
router.patch('/orders/:id/cancel', wrap(controller.cancelOrder));
router.get('/customers/:id', wrap(controller.customerInfo));

module.exports = router;
