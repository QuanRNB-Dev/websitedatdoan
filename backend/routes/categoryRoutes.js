const router = require('express').Router();
const controller = require('../controllers/productController');
const wrap = require('../utils/asyncHandler');

router.get('/', wrap(controller.categories));

module.exports = router;
