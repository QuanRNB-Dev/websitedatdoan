/* =========================================================
   Trang giỏ hàng: xem, sửa số lượng, xóa món, nhập mã giảm giá
   ========================================================= */

const cartContent = document.getElementById('cartContent');
const cartSubtitle = document.getElementById('cartSubtitle');

let promotionCode = sessionStorage.getItem('mcd_promo') || '';

function renderEmpty() {
    cartSubtitle.textContent = '';
    cartContent.innerHTML = `
        <div class="card">
            <div class="empty-state">
                <i class="fa-solid fa-cart-shopping"></i>
                Giỏ hàng của bạn đang trống.
                <a href="${pageUrl(`menu.html`)}" class="btn btn-primary">Xem thực đơn</a>
            </div>
        </div>`;
}

function renderCart(cart) {
    if (!cart.items.length) {
        renderEmpty();
        return;
    }

    cartSubtitle.textContent = `Bạn đang có ${cart.itemCount} món trong giỏ hàng.`;

    const rows = cart.items.map((item) => `
        <tr data-id="${item.productId}" ${item.isAvailable ? '' : 'style="opacity:.6"'}>
            <td>
                <div style="display:flex; align-items:center; gap:13px">
                    <img src="${escapeHtml(item.imageUrl || '/assets/images/products/_placeholder.svg')}"
                         alt="" width="58" height="58"
                         style="border-radius:12px; object-fit:cover; background:#fff6ea"
                         onerror="this.src='/assets/images/products/_placeholder.svg'" />
                    <div>
                        <a href="${pageUrl(`product.html?slug=${encodeURIComponent(item.slug)}`)}"
                           style="font-weight:800; color:var(--ink)">${escapeHtml(item.name)}</a>
                        ${item.isAvailable ? '' : '<br /><span class="badge badge-cancelled">Ngừng phục vụ</span>'}
                    </div>
                </div>
            </td>
            <td class="num">${formatPrice(item.unitPrice)}</td>
            <td>
                <div class="qty-control">
                    <button type="button" data-action="decrease" aria-label="Giảm">−</button>
                    <input type="number" value="${item.quantity}" min="1" max="99"
                           data-action="input" aria-label="Số lượng" />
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
             </span>
             <button type="button" class="btn btn-ghost btn-sm" id="removePromo">Bỏ mã</button>
           </div>`
        : `<form id="promoForm" style="display:flex; gap:9px; margin-bottom:14px">
             <input type="text" id="promoInput" placeholder="Nhập mã giảm giá"
                    style="flex:1; padding:11px 15px; border:2px solid var(--line); border-radius:12px;
                           font-family:inherit; font-size:14.5px; outline:none; text-transform:uppercase" />
             <button type="submit" class="btn btn-outline btn-sm">Áp dụng</button>
           </form>
           <p class="form-error" id="promoError"></p>`;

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
          <div class="summary-row"><span>Phí giao hàng</span><span>${formatPrice(cart.deliveryFee)}</span></div>
          ${cart.discount > 0 ? `<div class="summary-row discount"><span>Giảm giá</span><span>−${formatPrice(cart.discount)}</span></div>` : ''}
          <div class="summary-total"><span>Tổng cộng</span><span>${formatPrice(cart.total)}</span></div>
          <button type="button" class="btn btn-primary btn-block mt-16" id="checkoutButton">
            Tiến hành đặt hàng <i class="fa-solid fa-arrow-right"></i>
          </button>
        </div>
      </div>`;

    bindCartEvents(cart);
}

function bindCartEvents(cart) {
    const tbody = document.getElementById('cartTableBody');

    tbody.addEventListener('click', async (event) => {
        const button = event.target.closest('button[data-action]');
        if (!button) return;

        const row = button.closest('tr');
        const productId = Number(row.dataset.id);
        const input = row.querySelector('input[data-action="input"]');
        const action = button.dataset.action;

        if (action === 'remove') {
            await updateQuantity(productId, 0);
            return;
        }
        const current = Number(input.value) || 1;
        const next = action === 'increase' ? Math.min(current + 1, 99) : Math.max(current - 1, 0);
        await updateQuantity(productId, next);
    });

    tbody.addEventListener('change', async (event) => {
        const input = event.target.closest('input[data-action="input"]');
        if (!input) return;
        const productId = Number(input.closest('tr').dataset.id);
        const value = Math.min(Math.max(Number(input.value) || 1, 0), 99);
        await updateQuantity(productId, value);
    });

    document.getElementById('clearCartButton').addEventListener('click', async () => {
        const confirmed = await confirmDialog({
            title: 'Xóa toàn bộ giỏ hàng?',
            message: 'Tất cả món trong giỏ hàng sẽ bị xóa. Bạn có chắc chắn không?',
            confirmText: 'Xóa hết',
            danger: true
        });
        if (!confirmed) return;

        await Cart.clear();
        clearPromotion();
        showToast('Đã xóa toàn bộ giỏ hàng', 'info');
        loadCart();
    });

    document.getElementById('checkoutButton').addEventListener('click', () => {
        if (!Auth.isLoggedIn()) {
            showToast('Vui lòng đăng nhập để đặt hàng', 'info');
            setTimeout(() => Auth.requireLogin(pageUrl('checkout.html')), 700);
            return;
        }
        const unavailable = cart.items.filter((i) => !i.isAvailable);
        if (unavailable.length) {
            showToast('Vui lòng xóa các món đã ngừng phục vụ trước khi đặt hàng', 'error');
            return;
        }
        window.location.href = pageUrl('checkout.html');
    });

    const promoForm = document.getElementById('promoForm');
    if (promoForm) {
        promoForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            const code = document.getElementById('promoInput').value.trim().toUpperCase();
            const errorEl = document.getElementById('promoError');
            errorEl.textContent = '';

            if (!code) {
                errorEl.textContent = 'Vui lòng nhập mã giảm giá.';
                return;
            }
            if (!Auth.isLoggedIn()) {
                errorEl.textContent = 'Vui lòng đăng nhập để sử dụng mã giảm giá.';
                return;
            }

            try {
                await Api.post('/cart/apply-promotion', { code });
                promotionCode = code;
                sessionStorage.setItem('mcd_promo', code);
                showToast('Áp dụng mã giảm giá thành công', 'success');
                loadCart();
            } catch (error) {
                errorEl.textContent = error.message;
            }
        });
    }

    const removePromo = document.getElementById('removePromo');
    if (removePromo) {
        removePromo.addEventListener('click', () => {
            clearPromotion();
            showToast('Đã bỏ mã giảm giá', 'info');
            loadCart();
        });
    }
}

function clearPromotion() {
    promotionCode = '';
    sessionStorage.removeItem('mcd_promo');
}

async function updateQuantity(productId, quantity) {
    try {
        await Cart.setQuantity(productId, quantity);
        if (quantity === 0) showToast('Đã xóa món khỏi giỏ hàng', 'info');
        loadCart();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

async function loadCart() {
    try {
        const cart = await Cart.get(promotionCode || undefined);
        // Mã không còn hợp lệ thì bỏ đi để không gây nhầm lẫn
        if (promotionCode && cart.promotionError) {
            showToast(cart.promotionError, 'error');
            clearPromotion();
            renderCart({ ...cart, promotion: null, discount: 0, total: cart.subtotal + cart.deliveryFee });
            return;
        }
        renderCart(cart);
    } catch (error) {
        cartContent.innerHTML = `<div class="card"><div class="empty-state">
            <i class="fa-solid fa-triangle-exclamation"></i>${escapeHtml(error.message)}</div></div>`;
    }
}

loadCart();
