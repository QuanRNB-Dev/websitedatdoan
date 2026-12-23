/**
 * Truy vấn bảng product_images: lưu ảnh món ăn dạng nhị phân trong CSDL.
 */
const db = require('../config/db');

// Lưu ảnh, trả về id.
async function create(mimeType, buffer) {
    const [result] = await db.query(
        'INSERT INTO product_images (mime_type, data) VALUES (?, ?)', [mimeType, buffer]);
    return result.insertId;
}

// Lấy ảnh theo id.
async function findById(id) {
    const [rows] = await db.query(
        'SELECT mime_type, data FROM product_images WHERE id = ? LIMIT 1', [id]);
    return rows[0] || null;
}

module.exports = { create, findById };
