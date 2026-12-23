/* =========================================================
   Giỏ hàng
   - Khách chưa đăng nhập: giỏ tạm lưu trong localStorage
   - Khách đã đăng nhập: giỏ lưu trên máy chủ
   - Khi đăng nhập, giỏ tạm được gộp vào giỏ trên máy chủ
   Các phần trong thư mục js/cart/ (nạp trước file này):
   - cart-options.js
   - guest-cart.js
   ========================================================= */

const MAX_ITEM_QUANTITY = 10;
const MAX_QUANTITY_MESSAGE = `Số lượng tối đa cho mỗi món là ${MAX_ITEM_QUANTITY}`;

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

    // Lấy giỏ hàng: từ máy chủ nếu đã đăng nhập, từ localStorage nếu chưa.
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

    // Đổi số lượng một món trong giỏ.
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

    // Xóa một món khỏi giỏ.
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

    // Xóa toàn bộ giỏ.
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
