/**
 * Truy vấn bảng reviews: đánh giá món ăn.
 */
const db = require('../config/db');

// Lấy các đánh giá mới nhất của món.
async function findByProduct(productId, limit = 10) {
    const [rows] = await db.query(
        `SELECT r.id, r.rating, r.comment, r.created_at, u.full_name AS user_name
         FROM reviews r JOIN users u ON u.id = r.user_id
         WHERE r.product_id = ? ORDER BY r.created_at DESC LIMIT ?`,
        [productId, Math.min(Number(limit) || 10, 50)]);
    return rows;
}

// Tính điểm trung bình và số lượt đánh giá.
async function getAverage(productId) {
    const [[row]] = await db.query(
        'SELECT ROUND(AVG(rating), 1) AS average, COUNT(*) AS count FROM reviews WHERE product_id = ?',
        [productId]);
    return { average: row.average ? Number(row.average) : null, count: row.count };
}

// Chỉ cho đánh giá món thuộc đơn hàng đã hoàn thành của chính người dùng
async function canReview(userId, productId, orderId) {
    const [rows] = await db.query(
        `SELECT o.id FROM orders o JOIN order_items oi ON oi.order_id = o.id
         WHERE o.id = ? AND o.user_id = ? AND o.status = 'completed' AND oi.product_id = ? LIMIT 1`,
        [orderId, userId, productId]);
    return rows.length > 0;
}

// Kiểm tra khách đã đánh giá món này trong đơn này chưa.
async function exists(userId, productId, orderId) {
    const [rows] = await db.query(
        'SELECT id FROM reviews WHERE user_id = ? AND product_id = ? AND order_id = ? LIMIT 1',
        [userId, productId, orderId]);
    return rows.length > 0;
}

// Thêm đánh giá.
async function create({ userId, productId, orderId, rating, comment }) {
    const [result] = await db.query(
        'INSERT INTO reviews (user_id, product_id, order_id, rating, comment) VALUES (?, ?, ?, ?, ?)',
        [userId, productId, orderId, rating, comment]);
    return result.insertId;
}

// Lấy đánh giá của khách trong một đơn.
async function findByUserAndOrder(userId, orderId) {
    const [rows] = await db.query(
        'SELECT product_id, rating, comment FROM reviews WHERE user_id = ? AND order_id = ?',
        [userId, orderId]);
    return rows;
}

module.exports = { findByProduct, getAverage, canReview, exists, create, findByUserAndOrder };
