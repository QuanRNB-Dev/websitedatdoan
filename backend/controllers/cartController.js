/**
 * Xử lý API giỏ hàng: xem, thêm, sửa, xóa món, gộp giỏ tạm và áp dụng mã giảm giá; tính tổng tiền.
 */
const Cart = require('../models/cartModel');
const Product = require('../models/productModel');
const Store = require('../models/storeModel');
const Promotion = require('../models/promotionModel');
const HttpError = require('../utils/httpError');
const { normalizeOptions, parseStored } = require('../config/productOptions');

const { MAX_QUANTITY } = Cart;
const MAX_QUANTITY_MESSAGE = `Số lượng tối đa cho mỗi món là ${MAX_QUANTITY}`;

// Số lượng phải là số nguyên; trả về null nếu không hợp lệ
function parseQuantity(value) {
    const n = Number(value);
    return Number.isInteger(n) ? n : null;
}

// Dòng giỏ hàng được xác định bằng mã món + chuỗi tùy chọn (?options=...)
function lineKeyFromQuery(req) {
    const key = typeof req.query.options === 'string' ? req.query.options : '';
    return key.slice(0, 100);
}

// Chuyển một dòng trong CSDL thành dòng giỏ hàng, tính đơn giá gồm cả tùy chọn có phí
function toLine(item) {
    const options = normalizeOptions(item.category_slug, parseStored(item.options_json), { strict: false });
    const unitPrice = item.unit_price + options.extraPrice;
    return {
        productId: item.product_id,
        optionsKey: item.options_key,
        options: options.selections,
        optionsText: options.text,
        optionsPrice: options.extraPrice,
        name: item.name,
        slug: item.slug,
        imageUrl: item.image_url,
        price: item.price,
        salePrice: item.sale_price,
        unitPrice,
        quantity: item.quantity,
        lineTotal: unitPrice * item.quantity,
        isAvailable: !!item.is_available
    };
}

// Lấy các dòng giỏ hàng của người dùng đã tính sẵn đơn giá.
async function getLines(userId) {
    const items = await Cart.getItems(userId);
    return items.map(toLine);
}

// Tính lại toàn bộ giỏ hàng: tạm tính, phí giao, giảm giá, tổng tiền
async function buildCart(userId, promotionCode) {
    const lines = await getLines(userId);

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
        const result = Promotion.calculateDiscount(found, subtotal, deliveryFee);
        discount = result.discount;
        promotionError = result.error;
        if (found && !result.error) {
            promotion = {
                id: found.id,
                code: found.code,
                description: found.description,
                discountType: found.discount_type,
                discount: result.discount
            };
        }
    }

    return {
        items: lines,
        itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
        hasUnavailable: lines.some((line) => !line.isAvailable),
        maxQuantity: MAX_QUANTITY,
        subtotal,
        deliveryFee,
        discount,
        total: Math.max(subtotal + deliveryFee - discount, 0),
        promotion,
        promotionError
    };
}

// GET /api/cart - xem giỏ hàng
exports.get = async (req, res) => {
    const cart = await buildCart(req.user.id, req.query.code);
    res.json({ success: true, data: cart });
};

// POST /api/cart/items  { productId, quantity, options } - thêm món vào giỏ
exports.addItem = async (req, res) => {
    const productId = Number(req.body.productId);
    const quantity = req.body.quantity == null ? 1 : parseQuantity(req.body.quantity);

    if (!Number.isInteger(productId) || productId <= 0) {
        throw new HttpError(400, 'Món ăn không hợp lệ');
    }
    if (quantity === null || quantity < 1) throw new HttpError(400, 'Số lượng không hợp lệ');
    if (quantity > MAX_QUANTITY) throw new HttpError(400, MAX_QUANTITY_MESSAGE);

    const product = await Product.findById(productId);
    if (!product) throw new HttpError(404, 'Không tìm thấy món ăn');
    if (!product.is_available) throw new HttpError(400, 'Món ăn hiện đã ngừng phục vụ');

    const options = normalizeOptions(product.category_slug, req.body.options);
    const optionsJson = Object.keys(options.selections).length ? JSON.stringify(options.selections) : null;

    const added = await Cart.addItem(req.user.id, productId, quantity, options.key, optionsJson);
    if (added === null) {
        throw new HttpError(400, `${MAX_QUANTITY_MESSAGE}. Giỏ hàng của bạn đã có món này.`);
    }

    const cart = await buildCart(req.user.id);
    res.json({ success: true, message: 'Thêm món ăn vào giỏ hàng thành công', data: cart });
};

// PUT /api/cart/items/:productId?options=<optionsKey>  { quantity } - đổi số lượng
exports.updateItem = async (req, res) => {
    const productId = Number(req.params.productId);
    const quantity = parseQuantity(req.body.quantity);

    if (!Number.isInteger(productId) || productId <= 0) throw new HttpError(400, 'Món ăn không hợp lệ');
    if (quantity === null || quantity < 0) throw new HttpError(400, 'Số lượng không hợp lệ');
    if (quantity > MAX_QUANTITY) throw new HttpError(400, MAX_QUANTITY_MESSAGE);

    const ok = await Cart.setQuantity(req.user.id, productId, quantity, lineKeyFromQuery(req));
    if (!ok && quantity > 0) throw new HttpError(404, 'Món ăn không còn trong giỏ hàng');

    const cart = await buildCart(req.user.id);
    res.json({ success: true, message: 'Đã cập nhật giỏ hàng', data: cart });
};

// DELETE /api/cart/items/:productId?options=<optionsKey> - xóa một dòng
exports.removeItem = async (req, res) => {
    const productId = Number(req.params.productId);
    if (!Number.isInteger(productId) || productId <= 0) throw new HttpError(400, 'Món ăn không hợp lệ');

    await Cart.removeItem(req.user.id, productId, lineKeyFromQuery(req));
    const cart = await buildCart(req.user.id);
    res.json({ success: true, message: 'Đã xóa món ăn khỏi giỏ hàng', data: cart });
};

// DELETE /api/cart - xóa cả giỏ
exports.clear = async (req, res) => {
    await Cart.clear(req.user.id);
    const cart = await buildCart(req.user.id);
    res.json({ success: true, message: 'Đã xóa toàn bộ giỏ hàng', data: cart });
};

// POST /api/cart/merge - gộp giỏ tạm của khách chưa đăng nhập
exports.merge = async (req, res) => {
    const raw = Array.isArray(req.body.items) ? req.body.items.slice(0, 50) : [];
    const items = [];

    for (const item of raw) {
        const productId = Number(item && item.productId);
        if (!Number.isInteger(productId) || productId <= 0) continue;

        const product = await Product.findById(productId);
        if (!product || !product.is_available) continue;

        let options;
        try {
            options = normalizeOptions(product.category_slug, item.options);
        } catch {
            options = normalizeOptions(product.category_slug, {}, { strict: false });
        }
        items.push({
            productId,
            quantity: Math.min(Math.max(parseQuantity(item.quantity) || 1, 1), MAX_QUANTITY),
            optionsKey: options.key,
            optionsJson: Object.keys(options.selections).length ? JSON.stringify(options.selections) : null
        });
    }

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
exports.getLines = getLines;
