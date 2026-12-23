/**
 * Tiện ích cổng thanh toán VNPAY: tạo URL thanh toán có chữ ký và kiểm tra chữ ký kết quả trả về.
 */
const crypto = require('crypto');
const { VNPAY } = require('../config/env');

// Sắp xếp tham số theo tên và mã hóa giống code mẫu của VNPay (khoảng trắng thành '+').
function encode(params) {
    return Object.keys(params).sort()
        .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(params[k]).replace(/%20/g, '+')}`)
        .join('&');
}

// Ký chuỗi tham số bằng HMAC-SHA512 với khóa bí mật VNPAY.
function sign(params, secret = VNPAY.hashSecret) {
    return crypto.createHmac('sha512', secret).update(Buffer.from(encode(params), 'utf-8')).digest('hex');
}

// Định dạng yyyyMMddHHmmss theo giờ Việt Nam (GMT+7)
function vnDate(date = new Date()) {
    return new Date(date.getTime() + 7 * 3600e3).toISOString().replace(/\D/g, '').slice(0, 14);
}

// Tạo đường dẫn chuyển khách sang trang thanh toán VNPAY.
function buildPaymentUrl({ txnRef, amount, orderInfo, ipAddr }) {
    const params = {
        vnp_Version: '2.1.0',
        vnp_Command: 'pay',
        vnp_TmnCode: VNPAY.tmnCode,
        vnp_Locale: 'vn',
        vnp_CurrCode: 'VND',
        vnp_TxnRef: txnRef,
        vnp_OrderInfo: orderInfo,
        vnp_OrderType: 'other',
        vnp_Amount: Math.round(Number(amount) * 100), // VNPay tính theo đơn vị 1/100 đồng
        vnp_ReturnUrl: VNPAY.returnUrl,
        vnp_IpAddr: ipAddr,
        vnp_CreateDate: vnDate()
    };
    return `${VNPAY.url}?${encode(params)}&vnp_SecureHash=${sign(params)}`;
}

// Kiểm tra chữ ký trên dữ liệu VNPay gửi về (query string của IPN / Return URL)
function verify(query, secret = VNPAY.hashSecret) {
    const { vnp_SecureHash, vnp_SecureHashType, ...rest } = query;
    if (typeof vnp_SecureHash !== 'string') return false;
    const expected = sign(rest, secret);
    const received = vnp_SecureHash.toLowerCase();
    return received.length === expected.length &&
        crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(received));
}

// vnp_TxnRef có dạng "<orderId>_<thời điểm>"
function orderIdFromTxnRef(txnRef) {
    return Number(String(txnRef || '').split('_')[0]);
}

module.exports = { buildPaymentUrl, verify, sign, orderIdFromTxnRef };
