/* =========================================================
   Xử lý đơn hàng: số đơn theo trạng thái
   ========================================================= */

const SUMMARY_LABELS = {
    pending: 'Chờ xác nhận',
    preparing: 'Đang chế biến',
    delivering: 'Đang giao',
    completed: 'Hoàn thành',
    cancelled: 'Đã hủy'
};

async function loadSummary() {
    try {
        const result = await Api.get('/staff/orders/summary');
        summaryGrid.innerHTML = Object.entries(SUMMARY_LABELS).map(([key, label]) => `
            <div class="stat-card">
                <p class="label">${label}</p>
                <p class="value ${key === 'pending' ? 'brand' : ''}">${result.data[key] || 0}</p>
            </div>`).join('');
    } catch {
        summaryGrid.innerHTML = '';
    }
}
