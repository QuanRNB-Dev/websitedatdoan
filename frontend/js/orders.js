/* =========================================================
   Trang danh sách đơn hàng của khách
   ========================================================= */

const orderList = document.getElementById('orderList');
const pagination = document.getElementById('pagination');
const filterStatus = document.getElementById('filterStatus');
const filterFrom = document.getElementById('filterFrom');
const filterTo = document.getElementById('filterTo');

// Tạo nhãn trạng thái đơn.
function statusBadge(status, label) {
    return `<span class="badge badge-${status}">${escapeHtml(label)}</span>`;
}

// Tạo nhãn phương thức và trạng thái thanh toán.
function paymentLabel(method, status) {
    const methods = { cod: 'Khi nhận hàng', ewallet: 'ZaloPay', card: 'VNPay' };
    const statuses = { unpaid: 'Chưa thanh toán', paid: 'Đã thanh toán', failed: 'Thanh toán lỗi' };
    const badgeClass = status === 'paid' ? 'badge-paid' : status === 'failed' ? 'badge-failed' : 'badge-unpaid';
    return `${escapeHtml(methods[method] || method)} ·
            <span class="badge ${badgeClass}">${escapeHtml(statuses[status] || status)}</span>`;
}

// Vẽ danh sách đơn hàng.
function renderOrders(orders) {
    if (!orders.length) {
        orderList.innerHTML = `
            <div class="card"><div class="empty-state">
                <i class="fa-solid fa-receipt"></i>
                Bạn chưa có đơn hàng nào.
                <a href="${pageUrl(`menu.html`)}" class="btn btn-primary">Đặt món ngay</a>
            </div></div>`;
        return;
    }

    orderList.innerHTML = orders.map((order) => `
        <div class="card" style="padding:18px 22px; margin-bottom:14px">
          <div class="flex-between">
            <div>
              <a href="${pageUrl(`order-detail.html?id=${order.id}`)}"
                 style="font-size:17px; font-weight:900; color:var(--ink)">${escapeHtml(order.orderCode)}</a>
              <p class="text-muted" style="font-size:14px; margin-top:4px">
                ${new Date(order.createdAt).toLocaleString('vi-VN')} · ${order.itemCount} món
              </p>
              <p style="font-size:13.5px; margin-top:4px">${paymentLabel(order.paymentMethod, order.paymentStatus)}</p>
            </div>
            <div class="text-right">
              ${statusBadge(order.status, order.statusLabel)}
              <p style="font-size:20px; font-weight:900; color:var(--brand); margin-top:8px">
                ${formatPrice(order.total)}
              </p>
              <a href="${pageUrl(`order-detail.html?id=${order.id}`)}" class="btn btn-outline btn-sm mt-16">
                Xem chi tiết
              </a>
            </div>
          </div>
        </div>`).join('');
}

// Tải đơn hàng của tôi theo trang.
async function load(page = 1) {
    orderList.innerHTML = '<p class="loading-text">Đang tải đơn hàng...</p>';

    const params = new URLSearchParams({ page: String(page), limit: '10' });
    if (filterStatus.value) params.set('status', filterStatus.value);
    if (filterFrom.value) params.set('from', filterFrom.value);
    if (filterTo.value) params.set('to', filterTo.value);

    try {
        const result = await Api.get('/orders?' + params.toString());
        renderOrders(result.data);
        renderPagination(pagination, result.pagination, (next) => {
            load(next);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    } catch (error) {
        orderList.innerHTML = `<div class="card"><div class="empty-state">
            <i class="fa-solid fa-triangle-exclamation"></i>${escapeHtml(error.message)}</div></div>`;
    }
}

filterStatus.addEventListener('change', () => load(1));
// Lọc theo khoảng ngày đặt hàng
[filterFrom, filterTo].forEach((input) => input.addEventListener('change', () => {
    if (filterFrom.value && filterTo.value && filterFrom.value > filterTo.value) {
        showToast('Ngày bắt đầu phải trước ngày kết thúc', 'error');
        return;
    }
    load(1);
}));

if (!Auth.isLoggedIn()) {
    Auth.requireLogin(pageUrl('orders.html'));
} else {
    load();
}
