const crypto = require('crypto');
const Order = require('../models/orderModel');
const HttpError = require('../utils/httpError');

/**
 * LƯU Ý: dự án chưa tích hợp cổng thanh toán thật.
 * Thanh toán bằng ví điện tử / thẻ ở đây là MÔ PHỎNG: hệ thống tự sinh mã
 * giao dịch và cập nhật trạng thái, không có giao dịch tiền thật nào diễn ra.
 * Khi triển khai thật cần thay bằng VNPay / MoMo / ZaloPay và xác thực chữ ký.
 */

// POST /api/payments/:orderId/simulate
exports.simulate = async (req, res) => {
    const order = await Order.findById(Number(req.params.orderId));
    if (!order) throw new HttpError(404, 'Không tìm thấy đơn hàng');
    if (order.user_id !== Number(req.user.id)) {
        throw new HttpError(403, 'Bạn không có quyền thanh toán đơn hàng này');
    }
    if (order.payment_method === 'cod') {
        throw new HttpError(400, 'Đơn hàng này thanh toán khi nhận hàng');
    }
    if (order.payment_status === 'paid') {
        throw new HttpError(400, 'Đơn hàng đã được thanh toán');
    }
    if (order.status === 'cancelled') {
        throw new HttpError(400, 'Đơn hàng đã bị hủy');
    }

    const outcome = req.body && req.body.outcome === 'fail' ? 'fail' : 'success';

    if (outcome === 'fail') {
        await Order.markPaymentFailed(order.id);
        throw new HttpError(400, 'Thanh toán không thành công. Vui lòng thử lại hoặc chọn phương thức khác.');
    }

    const transactionRef = 'SIM' + crypto.randomBytes(6).toString('hex').toUpperCase();
    await Order.markPaid(order.id, transactionRef);

    res.json({
        success: true,
        message: 'Thanh toán thành công (giao dịch mô phỏng)',
        data: { orderCode: order.order_code, transactionRef, amount: order.total, simulated: true }
    });
};

// GET /api/payments/:orderId
exports.get = async (req, res) => {
    const order = await Order.findById(Number(req.params.orderId));
    if (!order) throw new HttpError(404, 'Không tìm thấy đơn hàng');

    const isOwner = order.user_id === Number(req.user.id);
    const isStaff = ['staff', 'admin'].includes(req.user.role);
    if (!isOwner && !isStaff) throw new HttpError(403, 'Bạn không có quyền xem thông tin này');

    const payment = await Order.getPayment(order.id);
    res.json({
        success: true,
        data: {
            orderCode: order.order_code,
            method: order.payment_method,
            paymentStatus: order.payment_status,
            amount: order.total,
            transactionRef: payment ? payment.transaction_ref : null,
            paidAt: payment && payment.status === 'success' ? payment.created_at : null
        }
    });
};
