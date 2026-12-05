/* =========================================================
   Giỏ hàng
   - Khách chưa đăng nhập: giỏ tạm lưu trong localStorage
   - Khách đã đăng nhập: giỏ lưu trên máy chủ
   - Khi đăng nhập, giỏ tạm được gộp vào giỏ trên máy chủ
   ========================================================= */

const GUEST_CART_KEY = 'mcd_guest_cart';
const MAX_ITEM_QUANTITY = 10;
const MAX_QUANTITY_MESSAGE = `Số lượng tối đa cho mỗi món là ${MAX_ITEM_QUANTITY}`;

/* ---------- Tùy chọn món (size nước, thêm phô mai...) ----------
   Cách tính giống hệt máy chủ (backend/config/productOptions.js);
   khi đặt hàng máy chủ vẫn tính lại giá. */
const CartOptions = {
    // groups: product.options từ API; selections: { groupId: 'id' | ['id', ...] }
    describe(groups, selections) {
        const result = { selections: {}, key: '', text: '', extraPrice: 0 };
        const keyParts = [];
        const textParts = [];
        (groups || []).forEach((group) => {
            const value = selections ? selections[group.id] : undefined;
            const wanted = Array.isArray(value) ? value : (value == null || value === '' ? [] : [value]);
            let picked = group.choices.filter((c) => wanted.includes(c.id));
            if (group.type === 'single') {
                if (!picked.length) picked = [group.choices.find((c) => c.default) || group.choices[0]];
                picked = picked.slice(0, 1);
            }
            if (!picked.length) return;
            result.selections[group.id] = picked.map((c) => c.id);
            keyParts.push(`${group.id}=${picked.map((c) => c.id).join('+')}`);
            result.extraPrice += picked.reduce((sum, c) => sum + c.price, 0);
            const labels = picked.map((c) => (c.price > 0 ? `${c.label} (+${formatPrice(c.price)})` : c.label));
            textParts.push(group.type === 'single' ? `${group.label}: ${labels[0]}` : labels.join(', '));
        });
        result.key = keyParts.join(';');
        result.text = textParts.join(' · ');
        return result;
    }
};

const GuestCart = {
    read() {
        try {
            const raw = localStorage.getItem(GUEST_CART_KEY);
            const items = raw ? JSON.parse(raw) : [];
            return Array.isArray(items) ? items : [];
        } catch {
            return [];
        }
    },

    write(items) {
        localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items.slice(0, 50)));
    },

    // Một dòng = một món + một bộ tùy chọn (optionsKey); giỏ cũ chưa có optionsKey coi như ''
    find(items, productId, optionsKey = '') {
        return items.find((i) => i.productId === productId && (i.optionsKey || '') === optionsKey);
    },

    add(product, quantity = 1, chosen = null) {
        const items = this.read();
        const optionsKey = chosen ? chosen.key : '';
        const existing = this.find(items, product.id, optionsKey);
        if ((existing ? existing.quantity : 0) + quantity > MAX_ITEM_QUANTITY) {
            throw new Error(`${MAX_QUANTITY_MESSAGE}. Giỏ hàng của bạn đã có món này.`);
        }
        if (existing) {
            existing.quantity += quantity;
        } else {
            const basePrice = product.final_price != null ? product.final_price : product.price;
            const extra = chosen ? chosen.extraPrice : 0;
            items.push({
                productId: product.id,
                optionsKey,
                options: chosen ? chosen.selections : {},
                optionsText: chosen ? chosen.text : '',
                name: product.name,
                slug: product.slug,
                imageUrl: product.image_url || product.imageUrl,
                unitPrice: basePrice + extra,
                price: product.price,
                salePrice: product.sale_price != null ? product.sale_price : null,
                quantity,
                isAvailable: true
            });
        }
        this.write(items);
        return items;
    },

    setQuantity(productId, quantity, optionsKey = '') {
        let items = this.read();
        if (quantity <= 0) {
            items = items.filter((i) => !(i.productId === productId && (i.optionsKey || '') === optionsKey));
        } else {
            const item = this.find(items, productId, optionsKey);
            if (item) item.quantity = Math.min(quantity, MAX_ITEM_QUANTITY);
        }
        this.write(items);
        return items;
    },

    remove(productId, optionsKey = '') {
        return this.setQuantity(productId, 0, optionsKey);
    },

    clear() {
        localStorage.removeItem(GUEST_CART_KEY);
    },

    count() {
        return this.read().reduce((sum, i) => sum + i.quantity, 0);
    },

    // Tính tổng phía trình duyệt; khi đặt hàng máy chủ sẽ tính lại
    summary(deliveryFee = 0) {
        const items = this.read();
        items.forEach((i) => {
            i.optionsKey = i.optionsKey || '';
            i.lineTotal = i.unitPrice * i.quantity;
        });
        const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
        return {
            items,
            maxQuantity: MAX_ITEM_QUANTITY,
            hasUnavailable: false,
            itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
            subtotal,
            deliveryFee: subtotal > 0 ? deliveryFee : 0,
            discount: 0,
            total: subtotal + (subtotal > 0 ? deliveryFee : 0),
            promotion: null
        };
    }
};

const Cart = {
    // Số món hiển thị trên biểu tượng giỏ hàng
    async count() {
        if (!Auth.isLoggedIn()) return GuestCart.count();
        try {
            const result = await Api.get('/cart');
            return result.data.itemCount;
        } catch {
            return 0;
        }
    },

    async get(promotionCode) {
        if (!Auth.isLoggedIn()) {
            let fee = 0;
            try {
                const store = await Api.get('/store');
                fee = store.data ? store.data.deliveryFee : 0;
            } catch { /* bỏ qua, coi như chưa có phí */ }
            return GuestCart.summary(fee);
        }
        const query = promotionCode ? `?code=${encodeURIComponent(promotionCode)}` : '';
        const result = await Api.get('/cart' + query);
        return result.data;
    },

    // chosen: kết quả CartOptions.describe(...) nếu khách chọn tùy chọn món, ngược lại null
    async add(product, quantity = 1, chosen = null) {
        if (!Auth.isLoggedIn()) {
            GuestCart.add(product, quantity, chosen);
            await updateCartBadge();
            return { guest: true };
        }
        const body = { productId: product.id, quantity };
        if (chosen) body.options = chosen.selections;
        const result = await Api.post('/cart/items', body);
        await updateCartBadge();
        return result.data;
    },

    async setQuantity(productId, quantity, optionsKey = '') {
        if (!Auth.isLoggedIn()) {
            GuestCart.setQuantity(productId, quantity, optionsKey);
            await updateCartBadge();
            return null;
        }
        const query = optionsKey ? `?options=${encodeURIComponent(optionsKey)}` : '';
        const result = await Api.put(`/cart/items/${productId}${query}`, { quantity });
        await updateCartBadge();
        return result.data;
    },

    async remove(productId, optionsKey = '') {
        if (!Auth.isLoggedIn()) {
            GuestCart.remove(productId, optionsKey);
            await updateCartBadge();
            return null;
        }
        const query = optionsKey ? `?options=${encodeURIComponent(optionsKey)}` : '';
        const result = await Api.delete(`/cart/items/${productId}${query}`);
        await updateCartBadge();
        return result.data;
    },

    async clear() {
        if (!Auth.isLoggedIn()) {
            GuestCart.clear();
            await updateCartBadge();
            return null;
        }
        const result = await Api.delete('/cart');
        await updateCartBadge();
        return result.data;
    },

    // Gọi ngay sau khi đăng nhập thành công
    async mergeGuestCart() {
        const items = GuestCart.read();
        if (!items.length || !Auth.isLoggedIn()) return;
        try {
            await Api.post('/cart/merge', {
                items: items.map((i) => ({ productId: i.productId, quantity: i.quantity, options: i.options || {} }))
            });
            GuestCart.clear();
        } catch {
            // Gộp thất bại thì giữ nguyên giỏ tạm, không chặn người dùng
        }
    }
};

// Cập nhật số trên biểu tượng giỏ hàng ở header
async function updateCartBadge() {
    const badge = document.getElementById('cartCount');
    if (!badge) return;
    const count = await Cart.count();
    badge.textContent = count;
    badge.style.display = count > 0 ? '' : '';
}

window.Cart = Cart;
window.GuestCart = GuestCart;
window.CartOptions = CartOptions;
window.MAX_ITEM_QUANTITY = MAX_ITEM_QUANTITY;
window.MAX_QUANTITY_MESSAGE = MAX_QUANTITY_MESSAGE;
window.updateCartBadge = updateCartBadge;
