const db = require('../config/db');

async function findActiveByCode(code) {
    const [rows] = await db.query(
        `SELECT * FROM promotions
         WHERE code = ? AND is_active = 1 AND NOW() BETWEEN starts_at AND ends_at
         LIMIT 1`, [String(code).toUpperCase()]);
    return rows[0] || null;
}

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

async function increaseUsage(id, conn = db) {
    await conn.query('UPDATE promotions SET used_count = used_count + 1 WHERE id = ?', [id]);
}

async function decreaseUsage(id, conn = db) {
    await conn.query('UPDATE promotions SET used_count = GREATEST(used_count - 1, 0) WHERE id = ?', [id]);
}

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

async function setActive(id, isActive) {
    const [result] = await db.query('UPDATE promotions SET is_active = ? WHERE id = ?',
        [isActive ? 1 : 0, id]);
    return result.affectedRows > 0;
}

async function remove(id) {
    const [result] = await db.query('DELETE FROM promotions WHERE id = ?', [id]);
    return result.affectedRows > 0;
}

/**
 * Tính số tiền được giảm. Trả về { discount, error }.
 * Quy tắc: giảm theo % có trần max_discount; không giảm quá giá trị đơn hàng.
 */
function calculateDiscount(promotion, subtotal) {
    if (!promotion) return { discount: 0, error: 'Mã giảm giá không tồn tại hoặc đã hết hạn' };
    if (promotion.usage_limit != null && promotion.used_count >= promotion.usage_limit) {
        return { discount: 0, error: 'Mã giảm giá đã hết lượt sử dụng' };
    }
    if (subtotal < promotion.min_order) {
        return {
            discount: 0,
            error: `Mã này chỉ áp dụng cho đơn từ ${Number(promotion.min_order).toLocaleString('vi-VN')}đ`
        };
    }

    let discount = promotion.discount_type === 'percent'
        ? Math.floor((subtotal * promotion.discount_value) / 100)
        : promotion.discount_value;

    if (promotion.max_discount != null) discount = Math.min(discount, promotion.max_discount);
    discount = Math.min(discount, subtotal);

    return { discount, error: null };
}

module.exports = {
    findActiveByCode, findAll, findAvailable, increaseUsage, decreaseUsage,
    create, setActive, remove, calculateDiscount
};
