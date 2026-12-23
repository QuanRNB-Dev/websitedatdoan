/**
 * Đọc file .env và gom các biến cấu hình (cổng, CSDL, JWT, VNPAY...) thành một đối tượng dùng chung.
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const PLACEHOLDER = 'thay-bang-chuoi-ngau-nhien';

// JWT_SECRET bắt buộc phải được đặt và đủ dài; không có giá trị mặc định.
function getJwtSecret() {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.includes(PLACEHOLDER) || secret.length < 32) {
        throw new Error(
            'JWT_SECRET chưa được cấu hình đúng (cần ít nhất 32 ký tự và không dùng giá trị mẫu). ' +
            'Xem hướng dẫn trong .env.example'
        );
    }
    return secret;
}

// SSL cho MySQL trên cloud (Aiven, TiDB Cloud, Azure...): bật bằng DB_SSL=true.
// DB_SSL_CA: nội dung chứng chỉ CA (PEM). Có thể dán trên 1 dòng, thay xuống dòng bằng \n.
function getDbSsl() {
    if (String(process.env.DB_SSL).toLowerCase() !== 'true') return undefined;
    const ssl = { minVersion: 'TLSv1.2', rejectUnauthorized: true };
    if (process.env.DB_SSL_CA) ssl.ca = process.env.DB_SSL_CA.replace(/\\n/g, '\n');
    return ssl;
}

module.exports = {
    PORT: Number(process.env.PORT) || 3000,
    NODE_ENV: process.env.NODE_ENV || 'development',
    JWT_EXPIRES_SECONDS: Number(process.env.JWT_EXPIRES_SECONDS) || 7 * 24 * 3600,
    DB: {
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'mcdonalds_db',
        port: Number(process.env.DB_PORT) || 3306,
        ssl: getDbSsl()
    },
    // Bật 2 nút giả lập quét mã thành công/thất bại để test. PHẢI tắt khi chạy thật:
    // khi bật, khách tự đánh dấu đơn đã thanh toán được mà không trả tiền.
    PAYMENT_SIMULATION: String(process.env.PAYMENT_SIMULATION).toLowerCase() === 'true',
    VNPAY: {
        tmnCode: process.env.VNP_TMN_CODE || '',
        hashSecret: process.env.VNP_HASH_SECRET || '',
        url: process.env.VNP_URL || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html',
        returnUrl: process.env.VNP_RETURN_URL || ''
    },
    getJwtSecret
};

