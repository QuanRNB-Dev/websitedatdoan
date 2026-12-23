/**
 * Định tuyến /api/products: món nổi bật, danh sách và chi tiết món.
 */
const router = require('express').Router();
const controller = require('../controllers/productController');
const wrap = require('../utils/asyncHandler');

router.get('/featured', wrap(controller.featured));  // Món nổi bật cho trang chủ
router.get('/', wrap(controller.list));  // Danh sách món (lọc, tìm kiếm, phân trang)
router.get('/:slug', wrap(controller.detail));  // Chi tiết món theo slug

module.exports = router;
