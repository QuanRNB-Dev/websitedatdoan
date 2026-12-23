/**
 * Xử lý API tài khoản người dùng: sửa hồ sơ, quản lý sổ địa chỉ giao hàng, gửi và xem đánh giá món ăn.
 */
const Address = require('../models/addressModel');
const User = require('../models/userModel');
const Review = require('../models/reviewModel');
const HttpError = require('../utils/httpError');
const { isPhone, normalizePhone } = require('../utils/validators');

const MAX_ADDRESSES = 10;

// Kiểm tra dữ liệu địa chỉ gửi lên (tên, SĐT người nhận, địa chỉ, thành phố).
function validateAddress(body) {
    const { receiverName, receiverPhone, addressLine, city } = body || {};
    if (typeof receiverName !== 'string' || receiverName.trim().length < 2) {
        throw new HttpError(400, 'Vui lòng nhập tên người nhận');
    }
    if (!isPhone(receiverPhone)) throw new HttpError(400, 'Số điện thoại không hợp lệ');
    if (typeof addressLine !== 'string' || addressLine.trim().length < 5) {
        throw new HttpError(400, 'Vui lòng nhập địa chỉ cụ thể (số nhà, tên đường)');
    }
    if (typeof city !== 'string' || !city.trim()) {
        throw new HttpError(400, 'Vui lòng nhập tỉnh/thành phố');
    }
    return {
        receiverName: receiverName.trim().slice(0, 100),
        receiverPhone: normalizePhone(receiverPhone),
        addressLine: addressLine.trim().slice(0, 255),
        ward: (body.ward || '').trim().slice(0, 100) || null,
        district: (body.district || '').trim().slice(0, 100) || null,
        city: city.trim().slice(0, 100),
        isDefault: !!body.isDefault
    };
}

// Đổi bản ghi địa chỉ trong CSDL sang dạng JSON trả về giao diện.
const serializeAddress = (a) => ({
    id: a.id,
    receiverName: a.receiver_name,
    receiverPhone: a.receiver_phone,
    addressLine: a.address_line,
    ward: a.ward,
    district: a.district,
    city: a.city,
    isDefault: !!a.is_default,
    fullAddress: [a.address_line, a.ward, a.district, a.city].filter(Boolean).join(', ')
});

// PUT /api/account/profile - sửa họ tên, email, số điện thoại
exports.updateProfile = async (req, res) => {
    const { fullName, phone } = req.body || {};
    if (typeof fullName !== 'string' || fullName.trim().length < 2) {
        throw new HttpError(400, 'Họ và tên không hợp lệ');
    }
    if (!isPhone(phone)) throw new HttpError(400, 'Số điện thoại không hợp lệ');

    const tel = normalizePhone(phone);
    const duplicate = await User.findDuplicate('', tel);
    if (duplicate && duplicate.phone === tel) {
        const current = await User.findById(req.user.id);
        if (current.phone !== tel) throw new HttpError(409, 'Số điện thoại đã được sử dụng');
    }

    await User.updateProfile(req.user.id, { fullName: fullName.trim(), phone: tel });
    const user = await User.findById(req.user.id);
    res.json({
        success: true,
        message: 'Cập nhật thông tin thành công',
        data: { user: { id: user.id, fullName: user.full_name, email: user.email, phone: user.phone, role: user.role } }
    });
};

// GET /api/account/addresses - lấy sổ địa chỉ
exports.listAddresses = async (req, res) => {
    const items = await Address.findByUser(req.user.id);
    res.json({ success: true, data: items.map(serializeAddress) });
};

// POST /api/account/addresses - thêm địa chỉ mới
exports.createAddress = async (req, res) => {
    const count = await Address.countByUser(req.user.id);
    if (count >= MAX_ADDRESSES) {
        throw new HttpError(400, `Bạn chỉ có thể lưu tối đa ${MAX_ADDRESSES} địa chỉ`);
    }
    const data = validateAddress(req.body);
    if (count === 0) data.isDefault = true; // địa chỉ đầu tiên là mặc định

    const id = await Address.create(req.user.id, data);
    const address = await Address.findById(id, req.user.id);
    res.status(201).json({ success: true, message: 'Đã thêm địa chỉ', data: serializeAddress(address) });
};

// PUT /api/account/addresses/:id - sửa địa chỉ
exports.updateAddress = async (req, res) => {
    const data = validateAddress(req.body);
    const ok = await Address.update(Number(req.params.id), req.user.id, data);
    if (!ok) throw new HttpError(404, 'Không tìm thấy địa chỉ');

    const address = await Address.findById(Number(req.params.id), req.user.id);
    res.json({ success: true, message: 'Đã cập nhật địa chỉ', data: serializeAddress(address) });
};

// PATCH /api/account/addresses/:id/default - đặt địa chỉ mặc định
exports.setDefaultAddress = async (req, res) => {
    const ok = await Address.setDefault(Number(req.params.id), req.user.id);
    if (!ok) throw new HttpError(404, 'Không tìm thấy địa chỉ');
    res.json({ success: true, message: 'Đã đặt làm địa chỉ mặc định' });
};

// DELETE /api/account/addresses/:id - xóa địa chỉ
exports.deleteAddress = async (req, res) => {
    const ok = await Address.remove(Number(req.params.id), req.user.id);
    if (!ok) throw new HttpError(404, 'Không tìm thấy địa chỉ');
    res.json({ success: true, message: 'Đã xóa địa chỉ' });
};

// POST /api/account/reviews - đánh giá món ăn trong đơn đã hoàn thành
exports.createReview = async (req, res) => {
    const productId = Number(req.body.productId);
    const orderId = Number(req.body.orderId);
    const rating = Number(req.body.rating);
    const comment = typeof req.body.comment === 'string' ? req.body.comment.trim().slice(0, 500) : null;

    if (!Number.isInteger(productId) || !Number.isInteger(orderId)) {
        throw new HttpError(400, 'Dữ liệu đánh giá không hợp lệ');
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        throw new HttpError(400, 'Vui lòng chọn số sao từ 1 đến 5');
    }

    const allowed = await Review.canReview(req.user.id, productId, orderId);
    if (!allowed) {
        throw new HttpError(403, 'Bạn chỉ có thể đánh giá món ăn trong đơn hàng đã hoàn thành của mình');
    }
    if (await Review.exists(req.user.id, productId, orderId)) {
        throw new HttpError(409, 'Bạn đã đánh giá món ăn này trong đơn hàng này');
    }

    await Review.create({ userId: req.user.id, productId, orderId, rating, comment });
    res.status(201).json({ success: true, message: 'Cảm ơn bạn đã đánh giá!' });
};

// GET /api/account/reviews?orderId=...
exports.listMyReviews = async (req, res) => {
    const orderId = Number(req.query.orderId);
    if (!Number.isInteger(orderId)) throw new HttpError(400, 'Thiếu mã đơn hàng');
    const items = await Review.findByUserAndOrder(req.user.id, orderId);
    res.json({ success: true, data: items });
};
