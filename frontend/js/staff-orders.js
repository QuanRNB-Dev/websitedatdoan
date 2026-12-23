/* =========================================================
   Trang nhân viên: tiếp nhận, xác nhận và cập nhật đơn hàng
   Các phần trong thư mục js/staff-orders/ (nạp trước file này):
   - order-summary.js
   - order-table.js
   - order-modal.js
   ========================================================= */

const tableBody = document.getElementById('orderTableBody');
const pagination = document.getElementById('pagination');
const summaryGrid = document.getElementById('summaryGrid');
const filterForm = document.getElementById('filterForm');
const filterKeyword = document.getElementById('filterKeyword');
const filterStatus = document.getElementById('filterStatus');
const resetFilter = document.getElementById('resetFilter');
const refreshButton = document.getElementById('refreshButton');

let currentPage = 1;

// Tải lại thống kê và bảng đơn hàng.
function refresh() {
    loadSummary();
    loadOrders(currentPage);
}

filterForm.addEventListener('submit', (event) => {
    event.preventDefault();
    loadOrders(1);
});

resetFilter.addEventListener('click', () => {
    filterKeyword.value = '';
    filterStatus.value = '';
    loadOrders(1);
});

refreshButton.addEventListener('click', refresh);

// Đổi khoảng thời gian: cập nhật cả thống kê và danh sách đơn
rangePreset.addEventListener('change', () => { applyPreset(); currentPage = 1; refresh(); });
[fromDate, toDate].forEach((input) => input.addEventListener('change', () => {
    rangePreset.value = 'custom';
    currentPage = 1;
    refresh();
}));

(async function init() {
    if (!await requireRole('staff', 'admin')) return;
    refresh();
})();
