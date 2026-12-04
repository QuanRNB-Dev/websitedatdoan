const Cart = require('../models/cartModel');
const Product = require('../models/productModel');
const Store = require('../models/storeModel');
const Promotion = require('../models/promotionModel');
const HttpError = require('../utils/httpError');

const MAX_QUANTITY = 99;

function parseQuantity(value, fallback = 1) {
    const n = Number(value);
    if (!Number.isInteger(n)) return fallback;
    return Math.min(Math.max(n, 0), MAX_QUANTITY);
}

// Tính lại toàn bộ giỏ hàng: tạm tính, phí giao, giảm giá, tổng tiền
async function buildCart(userId, promotionCode) {
    const items = await Cart.getItems(userId);

    const lines = items.map((item) => ({
        productId: item.product_id,
        name: item.name,
        slug: item.slug,
        imageUrl: item.image_url,
        price: item.price,
        salePrice: item.sale_price,
        unitPrice: item.unit_price,
        quantity: item.quantity,
        lineTotal: item.unit_price * item.quantity,
        isAvailable: !!item.is_available
    }));

    // Món đã ngừng bán không được tính vào tiền hàng
    const subtotal = lines
        .filter((line) => line.isAvailable)
        .reduce((sum, line) => sum + line.lineTotal, 0);

    const deliveryFee = subtotal > 0 ? await Store.getDeliveryFee() : 0;

    let discount = 0;
    let promotion = null;
    let promotionError = null;

    if (promotionCode) {
        const found = await Promotion.findActiveByCode(promotionCode);
        const result = Promotion.calculateDiscount(found, subtotal);
        discount = result.discount;
        promotionError = result.error;
        if (found && !result.error) {
            promotion = {
                id: found.id,
                code: found.code,
                description: found.description,
                discount: result.discount
            };
        }
    }

    return {
        items: lines,
        itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
        subtotal,
        deliveryFee,
        discount,
        total: Math.max(subtotal + deliveryFee - discount, 0),
        promotion,
        promotionError
    };
}

// GET /api/cart
exports.get = async (req, res) => {
    const cart = await buildCart(req.user.id, req.query.code);
    res.json({ success: true, data: cart });
};

// POST /api/cart/items
exports.addItem = async (req, res) => {
    const productId = Number(req.body.productId);
    const quantity = parseQuantity(req.body.quantity, 1) || 1;

    if (!Number.isInteger(productId) || productId <= 0) {
        throw new HttpError(400, 'Món ăn không hợp lệ');
    }

    const product = await Product.findById(productId);
    if (!product) throw new HttpError(404, 'Không tìm thấy món ăn');
    if (!product.is_available) throw new HttpError(400, 'Món ăn hiện đã ngừng phục vụ');

    await Cart.addItem(req.user.id, productId, quantity);
    const cart = await buildCart(req.user.id);
    res.json({ success: true, message: 'Đã thêm vào giỏ hàng', data: cart });
};

// PUT /api/cart/items/:productId
exports.updateItem = async (req, res) => {
    const productId = Number(req.params.productId);
    const quantity = parseQuantity(req.body.quantity, -1);

    if (!Number.isInteger(productId) || productId <= 0) throw new HttpError(400, 'Món ăn không hợp lệ');
    if (quantity < 0) throw new HttpError(400, 'Số lượng không hợp lệ');

    await Cart.setQuantity(req.user.id, productId, quantity);
    const cart = await buildCart(req.user.id);
    res.json({ success: true, message: 'Đã cập nhật giỏ hàng', data: cart });
};

// DELETE /api/cart/items/:productId
exports.removeItem = async (req, res) => {
    const productId = Number(req.params.productId);
    if (!Number.isInteger(productId) || productId <= 0) throw new HttpError(400, 'Món ăn không hợp lệ');

    await Cart.removeItem(req.user.id, productId);
    const cart = await buildCart(req.user.id);
    res.json({ success: true, message: 'Đã xóa món khỏi giỏ hàng', data: cart });
};

// DELETE /api/cart
exports.clear = async (req, res) => {
    await Cart.clear(req.user.id);
    const cart = await buildCart(req.user.id);
    res.json({ success: true, message: 'Đã xóa toàn bộ giỏ hàng', data: cart });
};

// POST /api/cart/merge - gộp giỏ tạm của khách chưa đăng nhập
exports.merge = async (req, res) => {
    const items = Array.isArray(req.body.items) ? req.body.items.slice(0, 50) : [];
    if (items.length) await Cart.merge(req.user.id, items);
    const cart = await buildCart(req.user.id);
    res.json({ success: true, data: cart });
};

// POST /api/cart/apply-promotion - kiểm tra mã giảm giá
exports.applyPromotion = async (req, res) => {
    const code = String(req.body.code || '').trim();
    if (!code) throw new HttpError(400, 'Vui lòng nhập mã giảm giá');

    const cart = await buildCart(req.user.id, code);
    if (cart.promotionError) throw new HttpError(400, cart.promotionError);

    res.json({ success: true, message: 'Áp dụng mã giảm giá thành công', data: cart });
};

exports.buildCart = buildCart;
