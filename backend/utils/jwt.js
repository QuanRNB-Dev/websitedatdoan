/**
 * Tạo và kiểm tra token đăng nhập JWT (HS256) bằng module crypto.
 */
const crypto = require('crypto');
const { getJwtSecret, JWT_EXPIRES_SECONDS } = require('../config/env');

// Mã hóa đối tượng thành chuỗi base64url (một phần của JWT).
const encode = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');

// Tự cài JWT HS256 bằng module crypto có sẵn của Node
function sign(payload) {
    const now = Math.floor(Date.now() / 1000);
    const header = encode({ alg: 'HS256', typ: 'JWT' });
    const body = encode({ ...payload, iat: now, exp: now + JWT_EXPIRES_SECONDS });
    const signature = crypto.createHmac('sha256', getJwtSecret())
        .update(`${header}.${body}`).digest('base64url');
    return `${header}.${body}.${signature}`;
}

// Kiểm tra chữ ký và hạn dùng của token; hợp lệ trả về payload, ngược lại trả null.
function verify(token) {
    const parts = String(token).split('.');
    if (parts.length !== 3) return null;
    const [header, body, signature] = parts;
    const expected = crypto.createHmac('sha256', getJwtSecret())
        .update(`${header}.${body}`).digest();
    const given = Buffer.from(signature, 'base64url');
    if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
    try {
        const payload = JSON.parse(Buffer.from(body, 'base64url').toString());
        if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
        return payload;
    } catch {
        return null;
    }
}

module.exports = { sign, verify };
