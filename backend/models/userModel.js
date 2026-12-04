const db = require('../config/db');

const PUBLIC_FIELDS = 'id, full_name, email, phone, role, status, created_at';

async function findByAccount(account) {
    const [rows] = await db.query(
        'SELECT * FROM users WHERE email = ? OR phone = ? LIMIT 1', [account, account]);
    return rows[0] || null;
}

async function findByEmail(email) {
    const [rows] = await db.query('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
    return rows[0] || null;
}

async function findById(id) {
    const [rows] = await db.query(`SELECT ${PUBLIC_FIELDS} FROM users WHERE id = ?`, [id]);
    return rows[0] || null;
}

async function findDuplicate(email, phone) {
    const [rows] = await db.query(
        'SELECT email, phone FROM users WHERE email = ? OR phone = ? LIMIT 1', [email, phone]);
    return rows[0] || null;
}

async function create({ fullName, email, phone, passwordHash, role = 'customer' }) {
    const [result] = await db.query(
        'INSERT INTO users (full_name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)',
        [fullName, email, phone, passwordHash, role]);
    return result.insertId;
}

async function updateProfile(id, { fullName, phone }) {
    await db.query('UPDATE users SET full_name = ?, phone = ? WHERE id = ?', [fullName, phone, id]);
}

async function setResetToken(id, tokenHash, expiresAt) {
    await db.query('UPDATE users SET reset_token_hash = ?, reset_token_expires = ? WHERE id = ?',
        [tokenHash, expiresAt, id]);
}

async function findByResetToken(tokenHash) {
    const [rows] = await db.query(
        'SELECT id FROM users WHERE reset_token_hash = ? AND reset_token_expires > NOW() LIMIT 1',
        [tokenHash]);
    return rows[0] || null;
}

async function updatePassword(id, passwordHash) {
    await db.query(
        'UPDATE users SET password_hash = ?, reset_token_hash = NULL, reset_token_expires = NULL WHERE id = ?',
        [passwordHash, id]);
}

async function getPasswordHash(id) {
    const [rows] = await db.query('SELECT password_hash FROM users WHERE id = ?', [id]);
    return rows[0] ? rows[0].password_hash : null;
}

module.exports = {
    PUBLIC_FIELDS, findByAccount, findByEmail, findById, findDuplicate, create,
    updateProfile, setResetToken, findByResetToken, updatePassword, getPasswordHash
};
