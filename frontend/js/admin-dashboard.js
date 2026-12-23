/* =========================================================
   Trang quản trị: bảng điều khiển và thống kê
   ========================================================= */

const statGrid = document.getElementById('statGrid');
const revenueBody = document.getElementById('revenueBody');
const topProductBody = document.getElementById('topProductBody');
const fromDate = document.getElementById('fromDate');
const toDate = document.getElementById('toDate');

// Tải số liệu thống kê theo khoảng thời gian và hiển thị.
async function load() {
    statGrid.innerHTML = '<p class="loading-text">Đang tải số liệu...</p>';

    const params = new URLSearchParams();
    if (fromDate.value) params.set('from', fromDate.value + ' 00:00:00');
    if (toDate.value) params.set('to', toDate.value + ' 23:59:59');

    try {
        const result = await Api.get('/admin/statistics?' + params.toString());
        const data = result.data;

        statGrid.innerHTML = `
            <div class="stat-card"><p class="label">Doanh thu</p>
                <p class="value brand">${formatPrice(data.revenue)}</p></div>
            <div class="stat-card"><p class="label">Tổng đơn hàng</p>
                <p class="value">${data.orderCount}</p></div>
            <div class="stat-card"><p class="label">Đơn hoàn thành</p>
                <p class="value">${data.completedCount}</p></div>
            <div class="stat-card"><p class="label">Đơn chờ xác nhận</p>
                <p class="value">${data.pendingCount}</p></div>
            <div class="stat-card"><p class="label">Đơn đã hủy</p>
                <p class="value">${data.cancelledCount}</p></div>
            <div class="stat-card"><p class="label">Khách hàng</p>
                <p class="value">${data.customerCount}</p></div>
            <div class="stat-card"><p class="label">Món trong thực đơn</p>
                <p class="value">${data.productCount}</p></div>`;

        revenueBody.innerHTML = data.byDay.length
            ? data.byDay.map((row) => `
                <tr>
                  <td>${new Date(row.day).toLocaleDateString('vi-VN')}</td>
                  <td class="num">${row.orders}</td>
                  <td class="num"><strong>${formatPrice(row.revenue)}</strong></td>
                </tr>`).join('')
            : '<tr><td colspan="3" class="empty-state">Chưa có dữ liệu.</td></tr>';

        topProductBody.innerHTML = data.topProducts.length
            ? data.topProducts.map((row) => `
                <tr>
                  <td>${escapeHtml(row.name)}</td>
                  <td class="num">${row.quantity}</td>
                  <td class="num"><strong>${formatPrice(row.revenue)}</strong></td>
                </tr>`).join('')
            : '<tr><td colspan="3" class="empty-state">Chưa có đơn hàng hoàn thành.</td></tr>';
    } catch (error) {
        statGrid.innerHTML = `<p class="empty-state">${escapeHtml(error.message)}</p>`;
    }
}

document.getElementById('applyRange').addEventListener('click', load);

(async function init() {
    if (!await requireRole('admin')) return;
    load();
})();
