const router = require('express').Router();
const controller = require('../controllers/productController');
const wrap = require('../utils/asyncHandler');

router.get('/featured', wrap(controller.featured));
router.get('/', wrap(controller.list));
router.get('/:slug', wrap(controller.detail));

module.exports = router;
