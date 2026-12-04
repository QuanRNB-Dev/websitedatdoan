const db = require('../config/db');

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

async function findBySlug(slug) {
    const [rows] = await db.query('SELECT * FROM categories WHERE slug = ? LIMIT 1', [slug]);
    return rows[0] || null;
}

async function findById(id) {
    const [rows] = await db.query('SELECT * FROM categories WHERE id = ? LIMIT 1', [id]);
    return rows[0] || null;
}

async function create({ name, slug, icon, sortOrder = 0 }) {
    const [result] = await db.query(
        'INSERT INTO categories (name, slug, icon, sort_order) VALUES (?, ?, ?, ?)',
        [name, slug, icon, sortOrder]);
    return result.insertId;
}

async function update(id, { name, slug, icon, sortOrder, isActive }) {
    const [result] = await db.query(
        'UPDATE categories SET name = ?, slug = ?, icon = ?, sort_order = ?, is_active = ? WHERE id = ?',
        [name, slug, icon, sortOrder, isActive ? 1 : 0, id]);
    return result.affectedRows > 0;
}

async function countProducts(id) {
    const [[{ total }]] = await db.query(
        'SELECT COUNT(*) AS total FROM products WHERE category_id = ?', [id]);
    return total;
}

async function remove(id) {
    const [result] = await db.query('DELETE FROM categories WHERE id = ?', [id]);
    return result.affectedRows > 0;
}

module.exports = { findAll, findBySlug, findById, create, update, countProducts, remove };
