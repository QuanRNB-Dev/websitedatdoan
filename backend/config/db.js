/**
 * Tạo pool kết nối MySQL dùng chung cho toàn bộ model.
 */
const mysql = require('mysql2/promise');
const { DB } = require('./env');

// Dùng pool + API promise để các model có thể gọi await db.query(...)
const pool = mysql.createPool({
    ...DB,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: 'utf8mb4',
    dateStrings: true
});

// Kiểm tra kết nối khi khởi động, báo lỗi rõ ràng bằng tiếng Việt
async function testConnection() {
    const conn = await pool.getConnection();
    try {
        await conn.ping();
    } finally {
        conn.release();
    }
}

module.exports = pool;
module.exports.testConnection = testConnection;
