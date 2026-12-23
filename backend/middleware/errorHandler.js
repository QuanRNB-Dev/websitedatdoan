/**
 * Middleware xử lý đường dẫn không tồn tại (404) và trả lỗi về dạng JSON thống nhất.
 */
const { NODE_ENV } = require('../config/env');

// Trả lỗi 404 khi không có route nào khớp.
function notFound(req, res) {
    res.status(404).json({ success: false, message: 'Không tìm thấy đường dẫn yêu cầu' });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ success: false, message: 'Dữ liệu gửi lên không hợp lệ' });
    }
    // Lỗi kết nối cơ sở dữ liệu
    if (err.code && String(err.code).startsWith('ER_') === false && /ECONNREFUSED|ETIMEDOUT|ENOTFOUND/.test(err.code)) {
        console.error(err);
        return res.status(503).json({ success: false, message: 'Không kết nối được cơ sở dữ liệu, vui lòng thử lại sau' });
    }
    const status = err.status || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({
        success: false,
        message: status >= 500 ? 'Lỗi máy chủ, vui lòng thử lại sau' : err.message,
        ...(NODE_ENV !== 'production' && status >= 500 ? { detail: err.message } : {})
    });
}

module.exports = { notFound, errorHandler };
