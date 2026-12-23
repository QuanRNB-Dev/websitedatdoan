/**
 * Xử lý API nhân viên: xem/lọc đơn hàng, thống kê số đơn, chuyển trạng thái, hủy đơn, xem thông tin khách.
 */
const Order = require('../models/orderModel');
const User = require('../models/userModel');
const db = require('../config/db');
const HttpError = require('../utils/httpError');
const { serializeOrder } = require('./orderController');

// GET /api/staff/orders - danh sách đơn có lọc
exports.listOrders = async (req, res) => {
    const result = await Order.search({
        status: req.query.status || undefined,
        keyword: (req.query.q || '').trim() || undefined,
        fromDate: req.query.from || undefined,
        toDate: req.query.to || undefined,
        page: Number(req.query.page) || 1,
        limit: Number(req.query.limit) || 15
    });

    res.json({
        success: true,
        data: result.items.map((o) => ({
            id: o.id,
            orderCode: o.order_code,
            customerName: o.customer_name,
            receiverName: o.receiver_name,
            receiverPhone: o.receiver_phone,
            total: o.total,
            status: o.status,
            statusLabel: Order.STATUS_LABEL[o.status],
            paymentMethod: o.payment_method,
            paymentStatus: o.payment_status,
            itemCount: o.item_count,
            lastHandler: o.last_handler || null,
            createdAt: o.created_at
        })),
        pagination: {
            page: result.page, limit: result.limit, total: result.total,
            totalPages: Math.ceil(result.total / result.limit) || 1
        }
    });
};

// GET /api/staff/orders/summary?from=&to= - số đơn theo trạng thái, tổng đơn và doanh thu trong khoảng thời gian
exports.summary = async (req, res) => {
    const range = { fromDate: req.query.from || undefined, toDate: req.query.to || undefined };
    const [counts, stats] = await Promise.all([Order.countByStatus(range), Order.getStatistics(range)]);
    res.json({
        success: true,
        data: { ...counts, orderCount: stats.totals.order_count, revenue: Number(stats.totals.revenue) }
    });
};

// GET /api/staff/orders/:id - chi tiết đơn
exports.orderDetail = async (req, res) => {
    const order = await Order.findById(Number(req.params.id));
    if (!order) throw new HttpError(404, 'Không tìm thấy đơn hàng');

    const [items, history, payment] = await Promise.all([
        Order.getItems(order.id), Order.getHistory(order.id), Order.getPayment(order.id)
    ]);

    res.json({ success: true, data: serializeOrder(order, items, history, payment) });
};

// PATCH /api/staff/orders/:id/advance - chuyển sang trạng thái kế tiếp
exports.advanceStatus = async (req, res) => {
    const order = await Order.findById(Number(req.params.id));
    if (!order) throw new HttpError(404, 'Không tìm thấy đơn hàng');

    const next = Order.NEXT_STATUS[order.status];
    if (!next) {
        throw new HttpError(400, `Đơn hàng ở trạng thái "${Order.STATUS_LABEL[order.status]}" không thể xử lý tiếp`);
    }

    // Đơn thanh toán online (VNPay) phải được thanh toán xong mới được xác nhận
    if (order.status === 'pending' && order.payment_method !== 'cod' && order.payment_status !== 'paid') {
        throw new HttpError(402, `Đơn hàng ${order.order_code} chưa được thanh toán qua VNPay. `
            + 'Chỉ xác nhận sau khi khách thanh toán thành công.');
    }

    const ok = await Order.changeStatus({
        orderId: order.id, fromStatus: order.status, toStatus: next,
        userId: req.user.id, note: req.body.note || null
    });
    if (!ok) throw new HttpError(409, 'Trạng thái đơn hàng đã thay đổi, vui lòng tải lại trang');

    res.json({
        success: true,
        message: `Đã chuyển đơn hàng sang "${Order.STATUS_LABEL[next]}"`,
        data: { status: next, statusLabel: Order.STATUS_LABEL[next] }
    });
};

// PATCH /api/staff/orders/:id/cancel - nhân viên hủy đơn
exports.cancelOrder = async (req, res) => {
    const reason = typeof req.body.reason === 'string' ? req.body.reason.trim() : '';
    if (reason.length < 3) throw new HttpError(400, 'Vui lòng nhập lý do hủy đơn');

    const order = await Order.findById(Number(req.params.id));
    if (!order) throw new HttpError(404, 'Không tìm thấy đơn hàng');
    if (!Order.CANCELLABLE.includes(order.status)) {
        throw new HttpError(400, 'Không thể hủy đơn hàng ở trạng thái hiện tại');
    }

    const ok = await Order.changeStatus({
        orderId: order.id, fromStatus: order.status, toStatus: 'cancelled',
        userId: req.user.id, note: reason.slice(0, 255)
    });
    if (!ok) throw new HttpError(409, 'Trạng thái đơn hàng đã thay đổi, vui lòng tải lại trang');

    res.json({ success: true, message: 'Đã hủy đơn hàng' });
};

// GET /api/staff/customers/:id - kiểm tra thông tin khách hàng của một đơn
exports.customerInfo = async (req, res) => {
    const user = await User.findById(Number(req.params.id));
    if (!user) throw new HttpError(404, 'Không tìm thấy khách hàng');

    const [[stats]] = await db.query(
        `SELECT COUNT(*) AS order_count,
                COALESCE(SUM(CASE WHEN status = 'completed' THEN total ELSE 0 END), 0) AS total_spent,
                COALESCE(SUM(status = 'cancelled'), 0) AS cancelled_count
         FROM orders WHERE user_id = ?`, [user.id]);

    res.json({
        success: true,
        data: {
            id: user.id, fullName: user.full_name, email: user.email, phone: user.phone,
            status: user.status, createdAt: user.created_at,
            orderCount: stats.order_count,
            totalSpent: Number(stats.total_spent),
            cancelledCount: stats.cancelled_count
        }
    });
};
