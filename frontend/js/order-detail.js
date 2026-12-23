/* =========================================================
   Trang chi tiết đơn hàng của khách: theo dõi, hủy, đánh giá
   Các phần trong thư mục js/order-detail/ (nạp trước file này):
   - render-order.js
   - order-actions.js
   - review-dialog.js
   ========================================================= */

const detailContainer = document.getElementById('orderDetail');
const orderId = Number(new URLSearchParams(window.location.search).get('id'));

let reviewedProducts = new Set();

// Tải chi tiết đơn theo id trên URL và hiển thị.
async function load() {
    if (!Number.isInteger(orderId) || orderId <= 0) {
        detailContainer.innerHTML = `<div class="card"><div class="empty-state">
            <i class="fa-solid fa-triangle-exclamation"></i>Thiếu mã đơn hàng.</div></div>`;
        return;
    }
    if (!Auth.isLoggedIn()) {
        Auth.requireLogin(pageUrl(`order-detail.html?id=${orderId}`));
        return;
    }

    detailContainer.innerHTML = '<p class="loading-text">Đang tải chi tiết đơn hàng...</p>';
    try {
        const result = await Api.get('/orders/' + orderId);

        // Lấy danh sách món đã đánh giá để không hiện nút hai lần
        try {
            const reviews = await Api.get('/account/reviews?orderId=' + orderId);
            reviewedProducts = new Set(reviews.data.map((r) => r.product_id));
        } catch {
            reviewedProducts = new Set();
        }

        render(result.data);
    } catch (error) {
        detailContainer.innerHTML = `<div class="card"><div class="empty-state">
            <i class="fa-solid fa-triangle-exclamation"></i>${escapeHtml(error.message)}
            <a href="${pageUrl(`orders.html`)}" class="btn btn-primary">Về danh sách đơn hàng</a></div></div>`;
    }
}

load();
