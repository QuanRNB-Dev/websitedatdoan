const router = require('express').Router();
const controller = require('../controllers/storeController');
const wrap = require('../utils/asyncHandler');

router.get('/', wrap(controller.get));

module.exports = router;
