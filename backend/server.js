/**
 * Điểm khởi động máy chủ Express: nạp middleware, phục vụ giao diện tĩnh (frontend), gắn các nhóm API và xử lý lỗi chung.
 */
const path = require('path');
const express = require('express');

const { PORT, NODE_ENV } = require('./config/env');
const db = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Tải ảnh lên gửi dạng base64 nên cần giới hạn lớn hơn (ảnh tối đa 2 MB ~ 2,7 MB base64).
// Phải đặt trước bộ đọc JSON chung; các đường dẫn khác vẫn giới hạn 1 MB.
app.use('/api/admin/uploads', express.json({ limit: '4mb' }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Phục vụ luôn phần giao diện: frontend và backend cùng một địa chỉ,
// nhờ vậy không cần cấu hình CORS.
const frontendDir = path.join(__dirname, '../frontend');
app.use(express.static(frontendDir));

// ---- API ----
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/store', require('./routes/storeRoutes'));
app.use('/api/promotions', require('./routes/promotionRoutes'));
app.use('/api/cart', require('./routes/cartRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/payments', require('./routes/paymentRoutes'));
app.use('/api/account', require('./routes/accountRoutes'));
app.use('/api/staff', require('./routes/staffRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.get('/api/images/:id', require('./utils/asyncHandler')(require('./controllers/imageController').serve));

app.get('/api/health', (req, res) => res.json({ success: true, message: 'Server đang hoạt động' }));

// Trang chủ: chuyển hướng (không trả file trực tiếp) để các link tương đối
// trong trang như "menu.html" được tính đúng theo thư mục /pages/
app.get('/', (req, res) => res.redirect('/pages/index.html'));

app.use(notFound);
app.use(errorHandler);

// Kiểm tra kết nối MySQL rồi mới mở cổng lắng nghe; lỗi kết nối thì dừng chương trình.
async function start() {
    try {
        await db.testConnection();
        console.log('Kết nối MySQL thành công');
    } catch (error) {
        console.error('Không kết nối được MySQL:', error.message);
        console.error('Kiểm tra lại thông tin trong file backend/.env (DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, DB_PORT)');
        process.exit(1);
    }

    app.listen(PORT, () => {
        console.log(`Server chạy tại cổng ${PORT}  (chế độ: ${NODE_ENV})  - máy này: http://localhost:${PORT}`);
    });
}

if (require.main === module) start();

module.exports = app;
