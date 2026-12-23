/**
 * Truy vấn bảng nguyên liệu và định lượng (công thức) của từng món.
 */
const db = require('../config/db');
const HttpError = require('../utils/httpError');

/** Danh sách nguyên liệu (bột mì, thịt bò...) cùng đơn vị tính */
async function list() {
    const [rows] = await db.query('SELECT id, name, unit FROM ingredients ORDER BY name');
    return rows;
}

// Kiểm tra tên nguyên liệu đã có chưa.
async function nameExists(name) {
    const [rows] = await db.query('SELECT id FROM ingredients WHERE name = ? LIMIT 1', [name]);
    return rows.length > 0;
}

// Thêm nguyên liệu, trả về id.
async function create({ name, unit }) {
    const [result] = await db.query('INSERT INTO ingredients (name, unit) VALUES (?, ?)', [name, unit]);
    return result.insertId;
}

// Đếm số nguyên liệu có trong danh sách id (kiểm tra id hợp lệ).
async function countByIds(ids) {
    if (!ids.length) return 0;
    const [[{ total }]] = await db.query('SELECT COUNT(*) AS total FROM ingredients WHERE id IN (?)', [ids]);
    return total;
}

/** Định lượng của một món: lượng từng nguyên liệu cho 1 phần */
async function getRecipe(productId) {
    const [rows] = await db.query(
        `SELECT pi.ingredient_id AS ingredientId, i.name, i.unit, pi.quantity
         FROM product_ingredients pi JOIN ingredients i ON i.id = pi.ingredient_id
         WHERE pi.product_id = ? ORDER BY i.name`, [productId]);
    return rows.map((row) => ({ ...row, quantity: Number(row.quantity) }));
}

/** Ghi đè toàn bộ định lượng của món (xóa cũ, thêm mới trong một giao dịch) */
async function saveRecipe(productId, items) {
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();
        await conn.query('DELETE FROM product_ingredients WHERE product_id = ?', [productId]);
        if (items.length) {
            await conn.query(
                'INSERT INTO product_ingredients (product_id, ingredient_id, quantity) VALUES ?',
                [items.map((item) => [productId, item.ingredientId, item.quantity])]);
        }
        await conn.commit();
    } catch (error) {
        await conn.rollback();
        throw error;
    } finally {
        conn.release();
    }
}

/** Kiểm tra dữ liệu định lượng gửi lên: [{ ingredientId, quantity }] */
function normalizeRecipe(items) {
    if (!Array.isArray(items)) throw new HttpError(400, 'Dữ liệu định lượng không hợp lệ');
    if (items.length > 50) throw new HttpError(400, 'Một món tối đa 50 nguyên liệu');

    const seen = new Set();
    return items.map((item) => {
        const ingredientId = Number(item && item.ingredientId);
        const quantity = Number(item && item.quantity);
        if (!Number.isInteger(ingredientId) || ingredientId <= 0) {
            throw new HttpError(400, 'Vui lòng chọn nguyên liệu cho từng dòng');
        }
        if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 1000000) {
            throw new HttpError(400, 'Định lượng phải là số lớn hơn 0');
        }
        if (seen.has(ingredientId)) throw new HttpError(400, 'Một nguyên liệu bị chọn nhiều lần');
        seen.add(ingredientId);
        return { ingredientId, quantity: Math.round(quantity * 100) / 100 };
    });
}

module.exports = { list, nameExists, create, countByIds, getRecipe, saveRecipe, normalizeRecipe };
