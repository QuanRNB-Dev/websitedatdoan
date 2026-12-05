/* =========================================================
   Trang sau khi đặt hàng: xác nhận và thanh toán (mô phỏng)
   ========================================================= */

const successContent = document.getElementById('successContent');
const orderId = Number(new URLSearchParams(window.location.search).get('id'));

function render(order) {
    const needsPayment = order.paymentMethod !== 'cod' && order.paymentStatus !== 'paid';

    const items = order.items.map((item) => `
        <div class="flex-between" style="padding:9px 0; border-bottom:1px solid var(--line)">
            <span>${escapeHtml(item.name)} <span class="text-muted">× ${item.quantity}</span>
              ${item.optionsText ? `<br /><span class="text-muted" style="font-size:12.5px">${escapeHtml(item.optionsText)}</span>` : ''}</span>
            <span style="font-weight:700">${formatPrice(item.lineTotal)}</span>
        </div>`).join('');

    successContent.innerHTML = `
      <div class="card text-center">
        <div style="font-size:56px; color:var(--ok); margin-bottom:10px">
          <i class="fa-solid fa-circle-check"></i>
        </div>
        <h1 class="page-title">Đặt hàng thành công!</h1>
        <p class="page-subtitle">
          Mã đơn hàng của bạn là <strong style="color:var(--brand)">${escapeHtml(order.orderCode)}</strong>
        </p>
        <p class="text-muted">Cửa hàng sẽ xác nhận đơn và liên hệ với bạn trong thời gian sớm nhất.</p>
      </div>

      ${needsPayment ? `
      <div class="card">
        <h2 class="card-title"><i class="fa-solid fa-credit-card"></i>
          Thanh toán qua ${order.paymentMethod === 'ewallet' ? 'ZaloPay' : 'thẻ ATM/Credit'}</h2>
        <p class="sample-note">
          Đây là bước thanh toán <strong>mô phỏng</strong> phục vụ bài tập. Hệ thống chỉ sinh mã giao dịch
          và cập nhật trạng thái, không có giao dịch tiền thật.
        </p>
        <p class="summary-total"><span>Số tiền cần thanh toán</span><span>${formatPrice(order.total)}</span></p>
        <div style="display:flex; gap:10px; flex-wrap:wrap" class="mt-16">
          <button type="button" class="btn btn-primary" id="paySuccessButton">
            <i class="fa-solid fa-check"></i> Mô phỏng thanh toán thành công
          </button>
          <button type="button" class="btn btn-outline" id="payFailButton">
            Mô phỏng thanh toán thất bại
          </button>
        </div>
      </div>` : ''}

      <div class="card">
        <h2 class="card-title"><i class="fa-solid fa-receipt"></i> Chi tiết đơn hàng</h2>
        <p><strong>Người nhận:</strong> ${escapeHtml(order.receiverName)} · ${escapeHtml(order.receiverPhone)}</p>
        <p class="text-muted" style="margin-bottom:14px">${escapeHtml(order.deliveryAddress)}</p>
        ${items}
        <div class="summary-row"><span>Tạm tính</span><span>${formatPrice(order.subtotal)}</span></div>
        <div class="summary-row"><span>Phí giao hàng</span><span>${formatPrice(order.deliveryFee)}</span></div>
        ${order.discount > 0 ? `<div class="summary-row discount"><span>Giảm giá</span><span>−${formatPrice(order.discount)}</span></div>` : ''}
        <div class="summary-total"><span>Tổng cộng</span><span>${formatPrice(order.total)}</span></div>
      </div>

      <div style="display:flex; gap:10px; flex-wrap:wrap" class="mt-16">
        <a href="${pageUrl(`order-detail.html?id=${order.id}`)}" class="btn btn-primary">Theo dõi đơn hàng</a>
        <a href="${pageUrl(`menu.html`)}" class="btn btn-ghost">Tiếp tục đặt món</a>
      </div>`;

    if (needsPayment) bindPayment(order);
}

function bindPayment(order) {
    async function pay(outcome, button) {
        setLoading(button, true, 'Đang xử lý...');
        try {
            const result = await Api.post(`/payments/${order.id}/simulate`, { outcome });
            showToast(`${result.message} (mã GD: ${result.data.transactionRef})`, 'success');
            load();
        } catch (error) {
            showToast(error.message, 'error');
            setLoading(button, false);
        }
    }

    document.getElementById('paySuccessButton')
        .addEventListener('click', (e) => pay('success', e.currentTarget));
    document.getElementById('payFailButton')
        .addEventListener('click', (e) => pay('fail', e.currentTarget));
}

async function load() {
    if (!Number.isInteger(orderId) || orderId <= 0) {
        successContent.innerHTML = `<div class="card"><div class="empty-state">
            <i class="fa-solid fa-triangle-exclamation"></i>Thiếu mã đơn hàng.
            <a href="${pageUrl(`orders.html`)}" class="btn btn-primary">Xem đơn hàng của tôi</a></div></div>`;
        return;
    }
    if (!Auth.isLoggedIn()) {
        Auth.requireLogin(pageUrl(`order-success.html?id=${orderId}`));
        return;
    }

    try {
        const result = await Api.get('/orders/' + orderId);
        render(result.data);
    } catch (error) {
        successContent.innerHTML = `<div class="card"><div class="empty-state">
            <i class="fa-solid fa-triangle-exclamation"></i>${escapeHtml(error.message)}</div></div>`;
    }
}

load();
