/**
 * Middleware xác thực: đọc token JWT trong header Authorization và kiểm tra quyền (vai trò) người dùng.
 */
const { verify } = require('../utils/jwt');
const HttpError = require('../utils/httpError');

// Bắt buộc đăng nhập
function requireAuth(req, res, next) {
    const match = /^Bearer (.+)$/.exec(req.headers.authorization || '');
    const payload = match && verify(match[1]);
    if (!payload) return next(new HttpError(401, 'Vui lòng đăng nhập để tiếp tục'));
    req.user = { id: payload.sub, role: payload.role };
    next();
}

// Đọc thông tin đăng nhập nếu có, không bắt buộc
function optionalAuth(req, res, next) {
    const match = /^Bearer (.+)$/.exec(req.headers.authorization || '');
    const payload = match && verify(match[1]);
    if (payload) req.user = { id: payload.sub, role: payload.role };
    next();
}

// Phân quyền theo vai trò
const requireRole = (...roles) => (req, res, next) =>
    req.user && roles.includes(req.user.role)
        ? next()
        : next(new HttpError(403, 'Bạn không có quyền thực hiện thao tác này'));

module.exports = { requireAuth, optionalAuth, requireRole };
