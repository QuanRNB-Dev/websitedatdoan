const router = require('express').Router();
const controller = require('../controllers/adminController');
const wrap = require('../utils/asyncHandler');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth, requireRole('admin'));

router.get('/statistics', wrap(controller.statistics));

// Thực đơn
router.get('/products', wrap(controller.listProducts));
router.post('/products', wrap(controller.createProduct));
router.put('/products/:id', wrap(controller.updateProduct));
router.patch('/products/:id/availability', wrap(controller.toggleProduct));
router.delete('/products/:id', wrap(controller.deleteProduct));

// Nguyên liệu và định lượng món ăn
router.get('/ingredients', wrap(controller.listIngredients));
router.post('/ingredients', wrap(controller.createIngredient));
router.get('/products/:id/recipe', wrap(controller.getRecipe));
router.put('/products/:id/recipe', wrap(controller.saveRecipe));

// Tải ảnh món ăn lên (lưu trong CSDL, trả về đường dẫn /api/images/:id)
router.post('/uploads', wrap(require('../controllers/imageController').upload));

// Danh mục
router.get('/categories', wrap(controller.listCategories));
router.post('/categories', wrap(controller.createCategory));
router.put('/categories/:id', wrap(controller.updateCategory));
router.delete('/categories/:id', wrap(controller.deleteCategory));

// Khách hàng và tài khoản
router.get('/customers', wrap(controller.listCustomers));
router.patch('/customers/:id/status', wrap(controller.setCustomerStatus));
router.patch('/customers/:id/role', wrap(controller.setCustomerRole));

// Cửa hàng
router.get('/store', wrap(controller.getStore));
router.put('/store', wrap(controller.updateStore));
router.patch('/store/status', wrap(controller.setStoreStatus));

// Mã giảm giá
router.get('/promotions', wrap(controller.listPromotions));
router.post('/promotions', wrap(controller.createPromotion));
router.put('/promotions/:id', wrap(controller.updatePromotion));
router.patch('/promotions/:id/status', wrap(controller.togglePromotion));
router.delete('/promotions/:id', wrap(controller.deletePromotion));

module.exports = router;
