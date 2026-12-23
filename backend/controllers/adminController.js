/**
 * Xử lý API quản trị: thống kê, quản lý món ăn, nguyên liệu/định lượng, danh mục, tài khoản, cửa hàng và mã giảm giá.
 */
const db = require('../config/db');
const Product = require('../models/productModel');
const Category = require('../models/categoryModel');
const Promotion = require('../models/promotionModel');
const Store = require('../models/storeModel');
const Order = require('../models/orderModel');
const Ingredient = require('../models/ingredientModel');
const HttpError = require('../utils/httpError');
const { toSlug, isEmail, isPhone, normalizePhone } = require('../utils/validators');

/* ====================== THỐNG KÊ ====================== */

// GET /api/admin/statistics - thống kê doanh thu và đơn hàng
exports.statistics = async (req, res) => {
    const [stats, statusCounts] = await Promise.all([
        Order.getStatistics({ fromDate: req.query.from, toDate: req.query.to }),
        Order.countByStatus()
    ]);

    const [[{ customer_count }]] = await db.query(
        "SELECT COUNT(*) AS customer_count FROM users WHERE role = 'customer'");
    const [[{ product_count }]] = await db.query(
        'SELECT COUNT(*) AS product_count FROM products');

    res.json({
        success: true,
        data: {
            orderCount: stats.totals.order_count,
            revenue: Number(stats.totals.revenue),
            completedCount: stats.totals.completed_count,
            cancelledCount: stats.totals.cancelled_count,
            pendingCount: stats.totals.pending_count,
            customerCount: customer_count,
            productCount: product_count,
            statusCounts,
            byDay: stats.byDay.map((d) => ({ day: d.day, orders: d.orders, revenue: Number(d.revenue) })),
            topProducts: stats.topProducts.map((p) => ({
                name: p.product_name, quantity: Number(p.quantity), revenue: Number(p.revenue)
            }))
        }
    });
};

/* ====================== QUẢN LÝ THỰC ĐƠN ====================== */

// Kiểm tra dữ liệu món ăn gửi lên (dùng chung cho thêm và sửa).
function validateProduct(body) {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (name.length < 2 || name.length > 150) throw new HttpError(400, 'Tên món ăn phải từ 2 đến 150 ký tự');

    const categoryId = Number(body.categoryId);
    if (!Number.isInteger(categoryId) || categoryId <= 0) throw new HttpError(400, 'Vui lòng chọn danh mục');

    const price = Number(body.price);
    if (!Number.isInteger(price) || price <= 0) throw new HttpError(400, 'Giá bán phải là số nguyên dương lớn hơn 0');

    let salePrice = body.salePrice === '' || body.salePrice == null ? null : Number(body.salePrice);
    if (salePrice !== null) {
        if (!Number.isInteger(salePrice) || salePrice < 0) {
            throw new HttpError(400, 'Giá khuyến mãi phải là số nguyên không âm');
        }
        if (salePrice >= price) throw new HttpError(400, 'Giá khuyến mãi phải nhỏ hơn giá gốc');
    }

    return {
        categoryId,
        name,
        slug: typeof body.slug === 'string' && body.slug.trim() ? toSlug(body.slug) : toSlug(name),
        description: typeof body.description === 'string' ? body.description.trim().slice(0, 2000) : null,
        ingredients: typeof body.ingredients === 'string' ? body.ingredients.trim().slice(0, 2000) : null,
        price,
        salePrice,
        imageUrl: typeof body.imageUrl === 'string' && body.imageUrl.trim() ? body.imageUrl.trim().slice(0, 255) : null,
        badge: typeof body.badge === 'string' && body.badge.trim() ? body.badge.trim().slice(0, 30) : null,
        isAvailable: body.isAvailable !== false
    };
}

// GET /api/admin/products - gồm cả món đã ẩn
exports.listProducts = async (req, res) => {
    const result = await Product.search({
        categorySlug: req.query.category || undefined,
        keyword: (req.query.q || '').trim() || undefined,
        page: Number(req.query.page) || 1,
        limit: Number(req.query.limit) || 20,
        sort: req.query.sort || 'newest',
        includeUnavailable: true
    });

    res.json({
        success: true,
        data: result.items,
        pagination: {
            page: result.page, limit: result.limit, total: result.total,
            totalPages: Math.ceil(result.total / result.limit) || 1
        }
    });
};

// POST /api/admin/products - thêm món mới
exports.createProduct = async (req, res) => {
    const data = validateProduct(req.body);

    if (!await Category.findById(data.categoryId)) throw new HttpError(400, 'Danh mục không tồn tại');
    if (await Product.nameExists(data.name)) {
        throw new HttpError(409, 'Tên món ăn đã tồn tại trên hệ thống');
    }
    if (await Product.slugExists(data.slug)) {
        throw new HttpError(409, 'Đã có món ăn khác dùng đường dẫn này, vui lòng đổi tên');
    }

    const id = await Product.create(data);
    const product = await Product.findById(id);
    res.status(201).json({ success: true, message: 'Thêm món ăn mới thành công', data: product });
};

// PUT /api/admin/products/:id - sửa món
exports.updateProduct = async (req, res) => {
    const id = Number(req.params.id);
    const existing = await Product.findById(id);
    if (!existing) throw new HttpError(404, 'Không tìm thấy món ăn');

    const data = validateProduct(req.body);
    if (!await Category.findById(data.categoryId)) throw new HttpError(400, 'Danh mục không tồn tại');
    if (await Product.nameExists(data.name, id)) {
        throw new HttpError(409, 'Tên món ăn đã tồn tại trên hệ thống');
    }
    if (await Product.slugExists(data.slug, id)) {
        throw new HttpError(409, 'Đã có món ăn khác dùng đường dẫn này, vui lòng đổi tên');
    }

    await Product.update(id, data);
    res.json({ success: true, message: 'Cập nhật thông tin món ăn thành công', data: await Product.findById(id) });
};

// PATCH /api/admin/products/:id/availability - ẩn/hiện món
exports.toggleProduct = async (req, res) => {
    const ok = await Product.setAvailability(Number(req.params.id), !!req.body.isAvailable);
    if (!ok) throw new HttpError(404, 'Không tìm thấy món ăn');
    res.json({
        success: true,
        message: req.body.isAvailable ? 'Đã hiển thị món ăn' : 'Đã ẩn món ăn khỏi thực đơn'
    });
};

// DELETE /api/admin/products/:id - xóa món
exports.deleteProduct = async (req, res) => {
    const id = Number(req.params.id);
    const [[{ total }]] = await db.query(
        'SELECT COUNT(*) AS total FROM order_items WHERE product_id = ?', [id]);

    if (total > 0) {
        throw new HttpError(400,
            'Món ăn đã có trong đơn hàng nên không thể xóa. Hãy ẩn món khỏi thực đơn thay vì xóa.');
    }

    const ok = await Product.remove(id);
    if (!ok) throw new HttpError(404, 'Không tìm thấy món ăn');
    res.json({ success: true, message: 'Đã xóa món ăn' });
};

/* ====================== NGUYÊN LIỆU & ĐỊNH LƯỢNG ====================== */

// GET /api/admin/ingredients - danh sách nguyên liệu
exports.listIngredients = async (req, res) => {
    res.json({ success: true, data: await Ingredient.list() });
};

// POST /api/admin/ingredients  { name, unit } - thêm nguyên liệu
exports.createIngredient = async (req, res) => {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const unit = typeof req.body.unit === 'string' ? req.body.unit.trim() : '';
    if (name.length < 1 || name.length > 100) throw new HttpError(400, 'Tên nguyên liệu phải từ 1 đến 100 ký tự');
    if (unit.length < 1 || unit.length > 20) throw new HttpError(400, 'Đơn vị tính phải từ 1 đến 20 ký tự (g, ml, cái...)');
    if (await Ingredient.nameExists(name)) throw new HttpError(409, 'Nguyên liệu này đã có');

    const id = await Ingredient.create({ name, unit });
    res.status(201).json({ success: true, message: 'Đã thêm nguyên liệu', data: { id, name, unit } });
};

// GET /api/admin/products/:id/recipe - định lượng cho 1 phần món
exports.getRecipe = async (req, res) => {
    const id = Number(req.params.id);
    if (!await Product.findById(id)) throw new HttpError(404, 'Không tìm thấy món ăn');
    res.json({ success: true, data: await Ingredient.getRecipe(id) });
};

// PUT /api/admin/products/:id/recipe  { items: [{ ingredientId, quantity }] } - lưu định lượng của món
exports.saveRecipe = async (req, res) => {
    const id = Number(req.params.id);
    if (!await Product.findById(id)) throw new HttpError(404, 'Không tìm thấy món ăn');

    const items = Ingredient.normalizeRecipe(req.body.items);
    if (await Ingredient.countByIds(items.map((i) => i.ingredientId)) !== items.length) {
        throw new HttpError(400, 'Có nguyên liệu không tồn tại');
    }

    await Ingredient.saveRecipe(id, items);
    res.json({ success: true, message: 'Đã lưu định lượng món ăn', data: await Ingredient.getRecipe(id) });
};

/* ====================== QUẢN LÝ DANH MỤC ====================== */

// GET /api/admin/categories - danh sách danh mục
exports.listCategories = async (req, res) => {
    const items = await Category.findAll({ includeInactive: true });
    res.json({ success: true, data: items });
};

// POST /api/admin/categories - thêm danh mục
exports.createCategory = async (req, res) => {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (name.length < 2) throw new HttpError(400, 'Tên danh mục phải có ít nhất 2 ký tự');

    const slug = toSlug(req.body.slug || name);
    if (await Category.findBySlug(slug)) throw new HttpError(409, 'Danh mục này đã tồn tại');

    const id = await Category.create({
        name, slug,
        icon: (req.body.icon || '').trim().slice(0, 255) || null,
        sortOrder: Number(req.body.sortOrder) || 0
    });
    res.status(201).json({ success: true, message: 'Đã thêm danh mục', data: await Category.findById(id) });
};

// PUT /api/admin/categories/:id - sửa danh mục
exports.updateCategory = async (req, res) => {
    const id = Number(req.params.id);
    if (!await Category.findById(id)) throw new HttpError(404, 'Không tìm thấy danh mục');

    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (name.length < 2) throw new HttpError(400, 'Tên danh mục phải có ít nhất 2 ký tự');

    const slug = toSlug(req.body.slug || name);
    const other = await Category.findBySlug(slug);
    if (other && other.id !== id) throw new HttpError(409, 'Danh mục này đã tồn tại');

    await Category.update(id, {
        name, slug,
        icon: (req.body.icon || '').trim().slice(0, 255) || null,
        sortOrder: Number(req.body.sortOrder) || 0,
        isActive: req.body.isActive !== false
    });
    res.json({ success: true, message: 'Đã cập nhật danh mục', data: await Category.findById(id) });
};

// DELETE /api/admin/categories/:id - xóa danh mục
exports.deleteCategory = async (req, res) => {
    const id = Number(req.params.id);
    const count = await Category.countProducts(id);
    if (count > 0) {
        throw new HttpError(400, `Danh mục đang có ${count} món ăn. Hãy chuyển hoặc xóa các món trước.`);
    }
    const ok = await Category.remove(id);
    if (!ok) throw new HttpError(404, 'Không tìm thấy danh mục');
    res.json({ success: true, message: 'Đã xóa danh mục' });
};

/* ====================== QUẢN LÝ KHÁCH HÀNG ====================== */

// GET /api/admin/customers - danh sách tài khoản
exports.listCustomers = async (req, res) => {
    const keyword = (req.query.q || '').trim();
    const role = ['customer', 'staff', 'admin'].includes(req.query.role) ? req.query.role : null;

    const where = [];
    const params = [];
    if (role) { where.push('u.role = ?'); params.push(role); }
    if (keyword) {
        where.push('(u.full_name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)');
        const like = `%${keyword}%`;
        params.push(like, like, like);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 50);
    const page = Math.max(Number(req.query.page) || 1, 1);

    const [rows] = await db.query(
        `SELECT u.id, u.full_name, u.email, u.phone, u.role, u.status, u.created_at,
                (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS order_count,
                (SELECT COALESCE(SUM(o.total), 0) FROM orders o WHERE o.user_id = u.id AND o.status = 'completed') AS total_spent
         FROM users u ${whereSql} ORDER BY u.created_at DESC LIMIT ? OFFSET ?`,
        [...params, limit, (page - 1) * limit]);

    const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total FROM users u ${whereSql}`, params);

    res.json({
        success: true,
        data: rows.map((u) => ({
            id: u.id, fullName: u.full_name, email: u.email, phone: u.phone,
            role: u.role, status: u.status, createdAt: u.created_at,
            orderCount: u.order_count, totalSpent: Number(u.total_spent)
        })),
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 }
    });
};

// PATCH /api/admin/customers/:id/status - khóa / mở khóa tài khoản
exports.setCustomerStatus = async (req, res) => {
    const id = Number(req.params.id);
    const status = req.body.status === 'locked' ? 'locked' : 'active';

    if (id === Number(req.user.id)) throw new HttpError(400, 'Bạn không thể tự khóa tài khoản của mình');

    const [[target]] = await db.query('SELECT role FROM users WHERE id = ?', [id]);
    if (!target) throw new HttpError(404, 'Không tìm thấy tài khoản');
    if (target.role === 'admin') throw new HttpError(400, 'Không thể khóa tài khoản quản trị viên khác');

    await db.query('UPDATE users SET status = ? WHERE id = ?', [status, id]);
    res.json({ success: true, message: status === 'locked' ? 'Đã khóa tài khoản' : 'Đã mở khóa tài khoản' });
};

// PATCH /api/admin/customers/:id/role - đổi vai trò
exports.setCustomerRole = async (req, res) => {
    const id = Number(req.params.id);
    const role = req.body.role;
    if (!['customer', 'staff', 'admin'].includes(role)) throw new HttpError(400, 'Vai trò không hợp lệ');
    if (id === Number(req.user.id)) throw new HttpError(400, 'Bạn không thể tự đổi vai trò của mình');

    const [result] = await db.query('UPDATE users SET role = ? WHERE id = ?', [role, id]);
    if (result.affectedRows === 0) throw new HttpError(404, 'Không tìm thấy tài khoản');

    res.json({ success: true, message: 'Đã cập nhật vai trò' });
};

/* ====================== QUẢN LÝ CỬA HÀNG ====================== */

// GET /api/admin/store - xem thông tin cửa hàng
exports.getStore = async (req, res) => {
    const store = await Store.get();
    res.json({ success: true, data: store });
};

// PUT /api/admin/store - sửa thông tin cửa hàng
exports.updateStore = async (req, res) => {
    const { name, address, phone, email, openTime, closeTime } = req.body || {};

    if (typeof name !== 'string' || name.trim().length < 2) throw new HttpError(400, 'Vui lòng nhập tên cửa hàng');
    if (typeof address !== 'string' || address.trim().length < 5) throw new HttpError(400, 'Vui lòng nhập địa chỉ cửa hàng');
    if (!isPhone(phone)) throw new HttpError(400, 'Số điện thoại không hợp lệ');
    if (!isEmail(email)) throw new HttpError(400, 'Email không đúng định dạng');

    const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/;
    if (!TIME_RE.test(openTime || '') || !TIME_RE.test(closeTime || '')) {
        throw new HttpError(400, 'Giờ mở cửa và đóng cửa phải theo định dạng HH:MM');
    }
    if (closeTime <= openTime) throw new HttpError(400, 'Giờ đóng cửa phải sau giờ mở cửa');

    const deliveryFee = Number(req.body.deliveryFee);
    if (!Number.isInteger(deliveryFee) || deliveryFee < 0) {
        throw new HttpError(400, 'Phí giao hàng phải là số nguyên không âm');
    }

    await Store.save({
        name: name.trim(),
        logoUrl: (req.body.logoUrl || '').trim().slice(0, 255) || null,
        address: address.trim(),
        phone: normalizePhone(phone),
        email: email.trim().toLowerCase(),
        openTime: openTime.length === 5 ? `${openTime}:00` : openTime,
        closeTime: closeTime.length === 5 ? `${closeTime}:00` : closeTime,
        deliveryFee,
        isOpen: req.body.isOpen !== false
    });

    res.json({ success: true, message: 'Cập nhật thông tin cửa hàng thành công', data: await Store.get() });
};

// PATCH /api/admin/store/status - mở / tạm ngưng nhận đơn
exports.setStoreStatus = async (req, res) => {
    const isOpen = !!req.body.isOpen;

    // Cảnh báo nếu còn đơn chưa hoàn tất, trừ khi admin đã xác nhận
    if (!isOpen && !req.body.force) {
        const [[{ total }]] = await db.query(
            "SELECT COUNT(*) AS total FROM orders WHERE status IN ('pending','preparing','delivering')");
        if (total > 0) {
            return res.status(409).json({
                success: false,
                requiresConfirm: true,
                message: `Cửa hàng đang có ${total} đơn hàng chưa hoàn tất. Bạn có chắc muốn tạm ngưng hoạt động?`
            });
        }
    }

    await Store.setOpen(isOpen);
    res.json({
        success: true,
        message: isOpen ? 'Cửa hàng đã mở cửa' : 'Cửa hàng đã tạm ngưng nhận đơn'
    });
};

/* ====================== QUẢN LÝ MÃ GIẢM GIÁ ====================== */

// GET /api/admin/promotions - danh sách mã giảm giá
exports.listPromotions = async (req, res) => {
    const items = await Promotion.findAll();
    res.json({ success: true, data: items });
};

// Kiểm tra dữ liệu mã giảm giá gửi lên (dùng chung cho thêm và sửa)
function validatePromotion(body) {
    const code = String(body.code || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{3,30}$/.test(code)) {
        throw new HttpError(400, 'Mã giảm giá chỉ gồm chữ in hoa và số, dài 3-30 ký tự');
    }

    const discountType = ['fixed', 'freeship'].includes(body.discountType) ? body.discountType : 'percent';
    // Mã miễn phí giao hàng không cần giá trị giảm: số tiền giảm = phí giao hàng
    const discountValue = discountType === 'freeship' ? 0 : Number(body.discountValue);
    if (discountType !== 'freeship' && (!Number.isInteger(discountValue) || discountValue <= 0)) {
        throw new HttpError(400, 'Giá trị giảm phải là số nguyên dương');
    }
    if (discountType === 'percent' && discountValue > 100) {
        throw new HttpError(400, 'Giảm theo phần trăm không được vượt quá 100');
    }
    if (!body.startsAt || !body.endsAt) throw new HttpError(400, 'Vui lòng chọn thời gian hiệu lực');
    if (new Date(body.endsAt) <= new Date(body.startsAt)) {
        throw new HttpError(400, 'Ngày kết thúc phải sau ngày bắt đầu');
    }

    return {
        code,
        description: String(body.description || '').trim().slice(0, 255) || null,
        discountType,
        discountValue,
        minOrder: Number(body.minOrder) || 0,
        maxDiscount: body.maxDiscount ? Number(body.maxDiscount) : null,
        startsAt: body.startsAt,
        endsAt: body.endsAt,
        usageLimit: body.usageLimit ? Number(body.usageLimit) : null
    };
}

// POST /api/admin/promotions - thêm mã giảm giá
exports.createPromotion = async (req, res) => {
    const data = validatePromotion(req.body);
    if (await Promotion.codeExists(data.code)) throw new HttpError(409, 'Mã giảm giá đã tồn tại');

    const id = await Promotion.create({ ...data, isActive: req.body.isActive !== false });
    res.status(201).json({ success: true, message: 'Đã thêm mã giảm giá', data: { id, code: data.code } });
};

// PUT /api/admin/promotions/:id - sửa thông tin mã (bật/tắt dùng API riêng)
exports.updatePromotion = async (req, res) => {
    const id = Number(req.params.id);
    const existing = await Promotion.findById(id);
    if (!existing) throw new HttpError(404, 'Không tìm thấy mã giảm giá');

    const data = validatePromotion(req.body);
    if (await Promotion.codeExists(data.code, id)) throw new HttpError(409, 'Mã giảm giá đã tồn tại');
    if (data.usageLimit != null && data.usageLimit < existing.used_count) {
        throw new HttpError(400, `Mã đã được dùng ${existing.used_count} lần, giới hạn lượt dùng không được nhỏ hơn số này`);
    }

    await Promotion.update(id, data);
    res.json({ success: true, message: 'Đã cập nhật mã giảm giá' });
};

// PATCH /api/admin/promotions/:id/status - bật/tắt mã
exports.togglePromotion = async (req, res) => {
    const ok = await Promotion.setActive(Number(req.params.id), !!req.body.isActive);
    if (!ok) throw new HttpError(404, 'Không tìm thấy mã giảm giá');
    res.json({ success: true, message: req.body.isActive ? 'Đã bật mã giảm giá' : 'Đã tắt mã giảm giá' });
};

// DELETE /api/admin/promotions/:id - xóa mã
exports.deletePromotion = async (req, res) => {
    const id = Number(req.params.id);
    const [[{ total }]] = await db.query('SELECT COUNT(*) AS total FROM orders WHERE promotion_id = ?', [id]);
    if (total > 0) throw new HttpError(400, 'Mã này đã được dùng trong đơn hàng, hãy tắt thay vì xóa.');

    const ok = await Promotion.remove(id);
    if (!ok) throw new HttpError(404, 'Không tìm thấy mã giảm giá');
    res.json({ success: true, message: 'Đã xóa mã giảm giá' });
};
