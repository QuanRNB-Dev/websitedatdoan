/**
 * Xử lý API thông tin cửa hàng công khai.
 */
const Store = require('../models/storeModel');

// GET /api/store  - thông tin công khai của cửa hàng
exports.get = async (req, res) => {
    const store = await Store.get();
    if (!store) {
        return res.json({ success: true, data: null, message: 'Chưa có thông tin cửa hàng' });
    }
    res.json({
        success: true,
        data: {
            name: store.name,
            logoUrl: store.logo_url,
            address: store.address,
            phone: store.phone,
            email: store.email,
            openTime: store.open_time,
            closeTime: store.close_time,
            deliveryFee: store.delivery_fee,
            isOpen: !!store.is_open
        }
    });
};
