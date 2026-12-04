const db = require('../config/db');

// Mỗi khách hàng có đúng một giỏ hàng, tạo mới nếu chưa có
async function getOrCreateCartId(userId, conn = db) {
    const [rows] = await conn.query('SELECT id FROM carts WHERE user_id = ? LIMIT 1', [userId]);
    if (rows.length) return rows[0].id;
    const [result] = await conn.query('INSERT INTO carts (user_id) VALUES (?)', [userId]);
    return result.insertId;
}

// Lấy các dòng trong giỏ kèm thông tin món (giá lấy theo thời điểm hiện tại)
async function getItems(userId, conn = db) {
    const [rows] = await conn.query(
        `SELECT ci.id, ci.quantity, p.id AS product_id, p.name, p.slug, p.image_url,
                p.price, p.sale_price, COALESCE(p.sale_price, p.price) AS unit_price,
                p.is_available
         FROM carts c
         JOIN cart_items ci ON ci.cart_id = c.id
         JOIN products p ON p.id = ci.product_id
         WHERE c.user_id = ?
         ORDER BY ci.id ASC`, [userId]);
    return rows;
}

async function addItem(userId, productId, quantity) {
    const cartId = await getOrCreateCartId(userId);
    await db.query(
        `INSERT INTO cart_items (cart_id, product_id, quantity) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE quantity = LEAST(quantity + VALUES(quantity), 99)`,
        [cartId, productId, quantity]);
}

async function setQuantity(userId, productId, quantity) {
    const cartId = await getOrCreateCartId(userId);
    if (quantity <= 0) {
        const [result] = await db.query('DELETE FROM cart_items WHERE cart_id = ? AND product_id = ?',
            [cartId, productId]);
        return result.affectedRows > 0;
    }
    const [result] = await db.query(
        `INSERT INTO cart_items (cart_id, product_id, quantity) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE quantity = VALUES(quantity)`,
        [cartId, productId, quantity]);
    return result.affectedRows > 0;
}

async function removeItem(userId, productId) {
    const cartId = await getOrCreateCartId(userId);
    const [result] = await db.query('DELETE FROM cart_items WHERE cart_id = ? AND product_id = ?',
        [cartId, productId]);
    return result.affectedRows > 0;
}

async function clear(userId, conn = db) {
    const cartId = await getOrCreateCartId(userId, conn);
    await conn.query('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);
}

// Gộp giỏ hàng tạm của khách chưa đăng nhập vào giỏ trên máy chủ
async function merge(userId, items) {
    const cartId = await getOrCreateCartId(userId);
    for (const item of items) {
        const productId = Number(item.productId);
        const quantity = Math.min(Math.max(Number(item.quantity) || 1, 1), 99);
        if (!Number.isInteger(productId) || productId <= 0) continue;

        const [exists] = await db.query('SELECT id FROM products WHERE id = ? AND is_available = 1', [productId]);
        if (!exists.length) continue;

        await db.query(
            `INSERT INTO cart_items (cart_id, product_id, quantity) VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE quantity = LEAST(GREATEST(quantity, VALUES(quantity)), 99)`,
            [cartId, productId, quantity]);
    }
}

module.exports = { getOrCreateCartId, getItems, addItem, setQuantity, removeItem, clear, merge };
