const router = require('express').Router();
const controller = require('../controllers/authController');
const wrap = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');

router.post('/register', wrap(controller.register));
router.post('/login', wrap(controller.login));
router.get('/me', requireAuth, wrap(controller.me));
router.post('/forgot-password', wrap(controller.forgotPassword));
router.post('/reset-password', wrap(controller.resetPassword));
router.post('/change-password', requireAuth, wrap(controller.changePassword));

module.exports = router;
