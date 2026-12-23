/* =========================================================
   Trang đặt hàng: hóa đơn tạm tính
   ========================================================= */

// Phần hóa đơn tạm tính: vẽ lại riêng được khi giá thay đổi mà không mất thông tin đã nhập
function renderSummary() {
    const items = cartData.items.map((item) => `
        <div class="flex-between" style="padding:9px 0; border-bottom:1px solid var(--line); gap:10px">
            <span style="flex:1; min-width:0">${escapeHtml(item.name)} <span class="text-muted">× ${item.quantity}</span>
              ${item.optionsText ? `<br /><span class="text-muted" style="font-size:12.5px">${escapeHtml(item.optionsText)}</span>` : ''}
            </span>
            <span style="font-weight:700; white-space:nowrap">${formatPrice(item.lineTotal)}</span>
        </div>`).join('');

    document.getElementById('orderSummary').innerHTML = `
          <div style="margin-bottom:14px">${items}</div>
          <div class="summary-row"><span>Tạm tính</span><span>${formatPrice(cartData.subtotal)}</span></div>
          <div class="summary-row"><span>Phí giao hàng</span><span>${formatPrice(cartData.deliveryFee)}</span></div>
          <div class="summary-row discount">
            <span>Giảm giá ${cartData.promotion ? '(' + escapeHtml(cartData.promotion.code) + ')' : ''}</span>
            <span>${cartData.discount > 0 ? '−' : ''}${formatPrice(cartData.discount)}</span>
          </div>
          <div class="summary-total"><span>Tổng thanh toán</span><span>${formatPrice(cartData.total)}</span></div>`;
}

// Tải lại giỏ và cập nhật phần tóm tắt tiền của đơn.
async function refreshSummary() {
    try {
        cartData = await Cart.get(promotionCode || undefined);
        if (promotionCode && cartData.promotionError) {
            sessionStorage.removeItem('mcd_promo');
            promotionCode = '';
            cartData = await Cart.get();
        }
        renderSummary();
    } catch (error) {
        showToast(error.message, 'error');
    }
}
