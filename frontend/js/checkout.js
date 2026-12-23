/* =========================================================
   Trang đặt hàng: thông tin giao hàng, mã giảm giá, thanh toán
   Các phần trong thư mục js/checkout/ (nạp trước file này):
   - order-summary.js
   - render-checkout.js
   - place-order.js
   ========================================================= */

const checkoutContent = document.getElementById('checkoutContent');
let promotionCode = sessionStorage.getItem('mcd_promo') || '';
let addresses = [];
let cartData = null;

// Khởi tạo trang đặt hàng: bắt đăng nhập, tải giỏ và địa chỉ rồi vẽ trang.
async function init() {
    if (!Auth.isLoggedIn()) {
        Auth.requireLogin(pageUrl('checkout.html'));
        return;
    }

    try {
        const [cartResult, addressResult] = await Promise.all([
            Cart.get(promotionCode || undefined),
            Api.get('/account/addresses')
        ]);

        cartData = cartResult;
        addresses = addressResult.data;

        if (!cartData.items.length) {
            checkoutContent.innerHTML = `
                <div class="card"><div class="empty-state">
                    <i class="fa-solid fa-cart-shopping"></i>
                    Giỏ hàng đang trống nên chưa thể đặt hàng.
                    <a href="${pageUrl(`menu.html`)}" class="btn btn-primary">Xem thực đơn</a>
                </div></div>`;
            return;
        }

        if (promotionCode && cartData.promotionError) {
            showToast(cartData.promotionError, 'error');
            sessionStorage.removeItem('mcd_promo');
            promotionCode = '';
            cartData = await Cart.get();
        }

        // Điền sẵn thông tin người dùng khi chưa có địa chỉ đã lưu
        renderPage();

        if (!addresses.length) {
            const user = Auth.getUser();
            if (user) {
                document.getElementById('receiverName').value = user.fullName || '';
                document.getElementById('receiverPhone').value = user.phone || '';
            }
        }
    } catch (error) {
        checkoutContent.innerHTML = `<div class="card"><div class="empty-state">
            <i class="fa-solid fa-triangle-exclamation"></i>${escapeHtml(error.message)}</div></div>`;
    }
}

init();
