/* =========================================================
   Xử lý đơn hàng: hộp thoại chi tiết đơn
   ========================================================= */

const orderModal = document.getElementById('orderModal');
const modalContent = document.getElementById('modalContent');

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
