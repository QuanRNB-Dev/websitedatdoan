/* =========================================================
   Trang quản trị: quản lý tài khoản khách hàng và nhân viên
   ========================================================= */

const tableBody = document.getElementById('customerTableBody');
const pagination = document.getElementById('pagination');
const filterForm = document.getElementById('filterForm');
const filterKeyword = document.getElementById('filterKeyword');
const filterRole = document.getElementById('filterRole');
const resetFilter = document.getElementById('resetFilter');

const ROLE_LABELS = { customer: 'Khách hàng', staff: 'Nhân viên', admin: 'Quản trị viên' };
let currentPage = 1;

// Tải danh sách tài khoản theo trang và vẽ bảng.
async function load(page = 1) {
    currentPage = page;
    tableBody.innerHTML = '<tr><td colspan="7" class="loading-text">Đang tải...</td></tr>';

    const params = new URLSearchParams({ page: String(page), limit: '20' });
    if (filterKeyword.value.trim()) params.set('q', filterKeyword.value.trim());
    if (filterRole.value) params.set('role', filterRole.value);

    try {
        const result = await Api.get('/admin/customers?' + params.toString());

        if (!result.data.length) {
            tableBody.innerHTML = '<tr><td colspan="7" class="empty-state">Không tìm thấy tài khoản.</td></tr>';
            pagination.innerHTML = '';
            return;
        }

        tableBody.innerHTML = result.data.map((user) => `
            <tr>
              <td><strong>${escapeHtml(user.fullName)}</strong><br />
                  <span class="text-muted" style="font-size:12.5px">
                    Tham gia ${new Date(user.createdAt).toLocaleDateString('vi-VN')}</span></td>
              <td>${escapeHtml(user.email)}<br />
                  <span class="text-muted" style="font-size:13px">${escapeHtml(user.phone)}</span></td>
              <td>
                <select data-role="${user.id}" style="padding:7px 11px; border:2px solid var(--line);
                        border-radius:9px; font-family:inherit; font-size:13.5px">
                  ${Object.entries(ROLE_LABELS).map(([value, label]) =>
                    `<option value="${value}" ${user.role === value ? 'selected' : ''}>${label}</option>`).join('')}
                </select>
              </td>
              <td class="num">${user.orderCount}</td>
              <td class="num">${formatPrice(user.totalSpent)}</td>
              <td><span class="badge ${user.status === 'active' ? 'badge-completed' : 'badge-cancelled'}">
                  ${user.status === 'active' ? 'Hoạt động' : 'Đã khóa'}</span></td>
              <td>
                <button type="button" class="btn btn-ghost btn-sm" data-toggle="${user.id}"
                        data-status="${user.status}" data-name="${escapeHtml(user.fullName)}"
                        ${user.role === 'admin' ? 'disabled' : ''}>
                  ${user.status === 'active' ? 'Khóa' : 'Mở khóa'}
                </button>
              </td>
            </tr>`).join('');

        bindActions();
        renderPagination(pagination, result.pagination, (next) => load(next));
    } catch (error) {
        tableBody.innerHTML = `<tr><td colspan="7" class="empty-state">${escapeHtml(error.message)}</td></tr>`;
    }
}

// Gắn sự kiện đổi vai trò, khóa/mở khóa cho từng dòng.
function bindActions() {
    tableBody.querySelectorAll('select[data-role]').forEach((select) => {
        const previous = select.value;
        select.addEventListener('change', async () => {
            try {
                await Api.patch(`/admin/customers/${select.dataset.role}/role`, { role: select.value });
                showToast('Đã cập nhật vai trò', 'success');
                load(currentPage);
            } catch (error) {
                showToast(error.message, 'error');
                select.value = previous;
            }
        });
    });

    tableBody.querySelectorAll('button[data-toggle]').forEach((button) => {
        button.addEventListener('click', async () => {
            const lock = button.dataset.status === 'active';
            const confirmed = await confirmDialog({
                title: lock ? 'Khóa tài khoản?' : 'Mở khóa tài khoản?',
                message: lock
                    ? `Tài khoản "${button.dataset.name}" sẽ không thể đăng nhập cho đến khi được mở khóa.`
                    : `Tài khoản "${button.dataset.name}" sẽ đăng nhập được trở lại.`,
                confirmText: lock ? 'Khóa' : 'Mở khóa',
                danger: lock
            });
            if (!confirmed) return;

            try {
                const result = await Api.patch(`/admin/customers/${button.dataset.toggle}/status`,
                    { status: lock ? 'locked' : 'active' });
                showToast(result.message, 'success');
                load(currentPage);
            } catch (error) {
                showToast(error.message, 'error');
            }
        });
    });
}

filterForm.addEventListener('submit', (event) => { event.preventDefault(); load(1); });
resetFilter.addEventListener('click', () => {
    filterKeyword.value = '';
    filterRole.value = '';
    load(1);
});

(async function init() {
    if (!await requireRole('admin')) return;
    load();
})();
