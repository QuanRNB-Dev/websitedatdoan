/**
 * Xử lý API thanh toán: tạo link VNPAY, nhận kết quả (IPN/return), thanh toán giả lập, xem trạng thái thanh toán.
 */
const crypto = require('crypto');
const Order = require('../models/orderModel');
const HttpError = require('../utils/httpError');
const vnpay = require('../utils/vnpay');
const { VNPAY, PAYMENT_SIMULATION } = require('../config/env');

/**
 * Thanh toán thật đi qua VNPay (createVnpay / vnpayIpn bên dưới).
 * simulate chỉ để test: giả lập quét mã thành công/thất bại, không có tiền thật.
 * Chỉ chạy khi PAYMENT_SIMULATION=true trong .env.
 */

// GET /api/payments/options - giao diện biết có hiện nút giả lập hay không
exports.options = (req, res) => {
    res.json({ success: true, data: { simulation: PAYMENT_SIMULATION } });
};

// POST /api/payments/:orderId/simulate - giả lập thanh toán thành công/thất bại (môi trường thử)
exports.simulate = async (req, res) => {
    if (!PAYMENT_SIMULATION) throw new HttpError(403, 'Chức năng giả lập thanh toán đang tắt');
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

// GET /api/payments/:orderId - trạng thái thanh toán của đơn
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

/* ============ VNPay ============ */

// POST /api/payments/:orderId/vnpay  -> trả về đường dẫn sang trang thanh toán VNPay
exports.createVnpay = async (req, res) => {
    if (!VNPAY.tmnCode || !VNPAY.hashSecret || !VNPAY.returnUrl) {
        throw new HttpError(503, 'Chưa cấu hình VNPay (VNP_TMN_CODE, VNP_HASH_SECRET, VNP_RETURN_URL)');
    }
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

    const paymentUrl = vnpay.buildPaymentUrl({
        txnRef: `${order.id}_${Date.now()}`, // mỗi lần thử một mã mới: VNPay từ chối mã trùng
        amount: order.total,
        orderInfo: `Thanh toan don hang ${order.order_code}`,
        ipAddr: req.ip
    });
    res.json({ success: true, data: { paymentUrl } });
};

// GET /api/payments/vnpay/ipn  -> máy chủ VNPay gọi để báo kết quả. Chỉ ở đây mới cập nhật DB.
exports.vnpayIpn = async (req, res) => {
    const q = req.query;
    try {
        if (!vnpay.verify(q)) return res.json({ RspCode: '97', Message: 'Invalid signature' });

        const order = await Order.findById(vnpay.orderIdFromTxnRef(q.vnp_TxnRef));
        if (!order) return res.json({ RspCode: '01', Message: 'Order not found' });
        if (Number(q.vnp_Amount) !== Math.round(Number(order.total) * 100)) {
            return res.json({ RspCode: '04', Message: 'Invalid amount' });
        }
        if (order.payment_status === 'paid') {
            return res.json({ RspCode: '02', Message: 'Order already confirmed' });
        }

        if (q.vnp_ResponseCode === '00' && q.vnp_TransactionStatus === '00') {
            await Order.markPaid(order.id, String(q.vnp_TransactionNo));
        } else {
            await Order.markPaymentFailed(order.id);
        }
        res.json({ RspCode: '00', Message: 'Confirm Success' });
    } catch (error) {
        console.error('Lỗi xử lý IPN VNPay:', error);
        res.json({ RspCode: '99', Message: 'Unknown error' });
    }
};

// GET /api/payments/vnpay/return  -> trình duyệt quay về. Chỉ chuyển trang, KHÔNG cập nhật DB
// (người dùng có thể sửa tham số trên URL).
exports.vnpayReturn = (req, res) => {
    const ok = vnpay.verify(req.query) && req.query.vnp_ResponseCode === '00';
    const orderId = vnpay.orderIdFromTxnRef(req.query.vnp_TxnRef) || '';
    res.redirect(`/pages/order-success.html?id=${orderId}&vnpay=${ok ? 'success' : 'fail'}`);
};
