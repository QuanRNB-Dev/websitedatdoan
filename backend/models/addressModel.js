const db = require('../config/db');

async function findByUser(userId) {
    const [rows] = await db.query(
        'SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC', [userId]);
    return rows;
}

async function findById(id, userId) {
    const [rows] = await db.query(
        'SELECT * FROM addresses WHERE id = ? AND user_id = ? LIMIT 1', [id, userId]);
    return rows[0] || null;
}

async function create(userId, data) {
    const [result] = await db.query(
        `INSERT INTO addresses (user_id, receiver_name, receiver_phone, address_line, ward, district, city, is_default)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [userId, data.receiverName, data.receiverPhone, data.addressLine,
         data.ward, data.district, data.city, data.isDefault ? 1 : 0]);
    if (data.isDefault) await setDefault(result.insertId, userId);
    return result.insertId;
}

async function update(id, userId, data) {
    const [result] = await db.query(
        `UPDATE addresses SET receiver_name = ?, receiver_phone = ?, address_line = ?,
            ward = ?, district = ?, city = ? WHERE id = ? AND user_id = ?`,
        [data.receiverName, data.receiverPhone, data.addressLine,
         data.ward, data.district, data.city, id, userId]);
    if (data.isDefault) await setDefault(id, userId);
    return result.affectedRows > 0;
}

// Chỉ một địa chỉ được đặt làm mặc định
async function setDefault(id, userId) {
    await db.query('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [userId]);
    const [result] = await db.query(
        'UPDATE addresses SET is_default = 1 WHERE id = ? AND user_id = ?', [id, userId]);
    return result.affectedRows > 0;
}

async function remove(id, userId) {
    const [result] = await db.query('DELETE FROM addresses WHERE id = ? AND user_id = ?', [id, userId]);
    return result.affectedRows > 0;
}

async function countByUser(userId) {
    const [[{ total }]] = await db.query('SELECT COUNT(*) AS total FROM addresses WHERE user_id = ?', [userId]);
    return total;
}

module.exports = { findByUser, findById, create, update, setDefault, remove, countByUser };
