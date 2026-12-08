/* =========================================================
   Trang đặt hàng: hiển thị biểu mẫu giao hàng và thanh toán
   ========================================================= */

// Giá trị gửi lên máy chủ giữ nguyên (cod / card / ewallet), chỉ đổi tên hiển thị
const PAYMENT_OPTIONS = [
    { value: 'cod', icon: 'fa-money-bill-wave', title: 'Tiền mặt khi nhận hàng (COD)',
      desc: 'Trả tiền mặt cho nhân viên giao hàng.' },
    { value: 'card', icon: 'fa-credit-card', title: 'Thẻ ATM/Credit',
      desc: 'Thanh toán qua cổng thanh toán sau khi đặt hàng (giao dịch mô phỏng).' },
    { value: 'ewallet', icon: 'fa-wallet', title: 'ZaloPay',
      desc: 'Thanh toán bằng ví ZaloPay sau khi đặt hàng (giao dịch mô phỏng).' }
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

    const payments = PAYMENT_OPTIONS.map((option) => `
        <label class="checkbox-row" style="align-items:flex-start; padding:13px; border:2px solid var(--line);
               border-radius:12px; margin-bottom:10px; cursor:pointer">
            <input type="radio" name="paymentMethod" value="${option.value}" style="margin-top:3px" />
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
            <p class="form-error" id="paymentError"></p>
            <p class="sample-note mb-0">
              Thẻ ATM/Credit và ZaloPay trong bài tập này là giao dịch mô phỏng:
              hệ thống tự sinh mã giao dịch, không có tiền thật được chuyển.
            </p>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title"><i class="fa-solid fa-receipt"></i> Hóa đơn tạm tính</h2>
          <div id="orderSummary"></div>

          <button type="button" class="btn btn-primary btn-block mt-16" id="placeOrderButton">
            Xác nhận đặt hàng <i class="fa-solid fa-arrow-right"></i>
          </button>
          <a href="${pageUrl(`cart.html`)}" class="btn btn-ghost btn-block mt-16">Quay lại giỏ hàng</a>
        </div>
      </div>`;

    renderSummary();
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
    document.querySelectorAll('input[name="paymentMethod"]').forEach((input) => {
        input.addEventListener('change', () => { document.getElementById('paymentError').textContent = ''; });
    });
}
