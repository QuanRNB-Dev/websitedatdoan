/* =========================================================
   Xử lý đơn hàng: hộp thoại chi tiết đơn
   ========================================================= */

const orderModal = document.getElementById('orderModal');
const modalContent = document.getElementById('modalContent');

// Mở hộp thoại chi tiết đơn và tải dữ liệu.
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

        // Nhật ký xử lý: ai đổi trạng thái, lúc nào, ghi chú gì (chỉ ghi thêm, không sửa/xóa)
        const roleLabels = { customer: 'Khách hàng', staff: 'Nhân viên', admin: 'Quản trị viên' };
        // Hiển thị người đã đổi trạng thái.
        const actor = (entry) => entry.changedById
            ? `<strong>${escapeHtml(entry.changedBy || 'Tài khoản đã xóa')}</strong>
               <span class="text-muted">#${entry.changedById} · ${escapeHtml(roleLabels[entry.changedByRole] || '')}</span>`
            : '<span class="text-muted">Hệ thống</span>';
        const history = `
            <div class="table-wrap">
              <table class="data-table" style="font-size:13.5px">
                <thead><tr><th>Thời gian</th><th>Trạng thái</th><th>Người thực hiện</th><th>Ghi chú</th></tr></thead>
                <tbody>${order.history.map((entry) => `
                  <tr>
                    <td class="nowrap">${new Date(entry.createdAt).toLocaleString('vi-VN')}</td>
                    <td><span class="badge badge-${entry.status}">${escapeHtml(entry.statusLabel)}</span></td>
                    <td>${actor(entry)}</td>
                    <td>${entry.note ? escapeHtml(entry.note) : '<span class="text-muted">—</span>'}</td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>`;

        const methods = { cod: 'Khi nhận hàng (COD)', ewallet: 'ZaloPay', card: 'VNPay' };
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

            <h4 style="font-size:15px; margin:16px 0 6px">Nhật ký xử lý đơn</h4>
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
                if (await advanceOrder(order.id)) {
                    closeModal();
                    refresh();
                } else {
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

// Đóng hộp thoại chi tiết đơn.
function closeModal() {
    orderModal.hidden = true;
}

orderModal.addEventListener('click', (event) => {
    if (event.target === orderModal) closeModal();
});
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !orderModal.hidden) closeModal();
});
