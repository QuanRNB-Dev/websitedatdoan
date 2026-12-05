/* =========================================================
   Trang nhân viên: tiếp nhận, xác nhận và cập nhật đơn hàng
   ========================================================= */

const tableBody = document.getElementById('orderTableBody');
const pagination = document.getElementById('pagination');
const summaryGrid = document.getElementById('summaryGrid');
const filterForm = document.getElementById('filterForm');
const filterKeyword = document.getElementById('filterKeyword');
const filterStatus = document.getElementById('filterStatus');
const resetFilter = document.getElementById('resetFilter');
const refreshButton = document.getElementById('refreshButton');
const orderModal = document.getElementById('orderModal');
const modalContent = document.getElementById('modalContent');

const NEXT_ACTION = {
    pending: 'Xác nhận đơn',
    preparing: 'Hoàn tất chế biến',
    delivering: 'Bàn giao giao hàng'
};

const SUMMARY_LABELS = {
    pending: 'Chờ xác nhận',
    preparing: 'Đang chế biến',
    delivering: 'Đang giao',
    completed: 'Hoàn thành',
    cancelled: 'Đã hủy'
};

let currentPage = 1;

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

async function loadOrders(page = 1) {
    currentPage = page;
    tableBody.innerHTML = '<tr><td colspan="7" class="loading-text">Đang tải đơn hàng...</td></tr>';

    const params = new URLSearchParams({ page: String(page), limit: '15' });
    if (filterKeyword.value.trim()) params.set('q', filterKeyword.value.trim());
    if (filterStatus.value) params.set('status', filterStatus.value);

    try {
        const result = await Api.get('/staff/orders?' + params.toString());

        if (!result.data.length) {
            tableBody.innerHTML = '<tr><td colspan="7" class="empty-state">Không tìm thấy đơn hàng.</td></tr>';
            pagination.innerHTML = '';
            return;
        }

        const paymentLabels = { cod: 'COD', ewallet: 'ZaloPay', card: 'Thẻ ATM/Credit' };
        const paymentStatus = { unpaid: 'Chưa TT', paid: 'Đã TT', failed: 'TT lỗi' };

        tableBody.innerHTML = result.data.map((order) => {
            const canAdvance = !!NEXT_ACTION[order.status];
            const canCancel = ['pending', 'preparing'].includes(order.status);

            return `
            <tr>
              <td><strong>${escapeHtml(order.orderCode)}</strong><br />
                  <span class="text-muted" style="font-size:13px">${order.itemCount} món</span></td>
              <td>${escapeHtml(order.receiverName)}<br />
                  <span class="text-muted" style="font-size:13px">${escapeHtml(order.receiverPhone)}</span></td>
              <td class="nowrap">${new Date(order.createdAt).toLocaleString('vi-VN')}</td>
              <td class="num"><strong>${formatPrice(order.total)}</strong></td>
              <td>${escapeHtml(paymentLabels[order.paymentMethod] || order.paymentMethod)}<br />
                  <span class="badge ${order.paymentStatus === 'paid' ? 'badge-paid' : 'badge-unpaid'}"
                        style="font-size:11.5px">${escapeHtml(paymentStatus[order.paymentStatus])}</span></td>
              <td><span class="badge badge-${order.status}">${escapeHtml(order.statusLabel)}</span></td>
              <td>
                <div class="actions">
                  <button type="button" class="btn btn-ghost btn-sm" data-view="${order.id}">Xem</button>
                  ${canAdvance ? `<button type="button" class="btn btn-primary btn-sm"
                        data-advance="${order.id}">${NEXT_ACTION[order.status]}</button>` : ''}
                  ${canCancel ? `<button type="button" class="btn btn-ghost btn-sm" data-cancel="${order.id}"
                        data-code="${escapeHtml(order.orderCode)}" style="color:var(--danger)">Hủy</button>` : ''}
                </div>
              </td>
            </tr>`;
        }).join('');

        bindRowActions();
        renderPagination(pagination, result.pagination, (next) => loadOrders(next));
    } catch (error) {
        tableBody.innerHTML = `<tr><td colspan="7" class="empty-state">${escapeHtml(error.message)}</td></tr>`;
    }
}

function bindRowActions() {
    tableBody.querySelectorAll('button[data-view]').forEach((button) => {
        button.addEventListener('click', () => openOrderModal(Number(button.dataset.view)));
    });

    tableBody.querySelectorAll('button[data-advance]').forEach((button) => {
        button.addEventListener('click', async () => {
            setLoading(button, true, 'Đang xử lý...');
            try {
                const result = await Api.patch(`/staff/orders/${button.dataset.advance}/advance`, {});
                showToast(result.message, 'success');
                refresh();
            } catch (error) {
                showToast(error.message, 'error');
                setLoading(button, false);
            }
        });
    });

    tableBody.querySelectorAll('button[data-cancel]').forEach((button) => {
        button.addEventListener('click', async () => {
            const result = await confirmDialog({
                title: 'Hủy đơn hàng?',
                message: `Đơn ${button.dataset.code} sẽ bị hủy và khách hàng được thông báo kèm lý do.`,
                confirmText: 'Hủy đơn', cancelText: 'Không',
                danger: true, requireReason: true, reasonLabel: 'Lý do hủy'
            });
            if (!result) return;

            try {
                await Api.patch(`/staff/orders/${button.dataset.cancel}/cancel`, { reason: result.reason });
                showToast('Đã hủy đơn hàng', 'success');
                refresh();
            } catch (error) {
                showToast(error.message, 'error');
            }
        });
    });
}

async function openOrderModal(id) {
    modalContent.innerHTML = '<p class="loading-text">Đang tải chi tiết đơn hàng...</p>';
    orderModal.hidden = false;

    try {
        const result = await Api.get('/staff/orders/' + id);
        const order = result.data;

        const items = order.items.map((item) => `
            <div class="flex-between" style="padding:8px 0; border-bottom:1px solid var(--line)">
                <span>${escapeHtml(item.name)} <span class="text-muted">× ${item.quantity}</span>
                    ${item.optionsText ? `<br /><span class="text-muted" style="font-size:12.5px">${escapeHtml(item.optionsText)}</span>` : ''}</span>
                <span style="font-weight:700">${formatPrice(item.lineTotal)}</span>
            </div>`).join('');

        const history = order.history.map((entry) => `
            <p style="font-size:13.5px; margin-bottom:6px">
                <span class="badge badge-${entry.status}">${escapeHtml(entry.statusLabel)}</span>
                <span class="text-muted">${new Date(entry.createdAt).toLocaleString('vi-VN')}
                ${entry.changedBy ? '· ' + escapeHtml(entry.changedBy) : ''}</span>
                ${entry.note ? '<br />' + escapeHtml(entry.note) : ''}
            </p>`).join('');

        const methods = { cod: 'Khi nhận hàng (COD)', ewallet: 'ZaloPay', card: 'Thẻ ATM/Credit' };
        const paymentStatuses = { unpaid: 'Chưa thanh toán', paid: 'Đã thanh toán', failed: 'Thanh toán thất bại' };

        modalContent.innerHTML = `
            <div class="flex-between" style="margin-bottom:12px">
              <h3 id="modalTitle">Đơn ${escapeHtml(order.orderCode)}</h3>
              <span class="badge badge-${order.status}">${escapeHtml(order.statusLabel)}</span>
            </div>

            <h4 style="font-size:15px; margin:14px 0 6px">Khách hàng</h4>
            <p>${escapeHtml(order.customer.name)} · ${escapeHtml(order.customer.phone)}</p>
            <p class="text-muted" style="font-size:13.5px">${escapeHtml(order.customer.email)}</p>

            <h4 style="font-size:15px; margin:14px 0 6px">Giao hàng</h4>
            <p>${escapeHtml(order.receiverName)} · ${escapeHtml(order.receiverPhone)}</p>
            <p class="text-muted">${escapeHtml(order.deliveryAddress)}</p>
            ${order.note ? `<p class="text-muted" style="margin-top:6px"><strong>Ghi chú:</strong> ${escapeHtml(order.note)}</p>` : ''}

            <h4 style="font-size:15px; margin:16px 0 6px">Món đã đặt</h4>
            ${items}
            <div class="summary-row"><span>Tạm tính</span><span>${formatPrice(order.subtotal)}</span></div>
            <div class="summary-row"><span>Phí giao hàng</span><span>${formatPrice(order.deliveryFee)}</span></div>
            ${order.discount > 0 ? `<div class="summary-row discount"><span>Giảm giá
                ${order.promotionCode ? '(' + escapeHtml(order.promotionCode) + ')' : ''}</span>
                <span>−${formatPrice(order.discount)}</span></div>` : ''}
            <div class="summary-total"><span>Tổng cộng</span><span>${formatPrice(order.total)}</span></div>

            <h4 style="font-size:15px; margin:16px 0 6px">Thanh toán</h4>
            <p>${escapeHtml(methods[order.paymentMethod] || order.paymentMethod)} ·
               <span class="badge ${order.paymentStatus === 'paid' ? 'badge-paid' : 'badge-unpaid'}">
                 ${escapeHtml(paymentStatuses[order.paymentStatus] || order.paymentStatus)}</span></p>
            ${order.payment && order.payment.transaction_ref
                ? `<p class="text-muted" style="font-size:13.5px">Mã giao dịch: ${escapeHtml(order.payment.transaction_ref)}</p>` : ''}

            <h4 style="font-size:15px; margin:16px 0 6px">Lịch sử trạng thái</h4>
            ${history}

            <div class="modal-actions">
              <button type="button" class="btn btn-ghost" id="closeModal">Đóng</button>
              ${NEXT_ACTION[order.status] ? `<button type="button" class="btn btn-primary"
                    id="modalAdvance" data-id="${order.id}">${NEXT_ACTION[order.status]}</button>` : ''}
            </div>`;

        document.getElementById('closeModal').addEventListener('click', closeModal);

        const advanceButton = document.getElementById('modalAdvance');
        if (advanceButton) {
            advanceButton.addEventListener('click', async () => {
                setLoading(advanceButton, true, 'Đang xử lý...');
                try {
                    const response = await Api.patch(`/staff/orders/${order.id}/advance`, {});
                    showToast(response.message, 'success');
                    closeModal();
                    refresh();
                } catch (error) {
                    showToast(error.message, 'error');
                    setLoading(advanceButton, false);
                }
            });
        }
    } catch (error) {
        modalContent.innerHTML = `<div class="empty-state">${escapeHtml(error.message)}</div>
            <div class="modal-actions"><button type="button" class="btn btn-ghost" id="closeModal">Đóng</button></div>`;
        document.getElementById('closeModal').addEventListener('click', closeModal);
    }
}

function closeModal() {
    orderModal.hidden = true;
}

orderModal.addEventListener('click', (event) => {
    if (event.target === orderModal) closeModal();
});
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !orderModal.hidden) closeModal();
});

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

(async function init() {
    if (!await requireRole('staff', 'admin')) return;
    refresh();
})();
