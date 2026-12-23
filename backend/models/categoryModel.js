/**
 * Truy vấn bảng categories: danh mục món ăn.
 */
const db = require('../config/db');

// Lấy danh mục kèm số món; mặc định bỏ danh mục đã ẩn.
async function findAll({ includeInactive = false } = {}) {
    const [rows] = await db.query(
        `SELECT c.id, c.name, c.slug, c.icon, c.sort_order, c.is_active,
                COUNT(p.id) AS product_count
         FROM categories c
         LEFT JOIN products p ON p.category_id = c.id AND p.is_available = 1
         ${includeInactive ? '' : 'WHERE c.is_active = 1'}
         GROUP BY c.id ORDER BY c.sort_order ASC, c.id ASC`);
    return rows;
}

// Tìm danh mục theo slug.
async function findBySlug(slug) {
    const [rows] = await db.query('SELECT * FROM categories WHERE slug = ? LIMIT 1', [slug]);
    return rows[0] || null;
}

// Tìm danh mục theo id.
async function findById(id) {
    const [rows] = await db.query('SELECT * FROM categories WHERE id = ? LIMIT 1', [id]);
    return rows[0] || null;
}

// Thêm danh mục, trả về id.
async function create({ name, slug, icon, sortOrder = 0 }) {
    const [result] = await db.query(
        'INSERT INTO categories (name, slug, icon, sort_order) VALUES (?, ?, ?, ?)',
        [name, slug, icon, sortOrder]);
    return result.insertId;
}

// Sửa danh mục.
async function update(id, { name, slug, icon, sortOrder, isActive }) {
    const [result] = await db.query(
        'UPDATE categories SET name = ?, slug = ?, icon = ?, sort_order = ?, is_active = ? WHERE id = ?',
        [name, slug, icon, sortOrder, isActive ? 1 : 0, id]);
    return result.affectedRows > 0;
}

// Đếm số món thuộc danh mục (dùng trước khi xóa).
async function countProducts(id) {
    const [[{ total }]] = await db.query(
        'SELECT COUNT(*) AS total FROM products WHERE category_id = ?', [id]);
    return total;
}

// Xóa danh mục.
async function remove(id) {
    const [result] = await db.query('DELETE FROM categories WHERE id = ?', [id]);
    return result.affectedRows > 0;
}

module.exports = { findAll, findBySlug, findById, create, update, countProducts, remove };
