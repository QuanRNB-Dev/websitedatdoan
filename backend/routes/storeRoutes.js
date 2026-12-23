/**
 * Định tuyến /api/store: thông tin cửa hàng công khai (giờ mở cửa, phí giao...).
 */
const router = require('express').Router();
const controller = require('../controllers/storeController');
const wrap = require('../utils/asyncHandler');

router.get('/', wrap(controller.get));

module.exports = router;
