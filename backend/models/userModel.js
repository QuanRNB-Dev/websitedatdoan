/**
 * Truy vấn bảng users: tài khoản, hồ sơ, mật khẩu và mã đặt lại mật khẩu.
 */
const db = require('../config/db');

const PUBLIC_FIELDS = 'id, full_name, email, phone, role, status, created_at';

// Tìm người dùng theo email hoặc số điện thoại (đăng nhập).
async function findByAccount(account) {
    const [rows] = await db.query(
        'SELECT * FROM users WHERE email = ? OR phone = ? LIMIT 1', [account, account]);
    return rows[0] || null;
}

// Tìm theo email.
async function findByEmail(email) {
    const [rows] = await db.query('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
    return rows[0] || null;
}

// Tìm theo id (chỉ trường công khai).
async function findById(id) {
    const [rows] = await db.query(`SELECT ${PUBLIC_FIELDS} FROM users WHERE id = ?`, [id]);
    return rows[0] || null;
}

// Tìm tài khoản trùng email hoặc SĐT.
async function findDuplicate(email, phone) {
    const [rows] = await db.query(
        'SELECT email, phone FROM users WHERE email = ? OR phone = ? LIMIT 1', [email, phone]);
    return rows[0] || null;
}

// Tạo tài khoản, trả về id.
async function create({ fullName, email, phone, passwordHash, role = 'customer' }) {
    const [result] = await db.query(
        'INSERT INTO users (full_name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)',
        [fullName, email, phone, passwordHash, role]);
    return result.insertId;
}

// Sửa họ tên, SĐT.
async function updateProfile(id, { fullName, phone }) {
    await db.query('UPDATE users SET full_name = ?, phone = ? WHERE id = ?', [fullName, phone, id]);
}

// Lưu mã đặt lại mật khẩu (đã băm) và hạn dùng.
async function setResetToken(id, tokenHash, expiresAt) {
    await db.query('UPDATE users SET reset_token_hash = ?, reset_token_expires = ? WHERE id = ?',
        [tokenHash, expiresAt, id]);
}

// Tìm người dùng theo mã đặt lại còn hạn.
async function findByResetToken(tokenHash) {
    const [rows] = await db.query(
        'SELECT id FROM users WHERE reset_token_hash = ? AND reset_token_expires > NOW() LIMIT 1',
        [tokenHash]);
    return rows[0] || null;
}

// Đổi mật khẩu và xóa mã đặt lại.
async function updatePassword(id, passwordHash) {
    await db.query(
        'UPDATE users SET password_hash = ?, reset_token_hash = NULL, reset_token_expires = NULL WHERE id = ?',
        [passwordHash, id]);
}

// Lấy chuỗi băm mật khẩu hiện tại.
async function getPasswordHash(id) {
    const [rows] = await db.query('SELECT password_hash FROM users WHERE id = ?', [id]);
    return rows[0] ? rows[0].password_hash : null;
}

module.exports = {
    PUBLIC_FIELDS, findByAccount, findByEmail, findById, findDuplicate, create,
    updateProfile, setResetToken, findByResetToken, updatePassword, getPasswordHash
};
