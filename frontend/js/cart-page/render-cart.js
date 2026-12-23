/* =========================================================
   Trang giỏ hàng: hiển thị giỏ hàng
   ========================================================= */

// Hiển thị thông báo giỏ hàng trống.
function renderEmpty() {
    cartSubtitle.textContent = '';
    cartContent.innerHTML = `
        <div class="card">
            <div class="empty-state">
                <i class="fa-solid fa-cart-shopping"></i>
                Giỏ hàng của bạn đang trống.
                <a href="${pageUrl(`menu.html`)}" class="btn btn-primary">Tiếp tục mua sắm</a>
            </div>
        </div>`;
}

// Vẽ bảng món trong giỏ và phần tổng tiền.
function renderCart(cart) {
    if (!cart.items.length) {
        renderEmpty();
        return;
    }

    const maxQuantity = cart.maxQuantity || MAX_ITEM_QUANTITY;
    const hasUnavailable = cart.items.some((i) => !i.isAvailable);
    cartSubtitle.textContent = `Bạn đang có ${cart.itemCount} món trong giỏ hàng.`;

    const rows = cart.items.map((item) => `
        <tr data-id="${item.productId}" data-key="${escapeHtml(item.optionsKey || '')}"
            ${item.isAvailable ? '' : 'style="opacity:.65"'}>
            <td>
                <div style="display:flex; align-items:center; gap:13px">
                    <img src="${escapeHtml(item.imageUrl || '/assets/images/products/_placeholder.svg')}"
                         alt="" width="58" height="58"
                         style="border-radius:12px; object-fit:cover; background:#fff6ea"
                         onerror="this.src='/assets/images/products/_placeholder.svg'" />
                    <div>
                        <a href="${pageUrl(`product.html?slug=${encodeURIComponent(item.slug)}`)}"
                           style="font-weight:800; color:var(--ink)">${escapeHtml(item.name)}</a>
                        ${item.optionsText ? `<br /><span class="text-muted" style="font-size:13px">${escapeHtml(item.optionsText)}</span>` : ''}
                        ${item.isAvailable ? '' : '<br /><span class="badge badge-cancelled">Món ăn này hiện đã hết hàng</span>'}
                    </div>
                </div>
            </td>
            <td class="num">${formatPrice(item.unitPrice)}</td>
            <td>
                <div class="qty-control">
                    <button type="button" data-action="decrease" aria-label="Giảm">−</button>
                    <input type="number" value="${item.quantity}" min="1" max="${maxQuantity}"
                           data-action="input" data-current="${item.quantity}" aria-label="Số lượng" />
                    <button type="button" data-action="increase" aria-label="Tăng">+</button>
                </div>
            </td>
            <td class="num" style="font-weight:800">${formatPrice(item.lineTotal)}</td>
            <td>
                <button type="button" class="btn btn-ghost btn-sm" data-action="remove" aria-label="Xóa món">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </td>
        </tr>`).join('');

    const promoBlock = cart.promotion
        ? `<div class="flex-between" style="background:#dcf5e5; border-radius:12px; padding:12px 16px; margin-bottom:14px">
             <span style="font-weight:700; color:#1f7a45">
               <i class="fa-solid fa-ticket"></i> Đã áp dụng mã ${escapeHtml(cart.promotion.code)}
               <br /><span style="font-weight:600; font-size:13.5px">Được giảm ${formatPrice(cart.promotion.discount)}</span>
             </span>
             <button type="button" class="btn btn-ghost btn-sm" id="removePromo">Gỡ mã</button>
           </div>`
        : `<form id="promoForm" style="display:flex; gap:9px; margin-bottom:8px">
             <input type="text" id="promoInput" placeholder="Nhập mã giảm giá"
                    style="flex:1; padding:11px 15px; border:2px solid var(--line); border-radius:12px;
                           font-family:inherit; font-size:14.5px; outline:none; text-transform:uppercase" />
             <button type="submit" class="btn btn-outline btn-sm" style="white-space:nowrap">Áp dụng</button>
           </form>
           <p class="form-error" id="promoError"></p>
           ${renderVoucherList(cart.subtotal)}`;

    cartContent.innerHTML = `
      <div style="display:grid; grid-template-columns: 1fr minmax(290px, 340px); gap:22px; align-items:start">
        <div class="card">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>Món ăn</th><th class="num">Đơn giá</th><th>Số lượng</th>
                    <th class="num">Thành tiền</th><th></th></tr>
              </thead>
              <tbody id="cartTableBody">${rows}</tbody>
            </table>
          </div>
          <div class="flex-between mt-16">
            <a href="${pageUrl(`menu.html`)}" class="btn btn-ghost btn-sm">
              <i class="fa-solid fa-arrow-left"></i> Tiếp tục chọn món
            </a>
            <button type="button" class="btn btn-ghost btn-sm" id="clearCartButton">
              <i class="fa-solid fa-trash"></i> Xóa toàn bộ
            </button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title"><i class="fa-solid fa-receipt"></i> Tóm tắt đơn hàng</h2>
          ${promoBlock}
          <div class="summary-row"><span>Tạm tính</span><span>${formatPrice(cart.subtotal)}</span></div>
          <div class="summary-row discount"><span>Giảm giá</span><span>${cart.discount > 0 ? '−' : ''}${formatPrice(cart.discount)}</span></div>
          <div class="summary-row"><span>Phí giao hàng</span><span>${formatPrice(cart.deliveryFee)}</span></div>
          <div class="summary-total"><span>Tổng cộng</span><span>${formatPrice(cart.total)}</span></div>
          ${hasUnavailable ? `<p class="form-error" style="margin-top:12px">
              Giỏ hàng có món đã hết hàng. Vui lòng xóa món đó để tiếp tục thanh toán.</p>` : ''}
          <button type="button" class="btn btn-primary btn-block mt-16" id="checkoutButton"
                  ${hasUnavailable ? 'disabled' : ''}>
            Thanh toán <i class="fa-solid fa-arrow-right"></i>
          </button>
        </div>
      </div>`;

    bindCartEvents(cart, maxQuantity);
}
