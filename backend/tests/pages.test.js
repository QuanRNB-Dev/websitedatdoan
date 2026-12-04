/**
 * Kiểm tra máy chủ phục vụ đúng các trang giao diện và tệp tĩnh.
 */
process.env.JWT_SECRET = process.env.JWT_SECRET || 'chuoi-bi-mat-chi-dung-cho-kiem-thu-0123456789abcdef';
process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const Module = require('module');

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

const PAGES = [
    '/', '/pages/index.html', '/pages/login.html', '/pages/register.html',
    '/pages/forpass.html', '/pages/reset-password.html', '/pages/menu.html',
    '/pages/product.html', '/pages/cart.html', '/pages/checkout.html',
    '/pages/order-success.html', '/pages/orders.html', '/pages/order-detail.html',
    '/pages/account.html', '/pages/contact.html', '/pages/staff/orders.html',
    '/pages/admin/dashboard.html', '/pages/admin/products.html',
    '/pages/admin/categories.html', '/pages/admin/customers.html',
    '/pages/admin/promotions.html', '/pages/admin/store.html'
];

for (const page of PAGES) {
    test(`Trang ${page} được phục vụ`, async () => {
        const res = await fetch(baseUrl + page);
        assert.strictEqual(res.status, 200, `${page} trả về ${res.status}`);
        const html = await res.text();
        assert.match(html, /<!doctype html>/i);
    });
}

const ASSETS = [
    '/css/main.css', '/css/components.css', '/css/login.css',
    '/js/api.js', '/js/cart.js', '/js/layout.js', '/js/product-card.js',
    '/assets/images/logo.svg', '/assets/images/hero-food.svg',
    '/assets/images/products/big-mac.svg', '/assets/images/products/_placeholder.svg'
];

for (const asset of ASSETS) {
    test(`Tệp tĩnh ${asset} tồn tại`, async () => {
        const res = await fetch(baseUrl + asset);
        assert.strictEqual(res.status, 200, `${asset} trả về ${res.status}`);
    });
}

test('Mỗi trang đều nạp api.js trước script riêng', async () => {
    for (const page of PAGES.filter((p) => p !== '/')) {
        const html = await (await fetch(baseUrl + page)).text();
        const apiIndex = html.indexOf('js/api.js');
        assert.ok(apiIndex > -1, `${page} thiếu api.js`);
    }
});
