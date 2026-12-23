/**
 * CSDL giả lập dùng cho kiểm thử: không cần cài MySQL.
 * Chỉ hiểu một số truy vấn mà ứng dụng dùng, đủ để kiểm tra luồng xử lý.
 * File này CHỈ phục vụ kiểm thử, không dùng khi chạy thật.
 */
const tables = {
    users: [],
    categories: [],
    products: [],
    orders: [],
    order_items: [],
    carts: [],
    cart_items: [],
    reviews: [],
    promotions: [],
    store_info: []
};
let autoId = { users: 1, categories: 1, products: 1, orders: 1, order_items: 1, carts: 1, cart_items: 1, reviews: 1, promotions: 1 };

// Xóa sạch dữ liệu giả giữa các bài test.
function reset() {
    Object.keys(tables).forEach((t) => { tables[t] = []; });
    Object.keys(autoId).forEach((t) => { autoId[t] = 1; });
}

// Thêm một dòng vào bảng giả.
function insert(table, row) {
    const id = autoId[table]++;
    const record = { id, created_at: new Date().toISOString(), ...row };
    tables[table].push(record);
    return record;
}

// Chuẩn hóa câu SQL (gộp khoảng trắng, chữ thường) để so khớp.
const norm = (sql) => sql.replace(/\s+/g, ' ').trim().toLowerCase();

// Giả lập db.query: nhận diện câu SQL và trả dữ liệu từ bảng trong bộ nhớ.
async function query(sql, params = []) {
    const q = norm(sql);

    // ---- users ----
    if (q.startsWith('select * from users where email = ? or phone = ?')) {
        const row = tables.users.find((u) => u.email === params[0] || u.phone === params[1]);
        return [row ? [row] : []];
    }
    if (q.startsWith('select * from users where email = ?')) {
        const row = tables.users.find((u) => u.email === params[0]);
        return [row ? [row] : []];
    }
    if (q.startsWith('select id, full_name, email, phone, role, status, created_at from users where id = ?')) {
        const row = tables.users.find((u) => u.id === Number(params[0]));
        return [row ? [row] : []];
    }
    if (q.startsWith('select email, phone from users where email = ? or phone = ?')) {
        const row = tables.users.find((u) => u.email === params[0] || u.phone === params[1]);
        return [row ? [{ email: row.email, phone: row.phone }] : []];
    }
    if (q.startsWith('insert into users')) {
        const [full_name, email, phone, password_hash, role] = params;
        const row = insert('users', { full_name, email, phone, password_hash, role, status: 'active' });
        return [{ insertId: row.id, affectedRows: 1 }];
    }
    if (q.startsWith('select password_hash from users where id = ?')) {
        const row = tables.users.find((u) => u.id === Number(params[0]));
        return [row ? [{ password_hash: row.password_hash }] : []];
    }
    if (q.startsWith('update users set reset_token_hash')) {
        const row = tables.users.find((u) => u.id === Number(params[2]));
        if (row) { row.reset_token_hash = params[0]; row.reset_token_expires = params[1]; }
        return [{ affectedRows: row ? 1 : 0 }];
    }
    if (q.startsWith('select id from users where reset_token_hash = ?')) {
        const row = tables.users.find((u) => u.reset_token_hash === params[0]
            && u.reset_token_expires && new Date(u.reset_token_expires) > new Date());
        return [row ? [{ id: row.id }] : []];
    }
    if (q.startsWith('update users set password_hash = ?, reset_token_hash = null')) {
        const row = tables.users.find((u) => u.id === Number(params[1]));
        if (row) { row.password_hash = params[0]; row.reset_token_hash = null; row.reset_token_expires = null; }
        return [{ affectedRows: row ? 1 : 0 }];
    }

    // ---- categories ----
    if (q.startsWith('select c.id, c.name, c.slug, c.icon, c.sort_order, c.is_active')) {
        const rows = tables.categories
            .filter((c) => c.is_active !== 0)
            .map((c) => ({ ...c, product_count: tables.products.filter((p) => p.category_id === c.id && p.is_available).length }))
            .sort((a, b) => a.sort_order - b.sort_order);
        return [rows];
    }

    // ---- products ----
    if (q.includes('from products p join categories c') && q.startsWith('select')) {
        let rows = tables.products.map((p) => {
            const c = tables.categories.find((x) => x.id === p.category_id) || {};
            return {
                ...p,
                final_price: p.sale_price != null ? p.sale_price : p.price,
                category_id: p.category_id, category_name: c.name, category_slug: c.slug
            };
        });
        if (q.includes('p.is_available = 1')) rows = rows.filter((p) => p.is_available);
        if (q.includes('c.slug = ?')) {
            const slug = params[params.length - 3];
            rows = rows.filter((p) => p.category_slug === slug);
        }
        if (q.includes('where p.slug = ?')) rows = rows.filter((p) => p.slug === params[0]);
        if (q.includes('where p.id = ?')) rows = rows.filter((p) => p.id === Number(params[0]));
        if (q.startsWith('select count(*) as total')) return [[{ total: rows.length }]];
        return [rows];
    }
    if (q.startsWith('select count(*) as total from products')) {
        return [[{ total: tables.products.length }]];
    }

    // ---- reviews ----
    if (q.includes('from reviews r join users u')) return [[]];
    if (q.startsWith('select round(avg(rating)')) return [[{ average: null, count: 0 }]];

    // ---- store ----
    if (q.startsWith('select * from store_info')) return [tables.store_info.slice(0, 1)];

    throw new Error(`mockDb: truy vấn chưa được hỗ trợ -> ${sql.slice(0, 120)}`);
}

module.exports = {
    query,
    execute: query,
    getConnection: async () => ({ query, release() {}, beginTransaction: async () => {}, commit: async () => {}, rollback: async () => {}, ping: async () => {} }),
    testConnection: async () => {},
    end: async () => {},
    __tables: tables,
    __reset: reset,
    __insert: insert
};
