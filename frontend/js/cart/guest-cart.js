/* =========================================================
   Giỏ hàng tạm của khách chưa đăng nhập (localStorage)
   ========================================================= */

const GUEST_CART_KEY = 'mcd_guest_cart';

const GuestCart = {
    // Đọc giỏ tạm từ localStorage.
    read() {
        try {
            const raw = localStorage.getItem(GUEST_CART_KEY);
            const items = raw ? JSON.parse(raw) : [];
            return Array.isArray(items) ? items : [];
        } catch {
            return [];
        }
    },

    // Ghi giỏ tạm vào localStorage (tối đa 50 dòng).
    write(items) {
        localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items.slice(0, 50)));
    },

    // Một dòng = một món + một bộ tùy chọn (optionsKey); giỏ cũ chưa có optionsKey coi như ''
    find(items, productId, optionsKey = '') {
        return items.find((i) => i.productId === productId && (i.optionsKey || '') === optionsKey);
    },

    // Thêm món vào giỏ tạm, cùng món + tùy chọn thì cộng dồn.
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

    // Đổi số lượng một dòng; số lượng <= 0 thì xóa dòng.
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

    // Xóa một dòng khỏi giỏ tạm.
    remove(productId, optionsKey = '') {
        return this.setQuantity(productId, 0, optionsKey);
    },

    // Xóa toàn bộ giỏ tạm.
    clear() {
        localStorage.removeItem(GUEST_CART_KEY);
    },

    // Đếm tổng số món trong giỏ tạm.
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
