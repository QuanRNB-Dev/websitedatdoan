/* =========================================================
   Giỏ hàng
   - Khách chưa đăng nhập: giỏ tạm lưu trong localStorage
   - Khách đã đăng nhập: giỏ lưu trên máy chủ
   - Khi đăng nhập, giỏ tạm được gộp vào giỏ trên máy chủ
   ========================================================= */

const GUEST_CART_KEY = 'mcd_guest_cart';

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

    add(product, quantity = 1) {
        const items = this.read();
        const existing = items.find((i) => i.productId === product.id);
        if (existing) {
            existing.quantity = Math.min(existing.quantity + quantity, 99);
        } else {
            items.push({
                productId: product.id,
                name: product.name,
                slug: product.slug,
                imageUrl: product.image_url || product.imageUrl,
                unitPrice: product.final_price != null ? product.final_price : product.price,
                price: product.price,
                salePrice: product.sale_price != null ? product.sale_price : null,
                quantity: Math.min(quantity, 99),
                isAvailable: true
            });
        }
        this.write(items);
        return items;
    },

    setQuantity(productId, quantity) {
        let items = this.read();
        if (quantity <= 0) {
            items = items.filter((i) => i.productId !== productId);
        } else {
            const item = items.find((i) => i.productId === productId);
            if (item) item.quantity = Math.min(quantity, 99);
        }
        this.write(items);
        return items;
    },

    remove(productId) {
        const items = this.read().filter((i) => i.productId !== productId);
        this.write(items);
        return items;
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
        const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
        return {
            items,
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

    async add(product, quantity = 1) {
        if (!Auth.isLoggedIn()) {
            GuestCart.add(product, quantity);
            await updateCartBadge();
            return { guest: true };
        }
        const result = await Api.post('/cart/items', { productId: product.id, quantity });
        await updateCartBadge();
        return result.data;
    },

    async setQuantity(productId, quantity) {
        if (!Auth.isLoggedIn()) {
            GuestCart.setQuantity(productId, quantity);
            await updateCartBadge();
            return null;
        }
        const result = await Api.put(`/cart/items/${productId}`, { quantity });
        await updateCartBadge();
        return result.data;
    },

    async remove(productId) {
        if (!Auth.isLoggedIn()) {
            GuestCart.remove(productId);
            await updateCartBadge();
            return null;
        }
        const result = await Api.delete(`/cart/items/${productId}`);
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
                items: items.map((i) => ({ productId: i.productId, quantity: i.quantity }))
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
window.updateCartBadge = updateCartBadge;
