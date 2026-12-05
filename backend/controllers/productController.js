const Product = require('../models/productModel');
const Category = require('../models/categoryModel');
const Review = require('../models/reviewModel');
const HttpError = require('../utils/httpError');
const { getOptionsForCategory } = require('../config/productOptions');

const toInt = (v) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : undefined;
};

// GET /api/products
exports.list = async (req, res) => {
    const result = await Product.search({
        categorySlug: req.query.category || undefined,
        keyword: (req.query.q || '').trim() || undefined,
        minPrice: toInt(req.query.minPrice),
        maxPrice: toInt(req.query.maxPrice),
        onSale: req.query.onSale === '1' || req.query.onSale === 'true',
        sort: req.query.sort,
        page: toInt(req.query.page) || 1,
        limit: toInt(req.query.limit) || 12
    });
    res.json({
        success: true,
        data: result.items,
        pagination: {
            page: result.page,
            limit: result.limit,
            total: result.total,
            totalPages: Math.ceil(result.total / result.limit) || 1
        }
    });
};

// GET /api/products/featured
exports.featured = async (req, res) => {
    const items = await Product.findFeatured(toInt(req.query.limit) || 6);
    res.json({ success: true, data: items });
};

// GET /api/products/:slug
exports.detail = async (req, res) => {
    const product = await Product.findBySlug(req.params.slug);
    if (!product) throw new HttpError(404, 'Không tìm thấy món ăn');

    const [related, reviews, rating] = await Promise.all([
        Product.findRelated(product.id, product.category_id, 4),
        Review.findByProduct(product.id, 10),
        Review.getAverage(product.id)
    ]);

    // Tùy chọn món (size nước, thêm phô mai...) theo danh mục; rỗng nếu món không có tùy chọn
    const options = getOptionsForCategory(product.category_slug);

    res.json({ success: true, data: { ...product, options, related, reviews, rating } });
};

// GET /api/categories
exports.categories = async (req, res) => {
    const items = await Category.findAll();
    res.json({ success: true, data: items });
};
 