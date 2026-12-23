/**
 * Băm và kiểm tra mật khẩu bằng thuật toán scrypt.
 */
const crypto = require('crypto');

// Băm mật khẩu bằng scrypt của Node (không cần cài thêm thư viện ngoài).
// Định dạng lưu: scrypt$<salt hex>$<hash hex>
function hashPassword(plain) {
    const salt = crypto.randomBytes(16);
    const hash = crypto.scryptSync(plain, salt, 64);
    return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

// So khớp mật khẩu người dùng nhập với chuỗi băm đã lưu (so sánh an toàn thời gian).
function verifyPassword(plain, stored) {
    const parts = String(stored).split('$');
    if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
    const expected = Buffer.from(parts[2], 'hex');
    if (expected.length === 0) return false;
    const actual = crypto.scryptSync(plain, Buffer.from(parts[1], 'hex'), expected.length);
    return crypto.timingSafeEqual(actual, expected);
}

module.exports = { hashPassword, verifyPassword };
