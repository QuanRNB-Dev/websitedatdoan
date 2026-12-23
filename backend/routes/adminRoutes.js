/**
 * Định tuyến /api/admin (chỉ quản trị viên): thống kê, món ăn, nguyên liệu, danh mục, tài khoản, cửa hàng, mã giảm giá.
 */
const router = require('express').Router();
const controller = require('../controllers/adminController');
const wrap = require('../utils/asyncHandler');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth, requireRole('admin'));

router.get('/statistics', wrap(controller.statistics));  // Thống kê doanh thu, đơn hàng

// Thực đơn
router.get('/products', wrap(controller.listProducts));  // Danh sách món
router.post('/products', wrap(controller.createProduct));  // Thêm món
router.put('/products/:id', wrap(controller.updateProduct));  // Sửa món
router.patch('/products/:id/availability', wrap(controller.toggleProduct));  // Bật/tắt bán món
router.delete('/products/:id', wrap(controller.deleteProduct));  // Xóa món

// Nguyên liệu và định lượng món ăn
router.get('/ingredients', wrap(controller.listIngredients));  // Danh sách nguyên liệu
router.post('/ingredients', wrap(controller.createIngredient));  // Thêm nguyên liệu
router.get('/products/:id/recipe', wrap(controller.getRecipe));  // Xem định lượng của món
router.put('/products/:id/recipe', wrap(controller.saveRecipe));  // Lưu định lượng của món

// Tải ảnh món ăn lên (lưu trong CSDL, trả về đường dẫn /api/images/:id)
router.post('/uploads', wrap(require('../controllers/imageController').upload));

// Danh mục
router.get('/categories', wrap(controller.listCategories));  // Danh sách danh mục
router.post('/categories', wrap(controller.createCategory));  // Thêm danh mục
router.put('/categories/:id', wrap(controller.updateCategory));  // Sửa danh mục
router.delete('/categories/:id', wrap(controller.deleteCategory));  // Xóa danh mục

// Khách hàng và tài khoản
router.get('/customers', wrap(controller.listCustomers));  // Danh sách tài khoản
router.patch('/customers/:id/status', wrap(controller.setCustomerStatus));  // Khóa/mở khóa tài khoản
router.patch('/customers/:id/role', wrap(controller.setCustomerRole));  // Đổi vai trò tài khoản

// Cửa hàng
router.get('/store', wrap(controller.getStore));  // Xem thông tin cửa hàng
router.put('/store', wrap(controller.updateStore));  // Sửa thông tin cửa hàng
router.patch('/store/status', wrap(controller.setStoreStatus));  // Mở/đóng cửa hàng

// Mã giảm giá
router.get('/promotions', wrap(controller.listPromotions));  // Danh sách mã giảm giá
router.post('/promotions', wrap(controller.createPromotion));  // Thêm mã
router.put('/promotions/:id', wrap(controller.updatePromotion));  // Sửa mã
router.patch('/promotions/:id/status', wrap(controller.togglePromotion));  // Bật/tắt mã
router.delete('/promotions/:id', wrap(controller.deletePromotion));  // Xóa mã

module.exports = router;
