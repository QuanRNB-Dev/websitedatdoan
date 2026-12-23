/**
 * Truy vấn bảng store_info: thông tin cửa hàng (chỉ có một dòng id = 1).
 */
const db = require('../config/db');

// Hệ thống chỉ có một cửa hàng, luôn lưu ở dòng id = 1
async function get() {
    const [rows] = await db.query('SELECT * FROM store_info WHERE id = 1 LIMIT 1');
    return rows[0] || null;
}

// Lưu thông tin cửa hàng (thêm mới hoặc ghi đè).
async function save(data) {
    await db.query(
        `INSERT INTO store_info (id, name, logo_url, address, phone, email, open_time, close_time, delivery_fee, is_open)
         VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), logo_url = VALUES(logo_url), address = VALUES(address),
            phone = VALUES(phone), email = VALUES(email), open_time = VALUES(open_time),
            close_time = VALUES(close_time), delivery_fee = VALUES(delivery_fee), is_open = VALUES(is_open)`,
        [data.name, data.logoUrl, data.address, data.phone, data.email,
         data.openTime, data.closeTime, data.deliveryFee, data.isOpen ? 1 : 0]);
}

// Mở/đóng nhận đơn.
async function setOpen(isOpen) {
    await db.query('UPDATE store_info SET is_open = ? WHERE id = 1', [isOpen ? 1 : 0]);
}

// Lấy phí giao hàng.
async function getDeliveryFee() {
    const [rows] = await db.query('SELECT delivery_fee FROM store_info WHERE id = 1');
    return rows[0] ? rows[0].delivery_fee : 0;
}

module.exports = { get, save, setOpen, getDeliveryFee };
