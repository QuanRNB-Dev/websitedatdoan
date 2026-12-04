const router = require('express').Router();
const controller = require('../controllers/accountController');
const wrap = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

router.put('/profile', wrap(controller.updateProfile));

router.get('/addresses', wrap(controller.listAddresses));
router.post('/addresses', wrap(controller.createAddress));
router.put('/addresses/:id', wrap(controller.updateAddress));
router.patch('/addresses/:id/default', wrap(controller.setDefaultAddress));
router.delete('/addresses/:id', wrap(controller.deleteAddress));

router.get('/reviews', wrap(controller.listMyReviews));
router.post('/reviews', wrap(controller.createReview));

module.exports = router;
