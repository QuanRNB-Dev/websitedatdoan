/**
 * Truy vấn bảng carts và cart_items: giỏ hàng lưu trong CSDL của người dùng.
 */
const db = require('../config/db');

// Số lượng tối đa cho mỗi dòng món trong giỏ (theo US-0303)
const MAX_QUANTITY = 10;

// Mỗi khách hàng có đúng một giỏ hàng, tạo mới nếu chưa có
async function getOrCreateCartId(userId, conn = db) {
    const [rows] = await conn.query('SELECT id FROM carts WHERE user_id = ? LIMIT 1', [userId]);
    if (rows.length) return rows[0].id;
    const [result] = await conn.query('INSERT INTO carts (user_id) VALUES (?)', [userId]);
    return result.insertId;
}

// Lấy các dòng trong giỏ kèm thông tin món (giá lấy theo thời điểm hiện tại).
// Một món có thể nằm ở nhiều dòng nếu khách chọn tùy chọn khác nhau (options_key).
async function getItems(userId, conn = db) {
    const [rows] = await conn.query(
        `SELECT ci.id, ci.quantity, ci.options_key, ci.options_json,
                p.id AS product_id, p.name, p.slug, p.image_url,
                p.price, p.sale_price, COALESCE(p.sale_price, p.price) AS unit_price,
                p.is_available, c.slug AS category_slug
         FROM carts ct
         JOIN cart_items ci ON ci.cart_id = ct.id
         JOIN products p ON p.id = ci.product_id
         JOIN categories c ON c.id = p.category_id
         WHERE ct.user_id = ?
         ORDER BY ci.id ASC`, [userId]);
    return rows;
}

// Lấy số lượng hiện có của một dòng (món + tùy chọn) trong giỏ.
async function getLineQuantity(cartId, productId, optionsKey) {
    const [rows] = await db.query(
        'SELECT quantity FROM cart_items WHERE cart_id = ? AND product_id = ? AND options_key = ? LIMIT 1',
        [cartId, productId, optionsKey]);
    return rows.length ? rows[0].quantity : 0;
}

/**
 * Thêm món vào giỏ. Trả về số lượng mới của dòng, hoặc null nếu vượt quá MAX_QUANTITY
 * (khi đó giỏ hàng giữ nguyên).
 */
async function addItem(userId, productId, quantity, optionsKey = '', optionsJson = null) {
    const cartId = await getOrCreateCartId(userId);
    const current = await getLineQuantity(cartId, productId, optionsKey);
    if (current + quantity > MAX_QUANTITY) return null;

    await db.query(
        `INSERT INTO cart_items (cart_id, product_id, quantity, options_key, options_json) VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE quantity = LEAST(quantity + VALUES(quantity), ${MAX_QUANTITY})`,
        [cartId, productId, quantity, optionsKey, optionsJson]);
    return current + quantity;
}

// Đặt số lượng cho một dòng đã có trong giỏ; quantity = 0 nghĩa là xóa dòng
async function setQuantity(userId, productId, quantity, optionsKey = '') {
    const cartId = await getOrCreateCartId(userId);
    if (quantity <= 0) {
        const [result] = await db.query(
            'DELETE FROM cart_items WHERE cart_id = ? AND product_id = ? AND options_key = ?',
            [cartId, productId, optionsKey]);
        return result.affectedRows > 0;
    }
    const [result] = await db.query(
        'UPDATE cart_items SET quantity = ? WHERE cart_id = ? AND product_id = ? AND options_key = ?',
        [Math.min(quantity, MAX_QUANTITY), cartId, productId, optionsKey]);
    return result.affectedRows > 0;
}

// Xóa một dòng khỏi giỏ.
async function removeItem(userId, productId, optionsKey = '') {
    const cartId = await getOrCreateCartId(userId);
    const [result] = await db.query(
        'DELETE FROM cart_items WHERE cart_id = ? AND product_id = ? AND options_key = ?',
        [cartId, productId, optionsKey]);
    return result.affectedRows > 0;
}

// Xóa toàn bộ món trong giỏ.
async function clear(userId, conn = db) {
    const cartId = await getOrCreateCartId(userId, conn);
    await conn.query('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);
}

/**
 * Gộp giỏ hàng tạm của khách chưa đăng nhập vào giỏ trên máy chủ.
 * items: [{ productId, quantity, optionsKey, optionsJson }] đã được controller chuẩn hóa.
 */
async function merge(userId, items) {
    const cartId = await getOrCreateCartId(userId);
    for (const item of items) {
        await db.query(
            `INSERT INTO cart_items (cart_id, product_id, quantity, options_key, options_json) VALUES (?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE quantity = LEAST(GREATEST(quantity, VALUES(quantity)), ${MAX_QUANTITY})`,
            [cartId, item.productId, Math.min(item.quantity, MAX_QUANTITY), item.optionsKey, item.optionsJson]);
    }
}

module.exports = {
    MAX_QUANTITY, getOrCreateCartId, getItems, addItem, setQuantity, removeItem, clear, merge
};
