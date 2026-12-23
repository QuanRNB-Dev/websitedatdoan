/**
 * Truy vấn đơn hàng: tạo đơn, món trong đơn, lịch sử trạng thái, thanh toán, thống kê.
 */
const db = require('../config/db');
const { normalizeOptions } = require('../config/productOptions');

// Thứ tự chuyển trạng thái hợp lệ (theo đặc tả trong báo cáo)
const NEXT_STATUS = {
    pending: 'preparing',
    preparing: 'delivering',
    delivering: 'completed'
};

const STATUS_LABEL = {
    pending: 'Chờ xác nhận',
    preparing: 'Đang chế biến',
    delivering: 'Đang giao',
    completed: 'Hoàn thành',
    cancelled: 'Đã hủy'
};

// Chỉ hủy được khi đơn chưa rời khỏi hai trạng thái đầu
const CANCELLABLE = ['pending', 'preparing'];

// Sinh mã đơn hàng dạng DH + yyMMdd + 5 số ngẫu nhiên.
function generateOrderCode() {
    const now = new Date();
    const datePart = [
        now.getFullYear().toString().slice(2),
        String(now.getMonth() + 1).padStart(2, '0'),
        String(now.getDate()).padStart(2, '0')
    ].join('');
    const random = Math.floor(Math.random() * 100000).toString().padStart(5, '0');
    return `DH${datePart}${random}`;
}

/**
 * Tạo đơn hàng trong một giao dịch: đọc lại giá từ CSDL, trừ giỏ hàng,
 * ghi lịch sử trạng thái và bản ghi thanh toán.
 */
async function createOrder({ userId, receiver, items, deliveryFee, promotion, paymentMethod, note, expectedTotal = null }) {
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        // Khóa các dòng sản phẩm để giá không đổi giữa chừng
        const productIds = [...new Set(items.map((i) => i.productId))];
        const [products] = await conn.query(
            `SELECT p.id, p.name, p.image_url, p.price, p.sale_price, p.is_available, c.slug AS category_slug
             FROM products p JOIN categories c ON c.id = p.category_id
             WHERE p.id IN (?) FOR UPDATE`, [productIds]);

        const productMap = new Map(products.map((p) => [p.id, p]));
        const orderItems = [];
        let subtotal = 0;

        for (const item of items) {
            const product = productMap.get(item.productId);
            if (!product) {
                throw Object.assign(new Error('Một món trong giỏ hàng không còn tồn tại'), { status: 400 });
            }
            if (!product.is_available) {
                throw Object.assign(new Error(`Món "${product.name}" đã ngừng phục vụ`), { status: 400 });
            }
            // Đơn giá = giá món (ưu tiên giá khuyến mãi) + tiền các tùy chọn có phí
            const options = normalizeOptions(product.category_slug, item.options, { strict: false });
            const basePrice = product.sale_price != null ? product.sale_price : product.price;
            const unitPrice = basePrice + options.extraPrice;
            const lineTotal = unitPrice * item.quantity;
            subtotal += lineTotal;
            orderItems.push({
                productId: product.id,
                name: product.name,
                image: product.image_url,
                optionsText: options.text ? options.text.slice(0, 500) : null,
                unitPrice,
                quantity: item.quantity,
                lineTotal
            });
        }

        let discount = 0;
        let promotionId = null;
        if (promotion) {
            discount = Math.min(promotion.discount, subtotal + deliveryFee);
            promotionId = promotion.id;
            // Chỉ tăng lượt dùng khi mã còn lượt: hai khách đặt cùng lúc không thể dùng quá giới hạn
            const [used] = await conn.query(
                `UPDATE promotions SET used_count = used_count + 1
                 WHERE id = ? AND (usage_limit IS NULL OR used_count < usage_limit)`, [promotionId]);
            if (used.affectedRows === 0) {
                throw Object.assign(new Error('Mã giảm giá đã hết lượt sử dụng'), { status: 400 });
            }
        }

        const total = Math.max(subtotal + deliveryFee - discount, 0);

        // Khách đã xem hóa đơn với một tổng tiền khác: giá món hoặc phí giao vừa thay đổi
        if (expectedTotal !== null && expectedTotal !== total) {
            throw Object.assign(
                new Error('Giá đơn hàng hoặc phí giao hàng vừa được cập nhật, vui lòng kiểm tra lại'),
                { status: 409, code: 'PRICE_CHANGED' });
        }

        // Mã đơn là duy nhất; thử lại nếu trùng
        let orderId = null;
        let orderCode = null;
        for (let attempt = 0; attempt < 5 && orderId === null; attempt += 1) {
            orderCode = generateOrderCode();
            try {
                const [result] = await conn.query(
                    `INSERT INTO orders (order_code, user_id, receiver_name, receiver_phone, delivery_address,
                        note, subtotal, delivery_fee, discount_amount, total, promotion_id,
                        payment_method, payment_status, status)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'unpaid', 'pending')`,
                    [orderCode, userId, receiver.name, receiver.phone, receiver.address, note || null,
                     subtotal, deliveryFee, discount, total, promotionId, paymentMethod]);
                orderId = result.insertId;
            } catch (error) {
                if (error.code !== 'ER_DUP_ENTRY') throw error;
            }
        }
        if (orderId === null) throw new Error('Không tạo được mã đơn hàng, vui lòng thử lại');

        for (const item of orderItems) {
            await conn.query(
                `INSERT INTO order_items (order_id, product_id, product_name, product_image, options_text,
                    unit_price, quantity, line_total)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [orderId, item.productId, item.name, item.image, item.optionsText,
                 item.unitPrice, item.quantity, item.lineTotal]);
        }

        await conn.query(
            'INSERT INTO order_status_history (order_id, status, changed_by, note) VALUES (?, ?, ?, ?)',
            [orderId, 'pending', userId, 'Khách hàng đặt hàng']);

        await conn.query(
            'INSERT INTO payments (order_id, method, amount, status) VALUES (?, ?, ?, ?)',
            [orderId, paymentMethod, total, 'pending']);

        // Xóa giỏ hàng sau khi đặt thành công
        const [carts] = await conn.query('SELECT id FROM carts WHERE user_id = ?', [userId]);
        if (carts.length) await conn.query('DELETE FROM cart_items WHERE cart_id = ?', [carts[0].id]);

        await conn.commit();
        return { id: orderId, orderCode, subtotal, deliveryFee, discount, total };
    } catch (error) {
        await conn.rollback();
        throw error;
    } finally {
        conn.release();
    }
}

// Lấy đơn theo id kèm thông tin khách.
async function findById(orderId) {
    const [rows] = await db.query(
        `SELECT o.*, u.full_name AS customer_name, u.email AS customer_email, u.phone AS customer_phone,
                p.code AS promotion_code
         FROM orders o
         JOIN users u ON u.id = o.user_id
         LEFT JOIN promotions p ON p.id = o.promotion_id
         WHERE o.id = ? LIMIT 1`, [orderId]);
    return rows[0] || null;
}

// Tìm đơn theo mã đơn.
async function findByCode(orderCode) {
    const [rows] = await db.query('SELECT * FROM orders WHERE order_code = ? LIMIT 1', [orderCode]);
    return rows[0] || null;
}

// Lấy các món trong đơn.
async function getItems(orderId) {
    const [rows] = await db.query(
        `SELECT product_id, product_name, product_image, options_text, unit_price, quantity, line_total
         FROM order_items WHERE order_id = ? ORDER BY id ASC`, [orderId]);
    return rows;
}

// Lấy lịch sử đổi trạng thái của đơn (kèm người đổi).
async function getHistory(orderId) {
    const [rows] = await db.query(
        `SELECT h.status, h.note, h.created_at, h.changed_by AS changed_by_id,
                u.full_name AS changed_by_name, u.role AS changed_by_role
         FROM order_status_history h
         LEFT JOIN users u ON u.id = h.changed_by
         WHERE h.order_id = ? ORDER BY h.id ASC`, [orderId]);
    return rows;
}

// Lấy lần thanh toán mới nhất của đơn.
async function getPayment(orderId) {
    const [rows] = await db.query(
        'SELECT method, amount, status, transaction_ref, created_at FROM payments WHERE order_id = ? ORDER BY id DESC LIMIT 1',
        [orderId]);
    return rows[0] || null;
}

/** Danh sách đơn, có lọc và phân trang. Dùng chung cho khách, nhân viên và admin. */
async function search({ userId, status, keyword, fromDate, toDate, page = 1, limit = 10 } = {}) {
    const where = [];
    const params = [];

    if (userId) { where.push('o.user_id = ?'); params.push(userId); }
    if (status) { where.push('o.status = ?'); params.push(status); }
    if (keyword) {
        where.push('(o.order_code LIKE ? OR o.receiver_name LIKE ? OR o.receiver_phone LIKE ? OR u.full_name LIKE ?)');
        const like = `%${keyword}%`;
        params.push(like, like, like, like);
    }
    if (fromDate) { where.push('o.created_at >= ?'); params.push(fromDate); }
    if (toDate) { where.push('o.created_at <= ?'); params.push(toDate); }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 50);
    const offset = (Math.max(Number(page) || 1, 1) - 1) * safeLimit;

    const [rows] = await db.query(
        `SELECT o.id, o.order_code, o.receiver_name, o.receiver_phone, o.total, o.status,
                o.payment_method, o.payment_status, o.created_at, u.full_name AS customer_name,
                (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_count,
                (SELECT CONCAT(su.full_name, ' #', su.id) FROM order_status_history h
                   JOIN users su ON su.id = h.changed_by
                  WHERE h.order_id = o.id AND h.status <> 'pending' AND su.role IN ('staff', 'admin')
                  ORDER BY h.id DESC LIMIT 1) AS last_handler
         FROM orders o JOIN users u ON u.id = o.user_id
         ${whereSql} ORDER BY o.created_at DESC, o.id DESC LIMIT ? OFFSET ?`,
        [...params, safeLimit, offset]);

    const [[{ total }]] = await db.query(
        `SELECT COUNT(*) AS total FROM orders o JOIN users u ON u.id = o.user_id ${whereSql}`, params);

    return { items: rows, total, page: Math.max(Number(page) || 1, 1), limit: safeLimit };
}

/**
 * Đổi trạng thái đơn hàng, kiểm tra trạng thái hiện tại để tránh hai người
 * cùng xử lý một đơn (điều kiện trong câu UPDATE).
 */
async function changeStatus({ orderId, fromStatus, toStatus, userId, note }) {
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        const [result] = await conn.query(
            'UPDATE orders SET status = ?, cancel_reason = ? WHERE id = ? AND status = ?',
            [toStatus, toStatus === 'cancelled' ? (note || null) : null, orderId, fromStatus]);

        if (result.affectedRows === 0) {
            await conn.rollback();
            return false;
        }

        await conn.query(
            'INSERT INTO order_status_history (order_id, status, changed_by, note) VALUES (?, ?, ?, ?)',
            [orderId, toStatus, userId || null, note || null]);

        // Hoàn tiền/hoàn lượt dùng mã giảm giá khi hủy đơn
        if (toStatus === 'cancelled') {
            const [[order]] = await conn.query('SELECT promotion_id FROM orders WHERE id = ?', [orderId]);
            if (order && order.promotion_id) {
                await conn.query('UPDATE promotions SET used_count = GREATEST(used_count - 1, 0) WHERE id = ?',
                    [order.promotion_id]);
            }
        }

        // Giao hàng thành công thì coi như đã thanh toán với đơn COD
        if (toStatus === 'completed') {
            await conn.query(
                `UPDATE orders SET payment_status = 'paid'
                 WHERE id = ? AND payment_method = 'cod' AND payment_status <> 'paid'`, [orderId]);
            await conn.query(
                `UPDATE payments SET status = 'success' WHERE order_id = ? AND status = 'pending'`, [orderId]);
        }

        await conn.commit();
        return true;
    } catch (error) {
        await conn.rollback();
        throw error;
    } finally {
        conn.release();
    }
}

// Đánh dấu đơn đã thanh toán (trong một giao dịch).
async function markPaid(orderId, transactionRef) {
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();
        await conn.query("UPDATE orders SET payment_status = 'paid' WHERE id = ?", [orderId]);
        await conn.query(
            "UPDATE payments SET status = 'success', transaction_ref = ? WHERE order_id = ?",
            [transactionRef, orderId]);
        await conn.commit();
    } catch (error) {
        await conn.rollback();
        throw error;
    } finally {
        conn.release();
    }
}

// Đánh dấu thanh toán thất bại.
async function markPaymentFailed(orderId) {
    await db.query("UPDATE orders SET payment_status = 'failed' WHERE id = ?", [orderId]);
    await db.query("UPDATE payments SET status = 'failed' WHERE order_id = ? AND status = 'pending'", [orderId]);
}

/** Thống kê cho trang quản trị */
async function getStatistics({ fromDate, toDate } = {}) {
    const where = [];
    const params = [];
    if (fromDate) { where.push('created_at >= ?'); params.push(fromDate); }
    if (toDate) { where.push('created_at <= ?'); params.push(toDate); }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [[totals]] = await db.query(
        `SELECT COUNT(*) AS order_count,
                COALESCE(SUM(CASE WHEN status = 'completed' THEN total ELSE 0 END), 0) AS revenue,
                COALESCE(SUM(status = 'completed'), 0) AS completed_count,
                COALESCE(SUM(status = 'cancelled'), 0) AS cancelled_count,
                COALESCE(SUM(status = 'pending'), 0) AS pending_count
         FROM orders ${whereSql}`, params);

    const [byDay] = await db.query(
        `SELECT DATE(created_at) AS day, COUNT(*) AS orders,
                COALESCE(SUM(CASE WHEN status = 'completed' THEN total ELSE 0 END), 0) AS revenue
         FROM orders ${whereSql}
         GROUP BY DATE(created_at) ORDER BY day DESC LIMIT 14`, params);

    const [topProducts] = await db.query(
        `SELECT oi.product_name, SUM(oi.quantity) AS quantity, SUM(oi.line_total) AS revenue
         FROM order_items oi JOIN orders o ON o.id = oi.order_id
         WHERE o.status = 'completed' ${where.length ? 'AND ' + where.map((w) => 'o.' + w).join(' AND ') : ''}
         GROUP BY oi.product_name ORDER BY quantity DESC LIMIT 5`, params);

    return { totals, byDay, topProducts };
}

// Đếm số đơn theo trạng thái trong khoảng thời gian.
async function countByStatus({ fromDate, toDate } = {}) {
    const where = [];
    const params = [];
    if (fromDate) { where.push('created_at >= ?'); params.push(fromDate); }
    if (toDate) { where.push('created_at <= ?'); params.push(toDate); }
    const [rows] = await db.query(
        `SELECT status, COUNT(*) AS total FROM orders ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
         GROUP BY status`, params);
    const result = { pending: 0, preparing: 0, delivering: 0, completed: 0, cancelled: 0 };
    rows.forEach((row) => { result[row.status] = row.total; });
    return result;
}

module.exports = {
    NEXT_STATUS, STATUS_LABEL, CANCELLABLE,
    createOrder, findById, findByCode, getItems, getHistory, getPayment,
    search, changeStatus, markPaid, markPaymentFailed, getStatistics, countByStatus
};
