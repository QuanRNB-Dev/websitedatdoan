/**
 * Truy vấn bảng products: tìm, lọc, thêm, sửa, ẩn/hiện, xóa món ăn.
 */
const db = require('../config/db');

// Giá hiển thị = sale_price nếu có khuyến mãi, ngược lại là price
const SELECT_FIELDS = `
    p.id, p.name, p.slug, p.description, p.ingredients, p.price, p.sale_price,
    COALESCE(p.sale_price, p.price) AS final_price,
    p.image_url, p.badge, p.is_available, p.is_sample,
    c.id AS category_id, c.name AS category_name, c.slug AS category_slug`;

/**
 * Lấy danh sách món ăn có lọc, tìm kiếm, sắp xếp và phân trang.
 * options: { categorySlug, keyword, minPrice, maxPrice, onSale, sort, page, limit, includeUnavailable }
 */
async function search(options = {}) {
    const {
        categorySlug, keyword, minPrice, maxPrice, onSale,
        sort = 'popular', page = 1, limit = 12, includeUnavailable = false
    } = options;

    const where = [];
    const params = [];

    if (!includeUnavailable) where.push('p.is_available = 1');
    if (categorySlug) { where.push('c.slug = ?'); params.push(categorySlug); }
    if (keyword) {
        where.push('(p.name LIKE ? OR p.description LIKE ?)');
        params.push(`%${keyword}%`, `%${keyword}%`);
    }
    if (Number.isFinite(minPrice)) { where.push('COALESCE(p.sale_price, p.price) >= ?'); params.push(minPrice); }
    if (Number.isFinite(maxPrice)) { where.push('COALESCE(p.sale_price, p.price) <= ?'); params.push(maxPrice); }
    if (onSale) where.push('p.sale_price IS NOT NULL');

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const orderMap = {
        'price-asc': 'final_price ASC',
        'price-desc': 'final_price DESC',
        'name-asc': 'p.name ASC',
        newest: 'p.created_at DESC',
        popular: 'p.badge IS NULL, p.id ASC'
    };
    const orderSql = orderMap[sort] || orderMap.popular;

    const safeLimit = Math.min(Math.max(Number(limit) || 12, 1), 60);
    const offset = (Math.max(Number(page) || 1, 1) - 1) * safeLimit;

    const [rows] = await db.query(
        `SELECT ${SELECT_FIELDS}
         FROM products p JOIN categories c ON c.id = p.category_id
         ${whereSql} ORDER BY ${orderSql} LIMIT ? OFFSET ?`,
        [...params, safeLimit, offset]);

    const [[{ total }]] = await db.query(
        `SELECT COUNT(*) AS total
         FROM products p JOIN categories c ON c.id = p.category_id ${whereSql}`, params);

    return { items: rows, total, page: Math.max(Number(page) || 1, 1), limit: safeLimit };
}

// Tìm món theo slug.
async function findBySlug(slug) {
    const [rows] = await db.query(
        `SELECT ${SELECT_FIELDS} FROM products p JOIN categories c ON c.id = p.category_id
         WHERE p.slug = ? LIMIT 1`, [slug]);
    return rows[0] || null;
}

// Tìm món theo id.
async function findById(id) {
    const [rows] = await db.query(
        `SELECT ${SELECT_FIELDS} FROM products p JOIN categories c ON c.id = p.category_id
         WHERE p.id = ? LIMIT 1`, [id]);
    return rows[0] || null;
}

// Món nổi bật cho trang chủ
async function findFeatured(limit = 6) {
    const [rows] = await db.query(
        `SELECT ${SELECT_FIELDS} FROM products p JOIN categories c ON c.id = p.category_id
         WHERE p.is_available = 1 ORDER BY p.badge IS NULL, p.id ASC LIMIT ?`,
        [Math.min(Math.max(Number(limit) || 6, 1), 24)]);
    return rows;
}

// Món cùng danh mục (gợi ý ở trang chi tiết)
async function findRelated(productId, categoryId, limit = 4) {
    const [rows] = await db.query(
        `SELECT ${SELECT_FIELDS} FROM products p JOIN categories c ON c.id = p.category_id
         WHERE p.category_id = ? AND p.id <> ? AND p.is_available = 1 ORDER BY RAND() LIMIT ?`,
        [categoryId, productId, Math.min(Number(limit) || 4, 12)]);
    return rows;
}

// Thêm món, trả về id.
async function create(data) {
    const [result] = await db.query(
        `INSERT INTO products
         (category_id, name, slug, description, ingredients, price, sale_price, image_url, badge, is_available, is_sample)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
        [data.categoryId, data.name, data.slug, data.description, data.ingredients,
         data.price, data.salePrice, data.imageUrl, data.badge, data.isAvailable ? 1 : 0]);
    return result.insertId;
}

// Sửa món.
async function update(id, data) {
    const [result] = await db.query(
        `UPDATE products SET category_id = ?, name = ?, slug = ?, description = ?, ingredients = ?,
         price = ?, sale_price = ?, image_url = ?, badge = ?, is_available = ? WHERE id = ?`,
        [data.categoryId, data.name, data.slug, data.description, data.ingredients,
         data.price, data.salePrice, data.imageUrl, data.badge, data.isAvailable ? 1 : 0, id]);
    return result.affectedRows > 0;
}

// Bật/tắt trạng thái đang bán.
async function setAvailability(id, isAvailable) {
    const [result] = await db.query('UPDATE products SET is_available = ? WHERE id = ?',
        [isAvailable ? 1 : 0, id]);
    return result.affectedRows > 0;
}

// Xóa món.
async function remove(id) {
    const [result] = await db.query('DELETE FROM products WHERE id = ?', [id]);
    return result.affectedRows > 0;
}

// Kiểm tra slug đã bị món khác dùng chưa.
async function slugExists(slug, exceptId = null) {
    const [rows] = await db.query(
        'SELECT id FROM products WHERE slug = ? AND id <> ? LIMIT 1', [slug, exceptId || 0]);
    return rows.length > 0;
}

// Tên món không phân biệt hoa/thường (theo collation của bảng)
async function nameExists(name, exceptId = null) {
    const [rows] = await db.query(
        'SELECT id FROM products WHERE name = ? AND id <> ? LIMIT 1', [name, exceptId || 0]);
    return rows.length > 0;
}

module.exports = {
    search, findBySlug, findById, findFeatured, findRelated,
    create, update, setAvailability, remove, slugExists, nameExists
};
