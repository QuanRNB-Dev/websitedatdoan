const router = require('express').Router();
const controller = require('../controllers/orderController');
const wrap = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

router.post('/', wrap(controller.create));
router.get('/', wrap(controller.listMine));
router.get('/:id', wrap(controller.detail));
router.patch('/:id/cancel', wrap(controller.cancel));
router.patch('/:id/received', wrap(controller.confirmReceived));

module.exports = router;
