/* =========================================================
   Xử lý đơn hàng: bảng danh sách đơn
   ========================================================= */

const NEXT_ACTION = {
    pending: 'Xác nhận đơn',
    preparing: 'Hoàn tất chế biến',
    delivering: 'Bàn giao giao hàng'
};

async function loadOrders(page = 1) {
    currentPage = page;
    tableBody.innerHTML = '<tr><td colspan="7" class="loading-text">Đang tải đơn hàng...</td></tr>';

    const params = new URLSearchParams({ page: String(page), limit: '15' });
    if (filterKeyword.value.trim()) params.set('q', filterKeyword.value.trim());
    if (filterStatus.value) params.set('status', filterStatus.value);
    addRangeParams(params);

    try {
        const result = await Api.get('/staff/orders?' + params.toString());

        if (!result.data.length) {
            tableBody.innerHTML = '<tr><td colspan="7" class="empty-state">Không tìm thấy đơn hàng.</td></tr>';
            pagination.innerHTML = '';
            return;
        }

        const paymentLabels = { cod: 'COD', ewallet: 'ZaloPay', card: 'VNPay' };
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
