const Order = require('../models/orderModel');
const Cart = require('../models/cartModel');
const Store = require('../models/storeModel');
const Promotion = require('../models/promotionModel');
const Address = require('../models/addressModel');
const HttpError = require('../utils/httpError');
const { isPhone, normalizePhone } = require('../utils/validators');

const PAYMENT_METHODS = ['cod', 'ewallet', 'card'];

function serializeOrder(order, items, history, payment) {
    return {
        id: order.id,
        orderCode: order.order_code,
        receiverName: order.receiver_name,
        receiverPhone: order.receiver_phone,
        deliveryAddress: order.delivery_address,
        note: order.note,
        subtotal: order.subtotal,
        deliveryFee: order.delivery_fee,
        discount: order.discount_amount,
        total: order.total,
        promotionCode: order.promotion_code || null,
        paymentMethod: order.payment_method,
        paymentStatus: order.payment_status,
        status: order.status,
        statusLabel: Order.STATUS_LABEL[order.status],
        cancelReason: order.cancel_reason,
        createdAt: order.created_at,
        customer: order.customer_name
            ? { name: order.customer_name, email: order.customer_email, phone: order.customer_phone }
            : undefined,
        items: (items || []).map((i) => ({
            productId: i.product_id,
            name: i.product_name,
            imageUrl: i.product_image,
            unitPrice: i.unit_price,
            quantity: i.quantity,
            lineTotal: i.line_total
        })),
        history: (history || []).map((h) => ({
            status: h.status,
            statusLabel: Order.STATUS_LABEL[h.status],
            note: h.note,
            changedBy: h.changed_by_name,
            createdAt: h.created_at
        })),
        payment: payment || null
    };
}

// POST /api/orders - đặt hàng từ giỏ hàng hiện tại
exports.create = async (req, res) => {
    const { addressId, receiverName, receiverPhone, deliveryAddress, note, paymentMethod, promotionCode } = req.body || {};

    const method = PAYMENT_METHODS.includes(paymentMethod) ? paymentMethod : null;
    if (!method) throw new HttpError(400, 'Vui lòng chọn phương thức thanh toán');

    const store = await Store.get();
    if (store && !store.is_open) {
        throw new HttpError(400, 'Cửa hàng đang tạm ngưng nhận đơn. Vui lòng quay lại sau.');
    }

    // Thông tin giao hàng: lấy từ sổ địa chỉ hoặc do khách nhập trực tiếp
    let receiver;
    if (addressId) {
        const address = await Address.findById(Number(addressId), req.user.id);
        if (!address) throw new HttpError(404, 'Không tìm thấy địa chỉ giao hàng');
        receiver = {
            name: address.receiver_name,
            phone: address.receiver_phone,
            address: [address.address_line, address.ward, address.district, address.city]
                .filter(Boolean).join(', ')
        };
    } else {
        if (typeof receiverName !== 'string' || receiverName.trim().length < 2) {
            throw new HttpError(400, 'Vui lòng nhập tên người nhận');
        }
        if (!isPhone(receiverPhone)) throw new HttpError(400, 'Số điện thoại người nhận không hợp lệ');
        if (typeof deliveryAddress !== 'string' || deliveryAddress.trim().length < 5) {
            throw new HttpError(400, 'Vui lòng nhập địa chỉ giao hàng');
        }
        receiver = {
            name: receiverName.trim(),
            phone: normalizePhone(receiverPhone),
            address: deliveryAddress.trim().slice(0, 500)
        };
    }

    // Lấy giỏ hàng và kiểm tra lại từng món
    const cartItems = await Cart.getItems(req.user.id);
    if (cartItems.length === 0) throw new HttpError(400, 'Giỏ hàng đang trống');

    const unavailable = cartItems.filter((item) => !item.is_available);
    if (unavailable.length) {
        throw new HttpError(400,
            `Món "${unavailable[0].name}" đã ngừng phục vụ. Vui lòng xóa khỏi giỏ hàng.`);
    }

    const subtotal = cartItems.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
    const deliveryFee = store ? store.delivery_fee : 0;

    // Kiểm tra lại mã giảm giá ở phía máy chủ
    let promotion = null;
    if (promotionCode) {
        const found = await Promotion.findActiveByCode(promotionCode);
        const result = Promotion.calculateDiscount(found, subtotal);
        if (result.error) throw new HttpError(400, result.error);
        promotion = { id: found.id, discount: result.discount };
    }

    const created = await Order.createOrder({
        userId: req.user.id,
        receiver,
        items: cartItems.map((item) => ({ productId: item.product_id, quantity: item.quantity })),
        deliveryFee,
        promotion,
        paymentMethod: method,
        note: typeof note === 'string' ? note.trim().slice(0, 255) : null
    });

    res.status(201).json({
        success: true,
        message: 'Đặt hàng thành công',
        data: {
            id: created.id,
            orderCode: created.orderCode,
            total: created.total,
            paymentMethod: method,
            // Đơn COD không cần bước thanh toán, các cách khác chuyển sang trang thanh toán
            requiresPayment: method !== 'cod'
        }
    });
};

// GET /api/orders - đơn hàng của khách đang đăng nhập
exports.listMine = async (req, res) => {
    const result = await Order.search({
        userId: req.user.id,
        status: req.query.status || undefined,
        page: Number(req.query.page) || 1,
        limit: Number(req.query.limit) || 10
    });

    res.json({
        success: true,
        data: result.items.map((o) => ({
            id: o.id,
            orderCode: o.order_code,
            total: o.total,
            status: o.status,
            statusLabel: Order.STATUS_LABEL[o.status],
            paymentMethod: o.payment_method,
            paymentStatus: o.payment_status,
            itemCount: o.item_count,
            createdAt: o.created_at
        })),
        pagination: {
            page: result.page,
            limit: result.limit,
            total: result.total,
            totalPages: Math.ceil(result.total / result.limit) || 1
        }
    });
};

// GET /api/orders/:id
exports.detail = async (req, res) => {
    const order = await Order.findById(Number(req.params.id));
    if (!order) throw new HttpError(404, 'Không tìm thấy đơn hàng');

    // Khách chỉ xem được đơn của chính mình; nhân viên và admin xem được tất cả
    const isOwner = order.user_id === Number(req.user.id);
    const isStaff = ['staff', 'admin'].includes(req.user.role);
    if (!isOwner && !isStaff) throw new HttpError(403, 'Bạn không có quyền xem đơn hàng này');

    const [items, history, payment] = await Promise.all([
        Order.getItems(order.id), Order.getHistory(order.id), Order.getPayment(order.id)
    ]);

    const data = serializeOrder(order, items, history, payment);
    if (!isStaff) delete data.customer;

    res.json({ success: true, data });
};

// PATCH /api/orders/:id/cancel - khách tự hủy đơn
exports.cancel = async (req, res) => {
    const order = await Order.findById(Number(req.params.id));
    if (!order) throw new HttpError(404, 'Không tìm thấy đơn hàng');
    if (order.user_id !== Number(req.user.id)) {
        throw new HttpError(403, 'Bạn không có quyền hủy đơn hàng này');
    }
    if (!Order.CANCELLABLE.includes(order.status)) {
        throw new HttpError(400, 'Không thể hủy đơn hàng ở trạng thái hiện tại');
    }

    const reason = typeof req.body.reason === 'string' && req.body.reason.trim()
        ? req.body.reason.trim().slice(0, 255)
        : 'Khách hàng hủy đơn';

    const ok = await Order.changeStatus({
        orderId: order.id, fromStatus: order.status, toStatus: 'cancelled',
        userId: req.user.id, note: reason
    });
    if (!ok) throw new HttpError(409, 'Trạng thái đơn hàng đã thay đổi, vui lòng tải lại trang');

    res.json({ success: true, message: 'Đã hủy đơn hàng' });
};

// PATCH /api/orders/:id/received - khách xác nhận đã nhận hàng
exports.confirmReceived = async (req, res) => {
    const order = await Order.findById(Number(req.params.id));
    if (!order) throw new HttpError(404, 'Không tìm thấy đơn hàng');
    if (order.user_id !== Number(req.user.id)) throw new HttpError(403, 'Bạn không có quyền thao tác đơn này');
    if (order.status !== 'delivering') {
        throw new HttpError(400, 'Chỉ xác nhận được khi đơn hàng đang giao');
    }

    const ok = await Order.changeStatus({
        orderId: order.id, fromStatus: 'delivering', toStatus: 'completed',
        userId: req.user.id, note: 'Khách hàng xác nhận đã nhận hàng'
    });
    if (!ok) throw new HttpError(409, 'Trạng thái đơn hàng đã thay đổi, vui lòng tải lại trang');

    res.json({ success: true, message: 'Cảm ơn bạn đã xác nhận!' });
};

exports.serializeOrder = serializeOrder;
