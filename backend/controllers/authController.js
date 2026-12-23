/**
 * Xử lý API xác thực: đăng ký, đăng nhập, lấy thông tin người dùng, quên/đặt lại/đổi mật khẩu.
 */
const crypto = require('crypto');
const User = require('../models/userModel');
const HttpError = require('../utils/httpError');
const { hashPassword, verifyPassword } = require('../utils/password');
const { sign } = require('../utils/jwt');
const { isEmail, isPhone, normalizePhone, normalizeEmail, passwordError } = require('../utils/validators');
const { NODE_ENV } = require('../config/env');

// Chỉ lấy các trường an toàn của người dùng để trả về (không có mật khẩu).
const toPublic = (u) => ({
    id: u.id, fullName: u.full_name, email: u.email, phone: u.phone, role: u.role
});
// Băm SHA-256 (dùng cho mã đặt lại mật khẩu).
const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');
// Tạo token đăng nhập chứa id và vai trò người dùng.
const issueToken = (u) => sign({ sub: u.id, role: u.role });

// POST /api/auth/register - tạo tài khoản mới và đăng nhập luôn
exports.register = async (req, res) => {
    const { fullName, email, phone, password, confirmPassword } = req.body || {};

    if (typeof fullName !== 'string' || fullName.trim().length < 2 || fullName.trim().length > 100) {
        throw new HttpError(400, 'Họ và tên phải từ 2 đến 100 ký tự');
    }
    if (!isEmail(email)) throw new HttpError(400, 'Email không đúng định dạng');
    if (!isPhone(phone)) throw new HttpError(400, 'Số điện thoại không hợp lệ (10 số, bắt đầu bằng 0)');

    const pwError = passwordError(password);
    if (pwError) throw new HttpError(400, pwError);
    if (password !== confirmPassword) throw new HttpError(400, 'Mật khẩu xác nhận không khớp');

    const mail = normalizeEmail(email);
    const tel = normalizePhone(phone);

    const duplicate = await User.findDuplicate(mail, tel);
    if (duplicate) {
        throw new HttpError(409, duplicate.email === mail
            ? 'Email đã được sử dụng' : 'Số điện thoại đã được sử dụng');
    }

    const id = await User.create({
        fullName: fullName.trim(), email: mail, phone: tel, passwordHash: hashPassword(password)
    });
    const user = await User.findById(id);

    res.status(201).json({
        success: true,
        message: 'Đăng ký tài khoản thành công',
        data: { token: issueToken(user), user: toPublic(user) }
    });
};

// POST /api/auth/login  (đăng nhập bằng email hoặc số điện thoại)
exports.login = async (req, res) => {
    const { account, password } = req.body || {};
    if (typeof account !== 'string' || !account.trim() || typeof password !== 'string' || !password) {
        throw new HttpError(400, 'Vui lòng nhập đầy đủ tài khoản và mật khẩu');
    }

    const value = isPhone(account) ? normalizePhone(account) : normalizeEmail(account);
    const user = await User.findByAccount(value);

    // Dùng chung một thông báo cho "không tồn tại" và "sai mật khẩu" để tránh dò tài khoản
    if (!user || !verifyPassword(password, user.password_hash)) {
        throw new HttpError(401, 'Tài khoản hoặc mật khẩu không đúng');
    }
    if (user.status === 'locked') {
        throw new HttpError(403, 'Tài khoản đã bị khóa. Vui lòng liên hệ cửa hàng.');
    }

    res.json({
        success: true,
        message: 'Đăng nhập thành công',
        data: { token: issueToken(user), user: toPublic(user) }
    });
};

// GET /api/auth/me - thông tin người đang đăng nhập
exports.me = async (req, res) => {
    const user = await User.findById(req.user.id);
    if (!user) throw new HttpError(401, 'Phiên đăng nhập không còn hợp lệ');
    res.json({ success: true, data: { user: toPublic(user) } });
};

// POST /api/auth/forgot-password
// Chưa nối dịch vụ gửi email: ở chế độ development, liên kết được in ra console của server.
exports.forgotPassword = async (req, res) => {
    const { email } = req.body || {};
    if (!isEmail(email)) throw new HttpError(400, 'Email không đúng định dạng');

    const user = await User.findByEmail(normalizeEmail(email));
    if (user) {
        const rawToken = crypto.randomBytes(32).toString('hex');
        const expires = new Date(Date.now() + 30 * 60 * 1000); // 30 phút
        await User.setResetToken(user.id, sha256(rawToken), expires);

        if (NODE_ENV !== 'production') {
            console.log(`\n[DEV] Liên kết đặt lại mật khẩu cho ${user.email}:`);
            console.log(`      http://localhost:3000/pages/reset-password.html?token=${rawToken}\n`);
        }
        // TODO: khi triển khai thật, gửi liên kết này qua email (SMTP / dịch vụ gửi mail).
    }

    // Luôn trả về cùng một phản hồi, dù email có tồn tại hay không
    res.json({
        success: true,
        message: 'Nếu email tồn tại trong hệ thống, liên kết đặt lại mật khẩu đã được gửi đến hộp thư của bạn.'
    });
};

// POST /api/auth/reset-password - đặt mật khẩu mới bằng mã trong liên kết
exports.resetPassword = async (req, res) => {
    const { token, password, confirmPassword } = req.body || {};
    if (typeof token !== 'string' || !token) throw new HttpError(400, 'Liên kết không hợp lệ');

    const pwError = passwordError(password);
    if (pwError) throw new HttpError(400, pwError);
    if (password !== confirmPassword) throw new HttpError(400, 'Mật khẩu xác nhận không khớp');

    const user = await User.findByResetToken(sha256(token));
    if (!user) throw new HttpError(400, 'Liên kết đã hết hạn hoặc không hợp lệ');

    await User.updatePassword(user.id, hashPassword(password));
    res.json({ success: true, message: 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập lại.' });
};

// POST /api/auth/change-password - đổi mật khẩu khi đã đăng nhập
exports.changePassword = async (req, res) => {
    const { currentPassword, newPassword, confirmPassword } = req.body || {};
    const pwError = passwordError(newPassword);
    if (pwError) throw new HttpError(400, pwError);
    if (newPassword !== confirmPassword) throw new HttpError(400, 'Mật khẩu xác nhận không khớp');

    const hash = await User.getPasswordHash(req.user.id);
    if (!hash || typeof currentPassword !== 'string' || !verifyPassword(currentPassword, hash)) {
        throw new HttpError(400, 'Mật khẩu hiện tại không đúng');
    }

    await User.updatePassword(req.user.id, hashPassword(newPassword));
    res.json({ success: true, message: 'Đổi mật khẩu thành công' });
};
