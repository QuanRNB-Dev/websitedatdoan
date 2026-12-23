/**
 * Tùy chọn món ăn (US-0302): thêm/bớt sốt, chọn nước, size nước, size khoai...
 *
 * Tùy chọn được khai báo theo DANH MỤC (theo slug). Danh mục không có trong
 * OPTIONS_BY_CATEGORY thì món không có tùy chọn và hoạt động như cũ.
 *
 * Quy ước:
 *  - type 'single': chọn đúng 1 (radio). Lựa chọn có default: true là mặc định.
 *  - type 'multi' : chọn 0..n (checkbox).
 *  - price: tiền cộng thêm vào đơn giá món (VND). Lựa chọn mặc định luôn có giá 0,
 *    nhờ vậy món thêm từ thực đơn (không chọn gì) có giá đúng bằng giá niêm yết.
 *  - id của nhóm và lựa chọn chỉ gồm chữ thường và số; đổi nhãn thoải mái,
 *    nhưng đừng đổi id của lựa chọn đã có (giỏ hàng đang lưu theo id).
 *
 * Số tiền dưới đây là số liệu minh họa do nhóm tự đặt.
 */
const HttpError = require('../utils/httpError');

const GROUPS = {
    burgerExtra: {
        label: 'Thêm topping',
        type: 'multi',
        choices: [
            { id: 'cheese', label: 'Thêm phô mai', price: 10000 },
            { id: 'bacon', label: 'Thêm thịt xông khói', price: 15000 }
        ]
    },
    burgerRemove: {
        label: 'Điều chỉnh',
        type: 'multi',
        choices: [
            { id: 'nosauce', label: 'Bớt sốt', price: 0 },
            { id: 'noonion', label: 'Không hành', price: 0 },
            { id: 'noveg', label: 'Không rau', price: 0 },
            { id: 'nopickle', label: 'Không dưa chua', price: 0 }
        ]
    },
    comboDrink: {
        label: 'Nước uống',
        type: 'single',
        choices: [
            { id: 'coke', label: 'Coca-Cola', price: 0, default: true },
            { id: 'sprite', label: 'Sprite', price: 0 },
            { id: 'fanta', label: 'Fanta', price: 0 }
        ]
    },
    drinkSize: {
        label: 'Size nước',
        type: 'single',
        choices: [
            { id: 'm', label: 'Vừa', price: 0, default: true },
            { id: 'l', label: 'Lớn', price: 5000 }
        ]
    },
    friesSize: {
        label: 'Khoai tây chiên',
        type: 'single',
        choices: [
            { id: 'm', label: 'Vừa', price: 0, default: true },
            { id: 'l', label: 'Lớn', price: 10000 }
        ]
    },
    ice: {
        label: 'Lượng đá',
        type: 'single',
        choices: [
            { id: 'normal', label: 'Bình thường', price: 0, default: true },
            { id: 'less', label: 'Ít đá', price: 0 },
            { id: 'none', label: 'Không đá', price: 0 }
        ]
    },
    dipSauce: {
        label: 'Sốt chấm',
        type: 'single',
        choices: [
            { id: 'ketchup', label: 'Tương cà', price: 0, default: true },
            { id: 'chili', label: 'Tương ớt', price: 0 },
            { id: 'bbq', label: 'Sốt BBQ', price: 5000 }
        ]
    }
};

// slug danh mục -> danh sách nhóm tùy chọn (theo thứ tự hiển thị)
const OPTIONS_BY_CATEGORY = {
    burger: ['burgerExtra', 'burgerRemove'],
    combo: ['comboDrink', 'drinkSize', 'friesSize', 'burgerExtra'],
    'ga-ran': ['dipSauce'],
    'do-uong': ['ice']
};

const MAX_KEY_LENGTH = 100;

// Lấy danh sách nhóm tùy chọn áp dụng cho một danh mục.
function groupsFor(categorySlug) {
    return (OPTIONS_BY_CATEGORY[categorySlug] || []).map((id) => ({ id, ...GROUPS[id] }));
}

// Danh sách tùy chọn gửi cho giao diện (trang chi tiết món)
function getOptionsForCategory(categorySlug) {
    return groupsFor(categorySlug).map((group) => ({
        id: group.id,
        label: group.label,
        type: group.type,
        choices: group.choices.map((c) => ({ id: c.id, label: c.label, price: c.price, default: !!c.default }))
    }));
}

/**
 * Chuẩn hóa tùy chọn khách gửi lên.
 * input: { groupId: 'choiceId' } hoặc { groupId: ['choiceId', ...] }
 * strict = true : lựa chọn không hợp lệ -> báo lỗi 400 (khi khách thêm món)
 * strict = false: bỏ qua lựa chọn không còn tồn tại (khi đọc lại giỏ hàng cũ)
 *
 * Trả về { selections, key, text, extraPrice }
 *  - key  : chuỗi ổn định, dùng để phân biệt hai dòng cùng món khác tùy chọn
 *  - text : mô tả dễ đọc, lưu vào chi tiết đơn hàng
 */
function normalizeOptions(categorySlug, input, { strict = true } = {}) {
    const groups = groupsFor(categorySlug);
    const raw = input && typeof input === 'object' && !Array.isArray(input) ? input : {};

    if (strict) {
        const unknown = Object.keys(raw).find((id) => !groups.some((g) => g.id === id));
        if (unknown) throw new HttpError(400, 'Tùy chọn món không hợp lệ');
    }

    const selections = {};
    const keyParts = [];
    const textParts = [];
    let extraPrice = 0;

    for (const group of groups) {
        const value = raw[group.id];
        let picked;

        if (group.type === 'single') {
            const wanted = Array.isArray(value) ? value[0] : value;
            let choice = group.choices.find((c) => c.id === wanted);
            if (!choice) {
                if (strict && wanted != null && wanted !== '') {
                    throw new HttpError(400, `Lựa chọn "${group.label}" không hợp lệ`);
                }
                choice = group.choices.find((c) => c.default) || group.choices[0];
            }
            picked = [choice];
        } else {
            const wanted = Array.isArray(value) ? value : (value == null || value === '' ? [] : [value]);
            if (strict && wanted.some((id) => !group.choices.some((c) => c.id === id))) {
                throw new HttpError(400, `Lựa chọn "${group.label}" không hợp lệ`);
            }
            // Giữ đúng thứ tự khai báo và bỏ trùng
            picked = group.choices.filter((c) => wanted.includes(c.id));
        }

        if (!picked.length) continue;
        selections[group.id] = picked.map((c) => c.id);
        keyParts.push(`${group.id}=${picked.map((c) => c.id).join('+')}`);
        extraPrice += picked.reduce((sum, c) => sum + c.price, 0);

        const labels = picked.map((c) => (c.price > 0 ? `${c.label} (+${c.price.toLocaleString('vi-VN')}đ)` : c.label));
        textParts.push(group.type === 'single' ? `${group.label}: ${labels[0]}` : labels.join(', '));
    }

    const key = keyParts.join(';');
    if (key.length > MAX_KEY_LENGTH) throw new HttpError(400, 'Tùy chọn món không hợp lệ');

    return { selections, key, text: textParts.join(' · '), extraPrice };
}

// Đọc options_json đã lưu trong giỏ hàng
function parseStored(json) {
    if (!json) return {};
    try {
        const value = JSON.parse(json);
        return value && typeof value === 'object' ? value : {};
    } catch {
        return {};
    }
}

module.exports = { getOptionsForCategory, normalizeOptions, parseStored, GROUPS, OPTIONS_BY_CATEGORY };
