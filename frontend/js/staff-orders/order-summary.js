/* =========================================================
   Xử lý đơn hàng: thống kê theo khoảng thời gian
   ========================================================= */

const rangePreset = document.getElementById('rangePreset');
const fromDate = document.getElementById('fromDate');
const toDate = document.getElementById('toDate');

// Ngày theo giờ máy, dạng YYYY-MM-DD
const toInputDate = (d) => d.toLocaleDateString('sv-SE');

// Đặt ngày bắt đầu/kết thúc theo mốc chọn sẵn (hôm nay, 7 ngày...).
function applyPreset() {
    const today = new Date();
    const start = new Date(today);
    const preset = rangePreset.value;
    if (preset === 'custom') return;
    if (preset === '') { fromDate.value = ''; toDate.value = ''; return; }
    if (preset === 'month') start.setDate(1);
    else if (preset !== 'today') start.setDate(today.getDate() - Number(preset) + 1);
    fromDate.value = toInputDate(start);
    toDate.value = toInputDate(today);
}

// Thêm from/to vào tham số gửi lên (dùng chung cho thống kê và danh sách đơn)
function addRangeParams(params) {
    if (fromDate.value) params.set('from', fromDate.value + ' 00:00:00');
    if (toDate.value) params.set('to', toDate.value + ' 23:59:59');
    return params;
}

const SUMMARY_LABELS = {
    pending: 'Chờ xác nhận',
    preparing: 'Đang chế biến',
    delivering: 'Đang giao',
    completed: 'Hoàn thành',
    cancelled: 'Đã hủy'
};

// Tải số đơn theo trạng thái và doanh thu.
async function loadSummary() {
    try {
        const result = await Api.get('/staff/orders/summary?' + addRangeParams(new URLSearchParams()));
        summaryGrid.innerHTML = `
            <div class="stat-card"><p class="label">Tổng đơn</p>
                <p class="value">${result.data.orderCount || 0}</p></div>
            <div class="stat-card"><p class="label">Doanh thu (đơn hoàn thành)</p>
                <p class="value brand">${formatPrice(result.data.revenue || 0)}</p></div>` +
            Object.entries(SUMMARY_LABELS).map(([key, label]) => `
            <div class="stat-card">
                <p class="label">${label}</p>
                <p class="value ${key === 'pending' ? 'brand' : ''}">${result.data[key] || 0}</p>
            </div>`).join('');
    } catch {
        summaryGrid.innerHTML = '';
    }
}
