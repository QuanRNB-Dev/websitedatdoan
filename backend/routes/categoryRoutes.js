/**
 * Định tuyến /api/categories: danh sách danh mục món ăn công khai.
 */
const router = require('express').Router();
const controller = require('../controllers/productController');
const wrap = require('../utils/asyncHandler');

router.get('/', wrap(controller.categories));

module.exports = router;
