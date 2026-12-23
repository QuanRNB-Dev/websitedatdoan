/**
 * Các hàm kiểm tra và chuẩn hóa dữ liệu đầu vào: email, số điện thoại, mật khẩu, slug.
 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^(0|\+84)\d{9}$/;

// Kiểm tra email đúng định dạng.
const isEmail = (v) => typeof v === 'string' && v.trim().length <= 150 && EMAIL_RE.test(v.trim());
// Kiểm tra số điện thoại Việt Nam hợp lệ.
const isPhone = (v) => typeof v === 'string' && PHONE_RE.test(v.replace(/\s/g, ''));
// Chuẩn hóa số điện thoại: bỏ khoảng trắng, đổi +84 thành 0.
const normalizePhone = (v) => String(v).replace(/\s/g, '').replace(/^\+84/, '0');
// Chuẩn hóa email: bỏ khoảng trắng, chuyển chữ thường.
const normalizeEmail = (v) => String(v).trim().toLowerCase();

// Mật khẩu: tối thiểu 8 ký tự, gồm cả chữ và số
function passwordError(v) {
    if (typeof v !== 'string' || v.length < 8) return 'Mật khẩu phải có ít nhất 8 ký tự';
    if (v.length > 72) return 'Mật khẩu không được dài quá 72 ký tự';
    if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return 'Mật khẩu phải gồm cả chữ và số';
    return null;
}

// Chuyển tên món thành slug không dấu
function toSlug(text) {
    return String(text)
        .normalize('NFD').replace(/[̀-ͯ]/g, '')
        .replace(/đ/g, 'd').replace(/Đ/g, 'D')
        .toLowerCase().trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

module.exports = { isEmail, isPhone, normalizePhone, normalizeEmail, passwordError, toSlug };
