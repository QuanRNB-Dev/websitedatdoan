/* =========================================================
   Trang giỏ hàng: xem, sửa số lượng, xóa món, nhập/chọn mã giảm giá
   Các phần trong thư mục js/cart-page/ (nạp trước file này):
   - voucher.js
   - render-cart.js
   - cart-events.js
   ========================================================= */

const cartContent = document.getElementById('cartContent');
const cartSubtitle = document.getElementById('cartSubtitle');

let promotionCode = sessionStorage.getItem('mcd_promo') || '';

// Tải giỏ hàng và danh sách mã giảm giá rồi hiển thị.
async function loadCart() {
    try {
        const [cart] = await Promise.all([Cart.get(promotionCode || undefined), loadVouchers()]);
        // Mã không còn hợp lệ thì bỏ đi để không gây nhầm lẫn
        if (promotionCode && cart.promotionError) {
            showToast(cart.promotionError, 'error');
            clearPromotion();
            renderCart({ ...cart, promotion: null, discount: 0, total: cart.subtotal + cart.deliveryFee });
            return;
        }
        renderCart(cart);
    } catch (error) {
        cartContent.innerHTML = `<div class="card"><div class="empty-state">
            <i class="fa-solid fa-triangle-exclamation"></i>${escapeHtml(error.message)}</div></div>`;
    }
}

loadCart();
