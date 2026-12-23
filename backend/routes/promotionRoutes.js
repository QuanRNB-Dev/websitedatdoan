/**
 * Định tuyến /api/promotions: danh sách mã giảm giá khách đang dùng được.
 */
const router = require('express').Router();
const Promotion = require('../models/promotionModel');
const wrap = require('../utils/asyncHandler');

// GET /api/promotions - danh sách mã giảm giá đang có hiệu lực
router.get('/', wrap(async (req, res) => {
    const items = await Promotion.findAvailable();
    res.json({
        success: true,
        data: items.map((p) => ({
            code: p.code,
            description: p.description,
            discountType: p.discount_type,
            discountValue: p.discount_value,
            minOrder: p.min_order,
            maxDiscount: p.max_discount,
            endsAt: p.ends_at
        }))
    });
}));

module.exports = router;
