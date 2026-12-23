/**
 * Truy vấn bảng promotions và tính số tiền giảm của mã giảm giá.
 */
const db = require('../config/db');

// Tìm mã đang bật và còn trong thời hạn.
async function findActiveByCode(code) {
    const [rows] = await db.query(
        `SELECT * FROM promotions
         WHERE code = ? AND is_active = 1 AND NOW() BETWEEN starts_at AND ends_at
         LIMIT 1`, [String(code).toUpperCase()]);
    return rows[0] || null;
}

// Lấy tất cả mã (cho trang quản trị).
async function findAll() {
    const [rows] = await db.query('SELECT * FROM promotions ORDER BY is_active DESC, ends_at DESC');
    return rows;
}

// Các mã đang còn hiệu lực, hiển thị cho khách tham khảo
async function findAvailable() {
    const [rows] = await db.query(
        `SELECT code, description, discount_type, discount_value, min_order, max_discount, ends_at
         FROM promotions
         WHERE is_active = 1 AND NOW() BETWEEN starts_at AND ends_at
           AND (usage_limit IS NULL OR used_count < usage_limit)
         ORDER BY min_order ASC`);
    return rows;
}

// Tăng số lượt đã dùng của mã.
async function increaseUsage(id, conn = db) {
    await conn.query('UPDATE promotions SET used_count = used_count + 1 WHERE id = ?', [id]);
}

// Giảm số lượt đã dùng (khi đơn bị hủy).
async function decreaseUsage(id, conn = db) {
    await conn.query('UPDATE promotions SET used_count = GREATEST(used_count - 1, 0) WHERE id = ?', [id]);
}

// Thêm mã, trả về id.
async function create(data) {
    const [result] = await db.query(
        `INSERT INTO promotions (code, description, discount_type, discount_value, min_order,
            max_discount, starts_at, ends_at, usage_limit, is_active, is_sample)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
        [data.code.toUpperCase(), data.description, data.discountType, data.discountValue,
         data.minOrder, data.maxDiscount, data.startsAt, data.endsAt, data.usageLimit,
         data.isActive ? 1 : 0]);
    return result.insertId;
}

// Tìm mã theo id.
async function findById(id) {
    const [rows] = await db.query('SELECT * FROM promotions WHERE id = ? LIMIT 1', [id]);
    return rows[0] || null;
}

// Cột code là UNIQUE: kiểm tra trùng với mọi mã (kể cả mã đã tắt/hết hạn)
async function codeExists(code, excludeId = 0) {
    const [rows] = await db.query('SELECT id FROM promotions WHERE code = ? AND id <> ? LIMIT 1',
        [String(code).toUpperCase(), excludeId]);
    return rows.length > 0;
}

// Sửa mã.
async function update(id, data) {
    const [result] = await db.query(
        `UPDATE promotions SET code = ?, description = ?, discount_type = ?, discount_value = ?, min_order = ?,
            max_discount = ?, starts_at = ?, ends_at = ?, usage_limit = ? WHERE id = ?`,
        [data.code.toUpperCase(), data.description, data.discountType, data.discountValue,
         data.minOrder, data.maxDiscount, data.startsAt, data.endsAt, data.usageLimit, id]);
    return result.affectedRows > 0;
}

// Bật/tắt mã.
async function setActive(id, isActive) {
    const [result] = await db.query('UPDATE promotions SET is_active = ? WHERE id = ?',
        [isActive ? 1 : 0, id]);
    return result.affectedRows > 0;
}

// Xóa mã.
async function remove(id) {
    const [result] = await db.query('DELETE FROM promotions WHERE id = ?', [id]);
    return result.affectedRows > 0;
}

// Định dạng số tiền kiểu 10.000đ.
const formatVnd = (value) => `${Number(value).toLocaleString('vi-VN')}đ`;

/**
 * Tính số tiền được giảm. Trả về { discount, error, shortfall }.
 * Quy tắc:
 *  - percent : giảm theo % tiền hàng, có trần max_discount
 *  - fixed   : giảm một số tiền cố định
 *  - freeship: giảm đúng bằng phí giao hàng
 *  - Số tiền giảm không vượt quá (tiền hàng + phí giao), nên tổng tiền không bao giờ âm.
 *  - shortfall: số tiền còn thiếu khi đơn chưa đạt giá trị tối thiểu.
 */
function calculateDiscount(promotion, subtotal, deliveryFee = 0) {
    if (!promotion) return { discount: 0, error: 'Mã giảm giá không hợp lệ hoặc đã hết hạn' };
    if (promotion.usage_limit != null && promotion.used_count >= promotion.usage_limit) {
        return { discount: 0, error: 'Mã giảm giá đã hết lượt sử dụng' };
    }
    if (subtotal < promotion.min_order) {
        const shortfall = promotion.min_order - subtotal;
        return {
            discount: 0,
            shortfall,
            error: `Đơn hàng chưa đạt giá trị tối thiểu để sử dụng mã này (đơn từ ${formatVnd(promotion.min_order)}). `
                + `Bạn cần mua thêm ${formatVnd(shortfall)}.`
        };
    }

    let discount;
    if (promotion.discount_type === 'percent') {
        discount = Math.floor((subtotal * promotion.discount_value) / 100);
    } else if (promotion.discount_type === 'freeship') {
        discount = deliveryFee;
    } else {
        discount = promotion.discount_value;
    }

    if (promotion.max_discount != null) discount = Math.min(discount, promotion.max_discount);
    discount = Math.max(Math.min(discount, subtotal + deliveryFee), 0);

    return { discount, error: null };
}

module.exports = {
    formatVnd, findActiveByCode, findAll, findAvailable, increaseUsage, decreaseUsage,
    create, findById, codeExists, update, setActive, remove, calculateDiscount
};
