/* =========================================================
   Trang chi tiết đơn hàng của khách: theo dõi, hủy, đánh giá
   ========================================================= */

const detailContainer = document.getElementById('orderDetail');
const orderId = Number(new URLSearchParams(window.location.search).get('id'));

const STEPS = [
    { key: 'pending', label: 'Chờ xác nhận' },
    { key: 'preparing', label: 'Đang chế biến' },
    { key: 'delivering', label: 'Đang giao' },
    { key: 'completed', label: 'Hoàn thành' }
];

let reviewedProducts = new Set();

function renderSteps(status) {
    if (status === 'cancelled') {
        return '<div class="status-steps"><div class="status-step cancelled">Đơn hàng đã bị hủy</div></div>';
    }
    const currentIndex = STEPS.findIndex((s) => s.key === status);
    return `<div class="status-steps">${STEPS.map((step, index) => {
        let css = '';
        if (index < currentIndex) css = 'done';
        else if (index === currentIndex) css = 'current';
        return `<div class="status-step ${css}">${step.label}</div>`;
    }).join('')}</div>`;
}

function render(order) {
    document.getElementById('breadcrumbCurrent').textContent = order.orderCode;
    document.title = `McDonald's - Đơn ${order.orderCode}`;

    const canCancel = ['pending', 'preparing'].includes(order.status);
    const canConfirm = order.status === 'delivering';
    const canReview = order.status === 'completed';

    const items = order.items.map((item) => {
        const reviewButton = canReview && item.productId && !reviewedProducts.has(item.productId)
            ? `<button type="button" class="btn btn-outline btn-sm" data-review="${item.productId}"
                       data-name="${escapeHtml(item.name)}">Đánh giá</button>`
            : (canReview && reviewedProducts.has(item.productId)
                ? '<span class="badge badge-completed">Đã đánh giá</span>' : '');

        return `
        <tr>
          <td>
            <div style="display:flex; align-items:center; gap:12px">
              <img src="${escapeHtml(item.imageUrl || '/assets/images/products/_placeholder.svg')}"
                   alt="" width="52" height="52" style="border-radius:11px; object-fit:cover; background:#fff6ea"
                   onerror="this.src='/assets/images/products/_placeholder.svg'" />
              <span><span style="font-weight:700">${escapeHtml(item.name)}</span>
                ${item.optionsText ? `<br /><span class="text-muted" style="font-size:12.5px">${escapeHtml(item.optionsText)}</span>` : ''}</span>
            </div>
          </td>
          <td class="num">${formatPrice(item.unitPrice)}</td>
          <td class="num">× ${item.quantity}</td>
          <td class="num" style="font-weight:800">${formatPrice(item.lineTotal)}</td>
          <td>${reviewButton}</td>
        </tr>`;
    }).join('');

    const history = order.history.map((entry) => `
        <div style="display:flex; gap:12px; padding:10px 0; border-bottom:1px solid var(--line)">
          <span class="badge badge-${entry.status}">${escapeHtml(entry.statusLabel)}</span>
          <div style="flex:1">
            <p style="font-size:14px">${escapeHtml(entry.note || '')}</p>
            <p class="text-muted" style="font-size:13px">
              ${new Date(entry.createdAt).toLocaleString('vi-VN')}
              ${entry.changedBy ? '· ' + escapeHtml(entry.changedBy) : ''}
            </p>
          </div>
        </div>`).join('');

    const methods = { cod: 'Tiền mặt khi nhận hàng (COD)', ewallet: 'ZaloPay', card: 'Thẻ ATM/Credit' };
    const paymentStatuses = { unpaid: 'Chưa thanh toán', paid: 'Đã thanh toán', failed: 'Thanh toán thất bại' };

    detailContainer.innerHTML = `
      <div class="flex-between" style="margin-bottom:8px">
        <div>
          <h1 class="page-title mb-0">Đơn hàng ${escapeHtml(order.orderCode)}</h1>
          <p class="page-subtitle mb-0">Đặt lúc ${new Date(order.createdAt).toLocaleString('vi-VN')}</p>
        </div>
        <span class="badge badge-${order.status}" style="font-size:14px; padding:8px 18px">
          ${escapeHtml(order.statusLabel)}
        </span>
      </div>

      ${renderSteps(order.status)}
      ${order.cancelReason ? `<p class="text-muted" style="margin-top:10px"><strong>Lý do hủy:</strong> ${escapeHtml(order.cancelReason)}</p>` : ''}

      <div style="display:grid; grid-template-columns: 1fr minmax(290px, 340px); gap:22px; align-items:start" class="mt-24">
        <div>
          <div class="card">
            <h2 class="card-title"><i class="fa-solid fa-bowl-food"></i> Món đã đặt</h2>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Món ăn</th><th class="num">Đơn giá</th><th class="num">SL</th>
                           <th class="num">Thành tiền</th><th></th></tr></thead>
                <tbody>${items}</tbody>
              </table>
            </div>
          </div>

          <div class="card">
            <h2 class="card-title"><i class="fa-solid fa-clock-rotate-left"></i> Lịch sử trạng thái</h2>
            ${history || '<p class="text-muted">Chưa có lịch sử.</p>'}
          </div>
        </div>

        <div>
          <div class="card">
            <h2 class="card-title"><i class="fa-solid fa-truck"></i> Giao hàng</h2>
            <p><strong>${escapeHtml(order.receiverName)}</strong></p>
            <p class="text-muted">${escapeHtml(order.receiverPhone)}</p>
            <p class="text-muted" style="margin-top:7px">${escapeHtml(order.deliveryAddress)}</p>
            ${order.note ? `<p class="text-muted" style="margin-top:10px"><strong>Ghi chú:</strong> ${escapeHtml(order.note)}</p>` : ''}
          </div>

          <div class="card">
            <h2 class="card-title"><i class="fa-solid fa-receipt"></i> Thanh toán</h2>
            <p class="text-muted">${escapeHtml(methods[order.paymentMethod] || order.paymentMethod)}</p>
            <p style="margin:7px 0 14px">
              <span class="badge badge-${order.paymentStatus === 'paid' ? 'paid' : order.paymentStatus === 'failed' ? 'failed' : 'unpaid'}">
                ${escapeHtml(paymentStatuses[order.paymentStatus] || order.paymentStatus)}
              </span>
            </p>
            ${order.payment && order.payment.transaction_ref
                ? `<p class="text-muted" style="font-size:13.5px">Mã giao dịch: ${escapeHtml(order.payment.transaction_ref)}</p>` : ''}

            <div class="summary-row"><span>Tạm tính</span><span>${formatPrice(order.subtotal)}</span></div>
            <div class="summary-row"><span>Phí giao hàng</span><span>${formatPrice(order.deliveryFee)}</span></div>
            ${order.discount > 0 ? `<div class="summary-row discount">
                <span>Giảm giá ${order.promotionCode ? '(' + escapeHtml(order.promotionCode) + ')' : ''}</span>
                <span>−${formatPrice(order.discount)}</span></div>` : ''}
            <div class="summary-total"><span>Tổng cộng</span><span>${formatPrice(order.total)}</span></div>
          </div>

          ${canCancel ? `<button type="button" class="btn btn-danger btn-block" id="cancelButton">
              <i class="fa-solid fa-xmark"></i> Hủy đơn hàng</button>` : ''}
          ${canConfirm ? `<button type="button" class="btn btn-primary btn-block" id="confirmButton">
              <i class="fa-solid fa-check"></i> Tôi đã nhận được hàng</button>` : ''}
          ${order.paymentMethod !== 'cod' && order.paymentStatus !== 'paid' && order.status !== 'cancelled'
            ? `<a href="${pageUrl(`order-success.html?id=${order.id}`)}" class="btn btn-outline btn-block mt-16">
                 Thanh toán đơn hàng</a>` : ''}
          <a href="${pageUrl(`orders.html`)}" class="btn btn-ghost btn-block mt-16">Về danh sách đơn hàng</a>
        </div>
      </div>`;

    bindActions(order);
}

function bindActions(order) {
    const cancelButton = document.getElementById('cancelButton');
    if (cancelButton) {
        cancelButton.addEventListener('click', async () => {
            const result = await confirmDialog({
                title: 'Hủy đơn hàng?',
                message: `Bạn có chắc muốn hủy đơn ${order.orderCode}? Thao tác này không thể hoàn tác.`,
                confirmText: 'Hủy đơn', cancelText: 'Không',
                danger: true, requireReason: true, reasonLabel: 'Lý do hủy'
            });
            if (!result) return;

            try {
                await Api.patch(`/orders/${order.id}/cancel`, { reason: result.reason });
                showToast('Đã hủy đơn hàng', 'success');
                load();
            } catch (error) {
                showToast(error.message, 'error');
            }
        });
    }

    const confirmButton = document.getElementById('confirmButton');
    if (confirmButton) {
        confirmButton.addEventListener('click', async () => {
            const confirmed = await confirmDialog({
                title: 'Xác nhận đã nhận hàng?',
                message: 'Đơn hàng sẽ chuyển sang trạng thái Hoàn thành.',
                confirmText: 'Đã nhận hàng'
            });
            if (!confirmed) return;

            try {
                await Api.patch(`/orders/${order.id}/received`, {});
                showToast('Cảm ơn bạn đã xác nhận!', 'success');
                load();
            } catch (error) {
                showToast(error.message, 'error');
            }
        });
    }

    detailContainer.querySelectorAll('button[data-review]').forEach((button) => {
        button.addEventListener('click', () => openReviewDialog(
            Number(button.dataset.review), button.dataset.name, order.id));
    });
}

function openReviewDialog(productId, productName, orderIdValue) {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
        <div class="modal" role="dialog" aria-modal="true">
            <h3>Đánh giá món ăn</h3>
            <p class="modal-desc">${escapeHtml(productName)}</p>
            <div class="field">
                <label>Số sao</label>
                <div class="star-input" id="starInput">
                    ${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-value="${n}">★</button>`).join('')}
                </div>
            </div>
            <div class="field">
                <label for="reviewComment">Nhận xét (không bắt buộc)</label>
                <textarea id="reviewComment" placeholder="Chia sẻ cảm nhận của bạn..."></textarea>
            </div>
            <p class="form-error" id="reviewError"></p>
            <div class="modal-actions">
                <button type="button" class="btn btn-ghost" data-action="cancel">Hủy</button>
                <button type="button" class="btn btn-primary" data-action="submit">Gửi đánh giá</button>
            </div>
        </div>`;

    document.body.appendChild(backdrop);

    let rating = 0;
    const starButtons = backdrop.querySelectorAll('#starInput button');
    starButtons.forEach((button) => {
        button.addEventListener('click', () => {
            rating = Number(button.dataset.value);
            starButtons.forEach((b) => b.classList.toggle('on', Number(b.dataset.value) <= rating));
        });
    });

    backdrop.addEventListener('click', async (event) => {
        if (event.target === backdrop || event.target.dataset.action === 'cancel') {
            backdrop.remove();
            return;
        }
        if (event.target.dataset.action !== 'submit') return;

        const errorEl = backdrop.querySelector('#reviewError');
        if (rating < 1) {
            errorEl.textContent = 'Vui lòng chọn số sao.';
            return;
        }

        const button = event.target;
        setLoading(button, true, 'Đang gửi...');
        try {
            await Api.post('/account/reviews', {
                productId, orderId: orderIdValue, rating,
                comment: backdrop.querySelector('#reviewComment').value.trim()
            });
            backdrop.remove();
            showToast('Cảm ơn bạn đã đánh giá!', 'success');
            load();
        } catch (error) {
            errorEl.textContent = error.message;
            setLoading(button, false);
        }
    });
}

async function load() {
    if (!Number.isInteger(orderId) || orderId <= 0) {
        detailContainer.innerHTML = `<div class="card"><div class="empty-state">
            <i class="fa-solid fa-triangle-exclamation"></i>Thiếu mã đơn hàng.</div></div>`;
        return;
    }
    if (!Auth.isLoggedIn()) {
        Auth.requireLogin(pageUrl(`order-detail.html?id=${orderId}`));
        return;
    }

    detailContainer.innerHTML = '<p class="loading-text">Đang tải chi tiết đơn hàng...</p>';
    try {
        const result = await Api.get('/orders/' + orderId);

        // Lấy danh sách món đã đánh giá để không hiện nút hai lần
        try {
            const reviews = await Api.get('/account/reviews?orderId=' + orderId);
            reviewedProducts = new Set(reviews.data.map((r) => r.product_id));
        } catch {
            reviewedProducts = new Set();
        }

        render(result.data);
    } catch (error) {
        detailContainer.innerHTML = `<div class="card"><div class="empty-state">
            <i class="fa-solid fa-triangle-exclamation"></i>${escapeHtml(error.message)}
            <a href="${pageUrl(`orders.html`)}" class="btn btn-primary">Về danh sách đơn hàng</a></div></div>`;
    }
}

load();
