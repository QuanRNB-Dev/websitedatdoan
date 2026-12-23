/**
 * Kiểm thử API bằng node:test, dùng CSDL giả lập (không cần MySQL).
 * Chạy: npm test
 */
process.env.JWT_SECRET = process.env.JWT_SECRET || 'chuoi-bi-mat-chi-dung-cho-kiem-thu-0123456789abcdef';
process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const Module = require('module');

// Thay config/db.js bằng CSDL giả lập trước khi nạp server
const mockDb = require('./mockDb');
const dbPath = path.join(__dirname, '../config/db.js');
require.cache[require.resolve(dbPath)] = new Module(dbPath, null);
require.cache[require.resolve(dbPath)].exports = mockDb;
require.cache[require.resolve(dbPath)].loaded = true;

const app = require('../server');

let server;
let baseUrl;

test.before(async () => {
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => server && server.close());

// Gọi API thử nghiệm và trả về { status, body }.
async function call(method, url, { body, token } = {}) {
    const res = await fetch(baseUrl + url, {
        method,
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: body ? JSON.stringify(body) : undefined
    });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* không phải JSON */ }
    return { status: res.status, body: json, text };
}

test('GET /api/health trả về trạng thái hoạt động', async () => {
    const res = await call('GET', '/api/health');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
});

test('Đăng ký: từ chối email sai định dạng', async () => {
    const res = await call('POST', '/api/auth/register', {
        body: { fullName: 'Nguyễn Văn A', email: 'sai-dinh-dang', phone: '0912345678', password: 'matkhau123', confirmPassword: 'matkhau123' }
    });
    assert.strictEqual(res.status, 400);
    assert.match(res.body.message, /Email/);
});

test('Đăng ký: từ chối mật khẩu yếu', async () => {
    const res = await call('POST', '/api/auth/register', {
        body: { fullName: 'Nguyễn Văn A', email: 'a@example.com', phone: '0912345678', password: 'abc', confirmPassword: 'abc' }
    });
    assert.strictEqual(res.status, 400);
    assert.match(res.body.message, /8 ký tự/);
});

test('Đăng ký: từ chối khi mật khẩu xác nhận không khớp', async () => {
    const res = await call('POST', '/api/auth/register', {
        body: { fullName: 'Nguyễn Văn A', email: 'a@example.com', phone: '0912345678', password: 'matkhau123', confirmPassword: 'matkhau456' }
    });
    assert.strictEqual(res.status, 400);
    assert.match(res.body.message, /không khớp/);
});

test('Đăng ký thành công và trả về token', async () => {
    mockDb.__reset();
    const res = await call('POST', '/api/auth/register', {
        body: { fullName: 'Nguyễn Văn A', email: 'A@Example.COM', phone: '0912345678', password: 'matkhau123', confirmPassword: 'matkhau123' }
    });
    assert.strictEqual(res.status, 201);
    assert.ok(res.body.data.token);
    // email được chuẩn hóa về chữ thường
    assert.strictEqual(res.body.data.user.email, 'a@example.com');
    assert.strictEqual(res.body.data.user.role, 'customer');
});

test('Đăng ký: từ chối email đã tồn tại', async () => {
    const res = await call('POST', '/api/auth/register', {
        body: { fullName: 'Người khác', email: 'a@example.com', phone: '0988888888', password: 'matkhau123', confirmPassword: 'matkhau123' }
    });
    assert.strictEqual(res.status, 409);
    assert.match(res.body.message, /Email đã được sử dụng/);
});

test('Đăng nhập bằng email thành công', async () => {
    const res = await call('POST', '/api/auth/login', {
        body: { account: 'a@example.com', password: 'matkhau123' }
    });
    assert.strictEqual(res.status, 200);
    assert.ok(res.body.data.token);
});

test('Đăng nhập bằng số điện thoại thành công', async () => {
    const res = await call('POST', '/api/auth/login', {
        body: { account: '0912345678', password: 'matkhau123' }
    });
    assert.strictEqual(res.status, 200);
});

test('Đăng nhập sai mật khẩu bị từ chối', async () => {
    const res = await call('POST', '/api/auth/login', {
        body: { account: 'a@example.com', password: 'saimatkhau1' }
    });
    assert.strictEqual(res.status, 401);
    assert.match(res.body.message, /không đúng/);
});

test('Tài khoản không tồn tại báo lỗi giống hệt sai mật khẩu', async () => {
    const res = await call('POST', '/api/auth/login', {
        body: { account: 'khongcotaikhoan@example.com', password: 'matkhau123' }
    });
    assert.strictEqual(res.status, 401);
    assert.match(res.body.message, /Tài khoản hoặc mật khẩu không đúng/);
});

test('GET /api/auth/me cần đăng nhập', async () => {
    const res = await call('GET', '/api/auth/me');
    assert.strictEqual(res.status, 401);
});

test('GET /api/auth/me trả về thông tin người dùng khi có token', async () => {
    const login = await call('POST', '/api/auth/login', {
        body: { account: 'a@example.com', password: 'matkhau123' }
    });
    const res = await call('GET', '/api/auth/me', { token: login.body.data.token });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.data.user.email, 'a@example.com');
});

test('Token giả mạo bị từ chối', async () => {
    const res = await call('GET', '/api/auth/me', { token: 'abc.def.ghi' });
    assert.strictEqual(res.status, 401);
});

test('Quên mật khẩu trả lời giống nhau dù email tồn tại hay không', async () => {
    const a = await call('POST', '/api/auth/forgot-password', { body: { email: 'a@example.com' } });
    const b = await call('POST', '/api/auth/forgot-password', { body: { email: 'khongton tai@example.com'.replace(' ', '') } });
    assert.strictEqual(a.status, 200);
    assert.strictEqual(b.status, 200);
    assert.strictEqual(a.body.message, b.body.message);
});

test('Đặt lại mật khẩu bằng token sai bị từ chối', async () => {
    const res = await call('POST', '/api/auth/reset-password', {
        body: { token: 'token-khong-dung', password: 'matkhaumoi123', confirmPassword: 'matkhaumoi123' }
    });
    assert.strictEqual(res.status, 400);
});

test('GET /api/products trả về danh sách và thông tin phân trang', async () => {
    mockDb.__reset();
    mockDb.__insert('categories', { name: 'Burger', slug: 'burger', icon: '🍔', sort_order: 1, is_active: 1 });
    mockDb.__insert('products', {
        category_id: 1, name: 'Big Mac', slug: 'big-mac', description: 'Burger bò',
        price: 89000, sale_price: null, image_url: null, badge: 'Best Seller', is_available: 1, is_sample: 1
    });
    const res = await call('GET', '/api/products');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.data.length, 1);
    assert.strictEqual(res.body.data[0].final_price, 89000);
    assert.strictEqual(res.body.pagination.total, 1);
});

test('final_price lấy theo giá khuyến mãi khi có', async () => {
    mockDb.__insert('products', {
        category_id: 1, name: 'McChicken', slug: 'mcchicken', price: 55000, sale_price: 49000,
        is_available: 1, is_sample: 1
    });
    const res = await call('GET', '/api/products');
    const item = res.body.data.find((p) => p.slug === 'mcchicken');
    assert.strictEqual(item.final_price, 49000);
});

test('GET /api/products/:slug trả 404 khi không có món', async () => {
    const res = await call('GET', '/api/products/khong-ton-tai');
    assert.strictEqual(res.status, 404);
});

test('GET /api/categories trả về danh mục kèm số món', async () => {
    const res = await call('GET', '/api/categories');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.data[0].slug, 'burger');
});

test('Đường dẫn API không tồn tại trả về 404 dạng JSON', async () => {
    const res = await call('GET', '/api/khong-co-duong-dan-nay');
    assert.strictEqual(res.status, 404);
    assert.strictEqual(res.body.success, false);
});

test('JSON hỏng trả về lỗi 400 thân thiện', async () => {
    const res = await fetch(baseUrl + '/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{khong-phai-json'
    });
    assert.strictEqual(res.status, 400);
});
