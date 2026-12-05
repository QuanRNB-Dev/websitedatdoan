/* =========================================================
   Trang giỏ hàng: xem, sửa số lượng, xóa món, nhập/chọn mã giảm giá
   ========================================================= */

const cartContent = document.getElementById('cartContent');
const cartSubtitle = document.getElementById('cartSubtitle');

let promotionCode = sessionStorage.getItem('mcd_promo') || '';
let availableVouchers = null; // tải một lần từ /api/promotions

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

// Mô tả ngắn mức giảm của một voucher
function voucherValue(v) {
    if (v.discountType === 'freeship') return 'Miễn phí giao hàng';
    if (v.discountType === 'percent') {
        return `Giảm ${v.discountValue}%${v.maxDiscount != null ? ` (tối đa ${formatPrice(v.maxDiscount)})` : ''}`;
    }
    return `Giảm ${formatPrice(v.discountValue)}`;
}

function renderVoucherList(subtotal) {
    if (!availableVouchers || !availableVouchers.length) return '';
    return `
      <div style="margin:-4px 0 14px">
        <p class="text-muted" style="font-size:13.5px; font-weight:700; margin-bottom:7px">Voucher khả dụng:</p>
        <div style="display:flex; flex-direction:column; gap:7px">
          ${availableVouchers.map((v) => {
              const missing = Math.max((v.minOrder || 0) - subtotal, 0);
              return `
              <button type="button" class="voucher-chip" data-code="${escapeHtml(v.code)}"
                      style="text-align:left; border:2px dashed var(--line); background:#fffaf2; border-radius:12px;
                             padding:8px 12px; cursor:pointer; font-family:inherit">
                <strong style="color:var(--brand)">${escapeHtml(v.code)}</strong> · ${escapeHtml(voucherValue(v))}
                <br /><span class="text-muted" style="font-size:12.5px">
                  ${v.minOrder ? `Đơn từ ${formatPrice(v.minOrder)}` : 'Không yêu cầu giá trị tối thiểu'}
                  · HSD ${new Date(String(v.endsAt).replace(' ', 'T')).toLocaleDateString('vi-VN')}
                  ${missing > 0 ? `<br /><span style="color:var(--danger)">Cần mua thêm ${formatPrice(missing)}</span>` : ''}
                </span>
              </button>`;
          }).join('')}
        </div>
      </div>`;
}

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

// Hỏi lại trước khi xóa một món (US-0303)
async function confirmRemove(productId, optionsKey, name) {
    const confirmed = await confirmDialog({
        title: 'Xóa món khỏi giỏ hàng?',
        message: `Bạn có chắc muốn xóa "${name}" khỏi giỏ hàng không?`,
        confirmText: 'Đồng ý',
        danger: true
    });
    if (confirmed) await updateQuantity(productId, optionsKey, 0);
}

function bindCartEvents(cart, maxQuantity) {
    const tbody = document.getElementById('cartTableBody');
    const findItem = (row) => cart.items.find((i) => i.productId === Number(row.dataset.id)
        && (i.optionsKey || '') === row.dataset.key);

    tbody.addEventListener('click', async (event) => {
        const button = event.target.closest('button[data-action]');
        if (!button) return;

        const row = button.closest('tr');
        const item = findItem(row);
        if (!item) return;
        const action = button.dataset.action;

        if (action === 'remove') {
            await confirmRemove(item.productId, item.optionsKey || '', item.name);
            return;
        }
        if (action === 'increase') {
            if (item.quantity >= maxQuantity) {
                showToast(`Số lượng tối đa cho mỗi món là ${maxQuantity}`, 'error');
                return;
            }
            await updateQuantity(item.productId, item.optionsKey || '', item.quantity + 1);
            return;
        }
        // Giảm từ 1 xuống 0 nghĩa là xóa món: hỏi lại trước
        if (item.quantity <= 1) {
            await confirmRemove(item.productId, item.optionsKey || '', item.name);
            return;
        }
        await updateQuantity(item.productId, item.optionsKey || '', item.quantity - 1);
    });

    tbody.addEventListener('change', async (event) => {
        const input = event.target.closest('input[data-action="input"]');
        if (!input) return;
        const item = findItem(input.closest('tr'));
        if (!item) return;

        const raw = input.value.trim();
        const value = Number(raw);
        // Số lượng 0, số âm, số lẻ hoặc không phải số: báo lỗi và giữ nguyên số cũ
        if (raw === '' || !Number.isInteger(value) || value <= 0) {
            showToast('Số lượng không hợp lệ', 'error');
            input.value = input.dataset.current;
            return;
        }
        if (value > maxQuantity) {
            showToast(`Số lượng tối đa cho mỗi món là ${maxQuantity}`, 'error');
            input.value = input.dataset.current;
            return;
        }
        await updateQuantity(item.productId, item.optionsKey || '', value);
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
        if (cart.items.some((i) => !i.isAvailable)) {
            showToast('Vui lòng xóa các món đã hết hàng trước khi thanh toán', 'error');
            return;
        }
        window.location.href = pageUrl('checkout.html');
    });

    async function applyCode(code) {
        const errorEl = document.getElementById('promoError');
        if (errorEl) errorEl.textContent = '';

        if (!code) {
            if (errorEl) errorEl.textContent = 'Vui lòng nhập mã giảm giá.';
            return;
        }
        if (!Auth.isLoggedIn()) {
            if (errorEl) errorEl.textContent = 'Vui lòng đăng nhập để sử dụng mã giảm giá.';
            return;
        }

        try {
            await Api.post('/cart/apply-promotion', { code });
            promotionCode = code;
            sessionStorage.setItem('mcd_promo', code);
            showToast('Áp dụng mã giảm giá thành công', 'success');
            loadCart();
        } catch (error) {
            // Tổng tiền giữ nguyên, chỉ hiện thông báo lỗi
            if (errorEl) errorEl.textContent = error.message;
        }
    }

    const promoForm = document.getElementById('promoForm');
    if (promoForm) {
        promoForm.addEventListener('submit', (event) => {
            event.preventDefault();
            applyCode(document.getElementById('promoInput').value.trim().toUpperCase());
        });
    }

    cartContent.querySelectorAll('.voucher-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
            const input = document.getElementById('promoInput');
            if (input) input.value = chip.dataset.code;
            applyCode(chip.dataset.code);
        });
    });

    const removePromo = document.getElementById('removePromo');
    if (removePromo) {
        removePromo.addEventListener('click', () => {
            clearPromotion();
            showToast('Đã gỡ mã giảm giá', 'info');
            loadCart();
        });
    }
}

function clearPromotion() {
    promotionCode = '';
    sessionStorage.removeItem('mcd_promo');
}

async function updateQuantity(productId, optionsKey, quantity) {
    try {
        await Cart.setQuantity(productId, quantity, optionsKey);
        if (quantity === 0) showToast('Đã xóa món ăn khỏi giỏ hàng', 'info');
        loadCart();
    } catch (error) {
        showToast(error.message, 'error');
        loadCart();
    }
}

async function loadVouchers() {
    if (availableVouchers !== null) return;
    try {
        const result = await Api.get('/promotions');
        availableVouchers = result.data || [];
    } catch {
        availableVouchers = []; // không tải được thì vẫn nhập mã bằng tay được
    }
}

async function loadCart() {
    try {
        const [cart] = await Promise.all([Cart.get(promotionCode || undefined), loadVouchers()]);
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
