/* =========================================================
   Trang đặt hàng: thông tin giao hàng, mã giảm giá, thanh toán
   ========================================================= */

const checkoutContent = document.getElementById('checkoutContent');
let promotionCode = sessionStorage.getItem('mcd_promo') || '';
let addresses = [];
let cartData = null;

const PAYMENT_OPTIONS = [
    { value: 'cod', icon: 'fa-money-bill-wave', title: 'Thanh toán khi nhận hàng (COD)',
      desc: 'Trả tiền mặt cho nhân viên giao hàng.' },
    { value: 'ewallet', icon: 'fa-wallet', title: 'Ví điện tử',
      desc: 'Giao dịch mô phỏng, chưa kết nối cổng thanh toán thật.' },
    { value: 'card', icon: 'fa-credit-card', title: 'Thẻ ngân hàng',
      desc: 'Giao dịch mô phỏng, chưa kết nối cổng thanh toán thật.' }
];

function renderPage() {
    const addressOptions = addresses.map((a) => `
        <label class="checkbox-row" style="align-items:flex-start; padding:13px; border:2px solid var(--line);
               border-radius:12px; margin-bottom:10px; cursor:pointer">
            <input type="radio" name="addressChoice" value="${a.id}" ${a.isDefault ? 'checked' : ''}
                   style="margin-top:3px" />
            <span>
                <strong>${escapeHtml(a.receiverName)}</strong> · ${escapeHtml(a.receiverPhone)}
                ${a.isDefault ? '<span class="badge badge-completed" style="margin-left:7px">Mặc định</span>' : ''}
                <br /><span class="text-muted">${escapeHtml(a.fullAddress)}</span>
            </span>
        </label>`).join('');

    const items = cartData.items.map((item) => `
        <div class="flex-between" style="padding:9px 0; border-bottom:1px solid var(--line)">
            <span>${escapeHtml(item.name)} <span class="text-muted">× ${item.quantity}</span></span>
            <span style="font-weight:700">${formatPrice(item.lineTotal)}</span>
        </div>`).join('');

    const payments = PAYMENT_OPTIONS.map((option, index) => `
        <label class="checkbox-row" style="align-items:flex-start; padding:13px; border:2px solid var(--line);
               border-radius:12px; margin-bottom:10px; cursor:pointer">
            <input type="radio" name="paymentMethod" value="${option.value}" ${index === 0 ? 'checked' : ''}
                   style="margin-top:3px" />
            <span>
                <strong><i class="fa-solid ${option.icon}"></i> ${escapeHtml(option.title)}</strong>
                <br /><span class="text-muted" style="font-size:13.5px">${escapeHtml(option.desc)}</span>
            </span>
        </label>`).join('');

    checkoutContent.innerHTML = `
      <div style="display:grid; grid-template-columns: 1fr minmax(300px, 360px); gap:22px; align-items:start">
        <div>
          <div class="card">
            <h2 class="card-title"><i class="fa-solid fa-location-dot"></i> Thông tin giao hàng</h2>

            ${addresses.length ? `
              <div id="savedAddresses">${addressOptions}
                <label class="checkbox-row" style="padding:13px; border:2px dashed var(--line); border-radius:12px; cursor:pointer">
                  <input type="radio" name="addressChoice" value="new" />
                  <span><strong>Dùng địa chỉ khác</strong></span>
                </label>
              </div>` : ''}

            <div id="newAddressFields" ${addresses.length ? 'hidden' : ''} class="mt-16">
              <p class="form-error" id="checkoutError"></p>
              <div class="field-row">
                <div class="field">
                  <label for="receiverName">Tên người nhận *</label>
                  <input type="text" id="receiverName" autocomplete="name" />
                </div>
                <div class="field">
                  <label for="receiverPhone">Số điện thoại *</label>
                  <input type="tel" id="receiverPhone" autocomplete="tel" />
                </div>
              </div>
              <div class="field">
                <label for="deliveryAddress">Địa chỉ giao hàng *</label>
                <input type="text" id="deliveryAddress" placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành" />
              </div>
            </div>

            <div class="field">
              <label for="orderNote">Ghi chú cho cửa hàng</label>
              <textarea id="orderNote" placeholder="VD: Giao giờ hành chính, không lấy tương ớt..."></textarea>
            </div>
          </div>

          <div class="card">
            <h2 class="card-title"><i class="fa-solid fa-credit-card"></i> Phương thức thanh toán</h2>
            ${payments}
            <p class="sample-note mb-0">
              Ví điện tử và thẻ ngân hàng trong bài tập này là giao dịch mô phỏng:
              hệ thống tự sinh mã giao dịch, không có tiền thật được chuyển.
            </p>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title"><i class="fa-solid fa-receipt"></i> Đơn hàng của bạn</h2>
          <div style="margin-bottom:14px">${items}</div>
          <div class="summary-row"><span>Tạm tính</span><span>${formatPrice(cartData.subtotal)}</span></div>
          <div class="summary-row"><span>Phí giao hàng</span><span>${formatPrice(cartData.deliveryFee)}</span></div>
          ${cartData.discount > 0 ? `
            <div class="summary-row discount">
              <span>Giảm giá ${cartData.promotion ? '(' + escapeHtml(cartData.promotion.code) + ')' : ''}</span>
              <span>−${formatPrice(cartData.discount)}</span>
            </div>` : ''}
          <div class="summary-total"><span>Tổng cộng</span><span>${formatPrice(cartData.total)}</span></div>

          <button type="button" class="btn btn-primary btn-block mt-16" id="placeOrderButton">
            Đặt hàng <i class="fa-solid fa-arrow-right"></i>
          </button>
          <a href="${pageUrl(`cart.html`)}" class="btn btn-ghost btn-block mt-16">Quay lại giỏ hàng</a>
        </div>
      </div>`;

    bindEvents();
}

function bindEvents() {
    const savedAddresses = document.getElementById('savedAddresses');
    const newFields = document.getElementById('newAddressFields');

    if (savedAddresses) {
        savedAddresses.addEventListener('change', (event) => {
            if (event.target.name !== 'addressChoice') return;
            newFields.hidden = event.target.value !== 'new';
        });
    }

    document.getElementById('placeOrderButton').addEventListener('click', placeOrder);
}

async function placeOrder(event) {
    const button = event.currentTarget;
    const errorEl = document.getElementById('checkoutError');
    if (errorEl) errorEl.textContent = '';

    const choice = document.querySelector('input[name="addressChoice"]:checked');
    const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked').value;
    const note = document.getElementById('orderNote').value.trim();

    const payload = { paymentMethod, note };
    if (promotionCode && cartData.promotion) payload.promotionCode = promotionCode;

    if (choice && choice.value !== 'new') {
        payload.addressId = Number(choice.value);
    } else {
        const name = document.getElementById('receiverName').value.trim();
        const phone = document.getElementById('receiverPhone').value.replace(/\s/g, '');
        const address = document.getElementById('deliveryAddress').value.trim();

        if (name.length < 2) return showFieldError('Vui lòng nhập tên người nhận.', 'receiverName');
        if (!/^(0|\+84)\d{9}$/.test(phone)) return showFieldError('Số điện thoại không hợp lệ.', 'receiverPhone');
        if (address.length < 5) return showFieldError('Vui lòng nhập địa chỉ giao hàng.', 'deliveryAddress');

        payload.receiverName = name;
        payload.receiverPhone = phone;
        payload.deliveryAddress = address;
    }

    setLoading(button, true, 'Đang đặt hàng...');
    try {
        const result = await Api.post('/orders', payload);
        sessionStorage.removeItem('mcd_promo');
        await updateCartBadge();
        window.location.href = pageUrl(`order-success.html?id=${result.data.id}`);
    } catch (error) {
        if (errorEl) errorEl.textContent = error.message;
        showToast(error.message, 'error');
        setLoading(button, false);
    }
}

function showFieldError(message, fieldId) {
    const errorEl = document.getElementById('checkoutError');
    if (errorEl) errorEl.textContent = message;
    const field = document.getElementById(fieldId);
    if (field) field.focus();
    showToast(message, 'error');
}

async function init() {
    if (!Auth.isLoggedIn()) {
        Auth.requireLogin(pageUrl('checkout.html'));
        return;
    }

    try {
        const [cartResult, addressResult] = await Promise.all([
            Cart.get(promotionCode || undefined),
            Api.get('/account/addresses')
        ]);

        cartData = cartResult;
        addresses = addressResult.data;

        if (!cartData.items.length) {
            checkoutContent.innerHTML = `
                <div class="card"><div class="empty-state">
                    <i class="fa-solid fa-cart-shopping"></i>
                    Giỏ hàng đang trống nên chưa thể đặt hàng.
                    <a href="${pageUrl(`menu.html`)}" class="btn btn-primary">Xem thực đơn</a>
                </div></div>`;
            return;
        }

        if (promotionCode && cartData.promotionError) {
            showToast(cartData.promotionError, 'error');
            sessionStorage.removeItem('mcd_promo');
            promotionCode = '';
            cartData = await Cart.get();
        }

        // Điền sẵn thông tin người dùng khi chưa có địa chỉ đã lưu
        renderPage();

        if (!addresses.length) {
            const user = Auth.getUser();
            if (user) {
                document.getElementById('receiverName').value = user.fullName || '';
                document.getElementById('receiverPhone').value = user.phone || '';
            }
        }
    } catch (error) {
        checkoutContent.innerHTML = `<div class="card"><div class="empty-state">
            <i class="fa-solid fa-triangle-exclamation"></i>${escapeHtml(error.message)}</div></div>`;
    }
}

init();
