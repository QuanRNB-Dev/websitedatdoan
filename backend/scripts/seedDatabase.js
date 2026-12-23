/**
 * Nạp dữ liệu vào cơ sở dữ liệu.
 *
 *   npm run db:seed        -> nạp dữ liệu MẪU   (database/seed/sample, is_sample = 1)
 *   npm run db:seed:real   -> nạp dữ liệu THẬT  (database/seed/real,   is_sample = 0)
 *
 * Nạp dữ liệu thật sẽ xóa toàn bộ dữ liệu mẫu trước (các bản ghi có is_sample = 1).
 */
const fs = require('fs');
const path = require('path');
const db = require('../config/db');
const { hashPassword } = require('../utils/password');

const mode = (process.argv[2] || 'sample').toLowerCase();
if (!['sample', 'real'].includes(mode)) {
    console.error('Tham số không hợp lệ. Dùng: node scripts/seedDatabase.js [sample|real]');
    process.exit(1);
}

const SEED_DIR = path.join(__dirname, '../../database/seed', mode);
const isSample = mode === 'sample' ? 1 : 0;

// Đọc file JSON trong thư mục seed; không có file thì dùng giá trị mặc định.
function readJson(fileName, fallback) {
    const file = path.join(SEED_DIR, fileName);
    if (!fs.existsSync(file)) return fallback;
    try {
        const raw = fs.readFileSync(file, 'utf8').trim();
        return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
        throw new Error(`File ${fileName} không phải JSON hợp lệ: ${error.message}`);
    }
}

// Xóa dữ liệu cũ cùng loại trước khi nạp lại.
async function clearPrevious(conn) {
    // Xóa dữ liệu cùng loại (mẫu hoặc thật) để nạp lại từ đầu.
    // Không xóa đơn hàng và người dùng đang có để tránh mất dữ liệu thật.
    await conn.query('DELETE FROM cart_items WHERE product_id IN (SELECT id FROM products WHERE is_sample = ?)', [isSample]);
    await conn.query('DELETE FROM products WHERE is_sample = ?', [isSample]);
    await conn.query('DELETE FROM promotions WHERE is_sample = ?', [isSample]);
    // Danh mục không còn món nào thì xóa
    await conn.query('DELETE FROM categories WHERE id NOT IN (SELECT DISTINCT category_id FROM products)');

    if (mode === 'real') {
        // Khi chuyển sang dữ liệu thật thì dọn nốt dữ liệu mẫu còn lại
        await conn.query('DELETE FROM cart_items WHERE product_id IN (SELECT id FROM products WHERE is_sample = 1)');
        await conn.query('DELETE FROM products WHERE is_sample = 1');
        await conn.query('DELETE FROM promotions WHERE is_sample = 1');
        await conn.query('DELETE FROM categories WHERE id NOT IN (SELECT DISTINCT category_id FROM products)');
    }
}

// Nạp danh mục, trả về bảng slug -> id.
async function seedCategories(conn, categories) {
    const map = new Map();
    for (const [index, c] of categories.entries()) {
        const [result] = await conn.query(
            `INSERT INTO categories (name, slug, icon, sort_order) VALUES (?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE name = VALUES(name), icon = VALUES(icon), sort_order = VALUES(sort_order), id = LAST_INSERT_ID(id)`,
            [c.name, c.slug, c.icon || null, c.sort_order != null ? c.sort_order : index + 1]);
        map.set(c.slug, result.insertId);
    }
    return map;
}

// Nạp món ăn và gắn vào danh mục.
async function seedProducts(conn, products, categoryMap) {
    let count = 0;
    for (const p of products) {
        const categoryId = categoryMap.get(p.category_slug);
        if (!categoryId) {
            console.warn(`  Bỏ qua "${p.name}": không tìm thấy danh mục "${p.category_slug}"`);
            continue;
        }
        if (p.sale_price != null && p.sale_price >= p.price) {
            console.warn(`  Bỏ qua "${p.name}": giá khuyến mãi phải nhỏ hơn giá gốc`);
            continue;
        }
        await conn.query(
            `INSERT INTO products
             (category_id, name, slug, description, ingredients, price, sale_price, image_url, badge, is_available, is_sample)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE category_id = VALUES(category_id), name = VALUES(name),
               description = VALUES(description), ingredients = VALUES(ingredients), price = VALUES(price),
               sale_price = VALUES(sale_price), image_url = VALUES(image_url), badge = VALUES(badge),
               is_available = VALUES(is_available), is_sample = VALUES(is_sample)`,
            [categoryId, p.name, p.slug, p.description || null, p.ingredients || null,
             p.price, p.sale_price != null ? p.sale_price : null, p.image_url || null,
             p.badge || null, p.is_available === false ? 0 : 1, isSample]);
        count += 1;
    }
    return count;
}

// Nạp mã giảm giá.
async function seedPromotions(conn, promotions) {
    for (const promo of promotions) {
        await conn.query(
            `INSERT INTO promotions
             (code, description, discount_type, discount_value, min_order, max_discount, starts_at, ends_at, usage_limit, is_sample)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE description = VALUES(description), discount_type = VALUES(discount_type),
               discount_value = VALUES(discount_value), min_order = VALUES(min_order),
               max_discount = VALUES(max_discount), starts_at = VALUES(starts_at), ends_at = VALUES(ends_at),
               usage_limit = VALUES(usage_limit), is_sample = VALUES(is_sample)`,
            [promo.code.toUpperCase(), promo.description || null, promo.discount_type, promo.discount_value,
             promo.min_order || 0, promo.max_discount != null ? promo.max_discount : null,
             promo.starts_at, promo.ends_at, promo.usage_limit != null ? promo.usage_limit : null, isSample]);
    }
    return promotions.length;
}

// Nạp tài khoản người dùng (bỏ qua nếu đã có).
async function seedUsers(conn, users) {
    let created = 0;
    for (const u of users) {
        const [rows] = await conn.query('SELECT id FROM users WHERE email = ? OR phone = ? LIMIT 1',
            [u.email, u.phone]);
        if (rows.length) continue; // không ghi đè tài khoản đã có
        await conn.query(
            'INSERT INTO users (full_name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)',
            [u.full_name, u.email, u.phone, hashPassword(u.password), u.role || 'customer']);
        created += 1;
    }
    return created;
}

// Nạp thông tin cửa hàng.
async function seedStore(conn, store) {
    if (!store || !store.name) return false;
    await conn.query(
        `INSERT INTO store_info (id, name, logo_url, address, phone, email, open_time, close_time, delivery_fee, is_open)
         VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), logo_url = VALUES(logo_url), address = VALUES(address),
           phone = VALUES(phone), email = VALUES(email), open_time = VALUES(open_time),
           close_time = VALUES(close_time), delivery_fee = VALUES(delivery_fee), is_open = VALUES(is_open)`,
        [store.name, store.logo_url || null, store.address, store.phone, store.email,
         store.open_time, store.close_time, store.delivery_fee || 0, store.is_open === false ? 0 : 1]);
    return true;
}

// Đọc các file JSON rồi nạp lần lượt vào CSDL.
async function main() {
    if (!fs.existsSync(SEED_DIR)) {
        console.error(`Không tìm thấy thư mục dữ liệu: ${SEED_DIR}`);
        process.exit(1);
    }

    const categories = readJson('categories.json', []);
    const products = readJson('products.json', []);
    const promotions = readJson('promotions.json', []);
    const users = readJson('users.json', []);
    const store = readJson('store.json', null);

    if (mode === 'real' && categories.length === 0 && products.length === 0) {
        console.error('Thư mục database/seed/real chưa có dữ liệu.');
        console.error('Hãy điền categories.json và products.json trước (xem database/seed/real/README.md).');
        process.exit(1);
    }

    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        console.log(`Nạp dữ liệu ${mode === 'sample' ? 'MẪU' : 'THẬT'} từ ${SEED_DIR}`);
        await clearPrevious(conn);

        const categoryMap = await seedCategories(conn, categories);
        console.log(`  Danh mục : ${categoryMap.size}`);

        const productCount = await seedProducts(conn, products, categoryMap);
        console.log(`  Món ăn   : ${productCount}`);

        const promoCount = await seedPromotions(conn, promotions);
        console.log(`  Mã giảm  : ${promoCount}`);

        const userCount = await seedUsers(conn, users);
        console.log(`  Tài khoản: ${userCount} tài khoản mới`);

        const hasStore = await seedStore(conn, store);
        console.log(`  Cửa hàng : ${hasStore ? 'đã cập nhật' : 'bỏ qua (chưa có dữ liệu)'}`);

        await conn.commit();

        if (mode === 'sample' && userCount > 0) {
            console.log('\nTài khoản mẫu để đăng nhập thử:');
            for (const u of users) console.log(`  ${u.role.padEnd(8)} ${u.email}  /  ${u.password}`);
            console.log('\nĐây là tài khoản DEMO. Hãy xóa hoặc đổi mật khẩu trước khi dùng thật.');
        }
        console.log('\nHoàn tất.');
    } catch (error) {
        await conn.rollback();
        console.error('Lỗi khi nạp dữ liệu:', error.message);
        process.exitCode = 1;
    } finally {
        conn.release();
        await db.end();
    }
}

main();
