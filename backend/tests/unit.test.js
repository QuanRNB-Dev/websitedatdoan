/**
 * Kiểm thử các hàm xử lý độc lập (không cần cơ sở dữ liệu).
 * Chạy: npm test
 */
process.env.JWT_SECRET = process.env.JWT_SECRET || 'chuoi-bi-mat-chi-dung-cho-kiem-thu-0123456789abcdef';

const test = require('node:test');
const assert = require('node:assert');

const { calculateDiscount } = require('../models/promotionModel');
const Order = require('../models/orderModel');
const { hashPassword, verifyPassword } = require('../utils/password');
const { sign, verify } = require('../utils/jwt');
const { isEmail, isPhone, normalizePhone, passwordError, toSlug } = require('../utils/validators');
const { normalizeOptions, getOptionsForCategory } = require('../config/productOptions');

/* ============ Mã giảm giá ============ */

const basePromo = {
    id: 1, code: 'TEST', discount_type: 'percent', discount_value: 10,
    min_order: 100000, max_discount: 30000, usage_limit: null, used_count: 0
};

test('Giảm theo phần trăm được tính đúng', () => {
    const result = calculateDiscount(basePromo, 200000);
    assert.strictEqual(result.discount, 20000);
    assert.strictEqual(result.error, null);
});

test('Giảm theo phần trăm bị chặn bởi mức giảm tối đa', () => {
    const result = calculateDiscount(basePromo, 1000000);
    assert.strictEqual(result.discount, 30000);
});

test('Từ chối khi đơn hàng chưa đạt giá trị tối thiểu', () => {
    const result = calculateDiscount(basePromo, 50000);
    assert.strictEqual(result.discount, 0);
    assert.match(result.error, /100.000đ/);
});

test('Từ chối khi mã đã hết lượt sử dụng', () => {
    const result = calculateDiscount({ ...basePromo, usage_limit: 5, used_count: 5 }, 200000);
    assert.strictEqual(result.discount, 0);
    assert.match(result.error, /hết lượt/);
});

test('Từ chối khi mã không tồn tại', () => {
    const result = calculateDiscount(null, 200000);
    assert.strictEqual(result.discount, 0);
    assert.match(result.error, /không tồn tại|hết hạn/);
});

test('Giảm số tiền cố định được tính đúng', () => {
    const promo = { ...basePromo, discount_type: 'fixed', discount_value: 20000, max_discount: null, min_order: 0 };
    assert.strictEqual(calculateDiscount(promo, 150000).discount, 20000);
});

test('Số tiền giảm không vượt quá giá trị đơn hàng', () => {
    const promo = { ...basePromo, discount_type: 'fixed', discount_value: 500000, max_discount: null, min_order: 0 };
    assert.strictEqual(calculateDiscount(promo, 80000).discount, 80000);
});

test('Giảm theo phần trăm luôn làm tròn xuống', () => {
    const promo = { ...basePromo, discount_value: 10, min_order: 0, max_discount: null };
    assert.strictEqual(calculateDiscount(promo, 99999).discount, 9999);
});

test('Báo số tiền còn thiếu khi đơn chưa đạt giá trị tối thiểu', () => {
    const result = calculateDiscount(basePromo, 60000);
    assert.strictEqual(result.shortfall, 40000);
    assert.match(result.error, /cần mua thêm 40.000đ/i);
});

test('Mã miễn phí giao hàng giảm đúng bằng phí giao', () => {
    const promo = { ...basePromo, discount_type: 'freeship', discount_value: 0, min_order: 0, max_discount: null };
    assert.strictEqual(calculateDiscount(promo, 200000, 15000).discount, 15000);
});

test('Tổng tiền không âm: giảm tối đa bằng tiền hàng + phí giao', () => {
    // Báo cáo US-0402: tạm tính + phí ship = 45.000đ, mã 50.000đ -> chỉ giảm 45.000đ
    const promo = { ...basePromo, discount_type: 'fixed', discount_value: 50000, min_order: 0, max_discount: null };
    assert.strictEqual(calculateDiscount(promo, 30000, 15000).discount, 45000);
});

/* ============ Tùy chọn món ============ */

test('Món không có tùy chọn: khóa rỗng và giá không đổi', () => {
    const result = normalizeOptions('mon-phu', {});
    assert.deepStrictEqual(result, { selections: {}, key: '', text: '', extraPrice: 0 });
    assert.deepStrictEqual(getOptionsForCategory('mon-phu'), []);
});

test('Không chọn gì thì dùng lựa chọn mặc định, giá không đổi', () => {
    const result = normalizeOptions('combo', {});
    assert.strictEqual(result.extraPrice, 0);
    assert.strictEqual(result.key, 'comboDrink=coke;drinkSize=m;friesSize=m');
});

test('Tùy chọn có phí được cộng vào giá và khóa không phụ thuộc thứ tự chọn', () => {
    const a = normalizeOptions('combo', { drinkSize: 'l', burgerExtra: ['bacon', 'cheese'] });
    const b = normalizeOptions('combo', { burgerExtra: ['cheese', 'bacon'], drinkSize: 'l' });
    assert.strictEqual(a.extraPrice, 5000 + 10000 + 15000);
    assert.strictEqual(a.key, b.key);
});

test('Lựa chọn không tồn tại bị từ chối khi thêm món', () => {
    assert.throws(() => normalizeOptions('combo', { comboDrink: 'pepsi' }), /không hợp lệ/);
    assert.throws(() => normalizeOptions('burger', { nhomLa: 'x' }), /không hợp lệ/);
});

test('Đọc lại giỏ cũ: bỏ qua lựa chọn không còn tồn tại', () => {
    const result = normalizeOptions('combo', { comboDrink: 'pepsi' }, { strict: false });
    assert.deepStrictEqual(result.selections.comboDrink, ['coke']);
});

/* ============ Trạng thái đơn hàng ============ */

test('Thứ tự chuyển trạng thái đúng theo đặc tả', () => {
    assert.strictEqual(Order.NEXT_STATUS.pending, 'preparing');
    assert.strictEqual(Order.NEXT_STATUS.preparing, 'delivering');
    assert.strictEqual(Order.NEXT_STATUS.delivering, 'completed');
});

test('Đơn đã hoàn thành hoặc đã hủy không có trạng thái kế tiếp', () => {
    assert.strictEqual(Order.NEXT_STATUS.completed, undefined);
    assert.strictEqual(Order.NEXT_STATUS.cancelled, undefined);
});

test('Chỉ hủy được đơn ở trạng thái chờ xác nhận hoặc đang chế biến', () => {
    assert.deepStrictEqual(Order.CANCELLABLE, ['pending', 'preparing']);
    assert.ok(!Order.CANCELLABLE.includes('delivering'));
    assert.ok(!Order.CANCELLABLE.includes('completed'));
});

test('Mỗi trạng thái đều có nhãn tiếng Việt', () => {
    ['pending', 'preparing', 'delivering', 'completed', 'cancelled'].forEach((status) => {
        assert.ok(Order.STATUS_LABEL[status], `thiếu nhãn cho ${status}`);
    });
});

/* ============ Mật khẩu ============ */

test('Mật khẩu được băm và kiểm tra đúng', () => {
    const hash = hashPassword('MatKhau123');
    assert.ok(hash.startsWith('scrypt$'));
    assert.strictEqual(verifyPassword('MatKhau123', hash), true);
    assert.strictEqual(verifyPassword('MatKhau124', hash), false);
});

test('Hai lần băm cùng một mật khẩu cho kết quả khác nhau', () => {
    assert.notStrictEqual(hashPassword('MatKhau123'), hashPassword('MatKhau123'));
});

test('Chuỗi băm hỏng không làm chương trình dừng', () => {
    assert.strictEqual(verifyPassword('abc', 'khong-dung-dinh-dang'), false);
    assert.strictEqual(verifyPassword('abc', ''), false);
});

/* ============ Token đăng nhập ============ */

test('Token hợp lệ đọc lại được thông tin', () => {
    const token = sign({ sub: 7, role: 'admin' });
    const payload = verify(token);
    assert.strictEqual(payload.sub, 7);
    assert.strictEqual(payload.role, 'admin');
});

test('Token bị sửa nội dung thì không hợp lệ', () => {
    const token = sign({ sub: 7, role: 'customer' });
    const [header, , signature] = token.split('.');
    const forged = Buffer.from(JSON.stringify({
        sub: 7, role: 'admin', exp: Math.floor(Date.now() / 1000) + 600
    })).toString('base64url');
    assert.strictEqual(verify(`${header}.${forged}.${signature}`), null);
});

test('Token sai định dạng trả về null', () => {
    assert.strictEqual(verify('abc'), null);
    assert.strictEqual(verify(''), null);
});

/* ============ Kiểm tra dữ liệu đầu vào ============ */

test('Kiểm tra email', () => {
    assert.ok(isEmail('nguoidung@example.com'));
    assert.ok(!isEmail('thieu-a-cong'));
    assert.ok(!isEmail('a@b'));
});

test('Kiểm tra và chuẩn hóa số điện thoại', () => {
    assert.ok(isPhone('0912345678'));
    assert.ok(isPhone('+84912345678'));
    assert.ok(!isPhone('123'));
    assert.strictEqual(normalizePhone('+84912345678'), '0912345678');
});

test('Kiểm tra độ mạnh mật khẩu', () => {
    assert.strictEqual(passwordError('matkhau123'), null);
    assert.match(passwordError('ngan1'), /8 ký tự/);
    assert.match(passwordError('chitoancochu'), /chữ và số/);
    assert.match(passwordError('12345678'), /chữ và số/);
});

test('Tạo đường dẫn không dấu từ tên tiếng Việt', () => {
    assert.strictEqual(toSlug('Gà rán 2 miếng'), 'ga-ran-2-mieng');
    assert.strictEqual(toSlug('Bánh mì Đặc biệt'), 'banh-mi-dac-biet');
    assert.strictEqual(toSlug('  Khoai tây  chiên  '), 'khoai-tay-chien');
});

/* ============ Chữ ký VNPay ============ */

test('VNPay: chữ ký đúng thì hợp lệ, sửa dữ liệu thì bị từ chối', () => {
    const vnpay = require('../utils/vnpay');
    const secret = 'khoa-bi-mat-thu-nghiem';
    const query = { vnp_Amount: '15000000', vnp_TxnRef: '12_1700000000000', vnp_OrderInfo: 'Thanh toan don hang A 1' };
    query.vnp_SecureHash = vnpay.sign(query, secret);

    assert.strictEqual(vnpay.verify(query, secret), true);
    assert.strictEqual(vnpay.verify({ ...query, vnp_Amount: '100' }, secret), false);
    assert.strictEqual(vnpay.verify({ ...query, vnp_SecureHash: 'abc' }, secret), false);
    assert.strictEqual(vnpay.verify({ vnp_Amount: '1' }, secret), false);
    assert.strictEqual(vnpay.orderIdFromTxnRef('12_1700000000000'), 12);
});

/* ============ Định lượng món ăn ============ */

test('Định lượng: chuẩn hóa dữ liệu hợp lệ, từ chối dữ liệu sai', () => {
    const { normalizeRecipe } = require('../models/ingredientModel');
    assert.deepStrictEqual(
        normalizeRecipe([{ ingredientId: '3', quantity: '120.456' }, { ingredientId: 5, quantity: 1 }]),
        [{ ingredientId: 3, quantity: 120.46 }, { ingredientId: 5, quantity: 1 }]);
    assert.deepStrictEqual(normalizeRecipe([]), []);
    assert.throws(() => normalizeRecipe('abc'), /không hợp lệ/);
    assert.throws(() => normalizeRecipe([{ ingredientId: 0, quantity: 10 }]), /chọn nguyên liệu/);
    assert.throws(() => normalizeRecipe([{ ingredientId: 1, quantity: 0 }]), /lớn hơn 0/);
    assert.throws(() => normalizeRecipe([{ ingredientId: 1, quantity: 'x' }]), /lớn hơn 0/);
    assert.throws(() => normalizeRecipe([{ ingredientId: 1, quantity: 5 }, { ingredientId: 1, quantity: 6 }]), /nhiều lần/);
});
