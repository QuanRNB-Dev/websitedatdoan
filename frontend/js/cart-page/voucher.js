/* =========================================================
   Trang giỏ hàng: voucher và mã giảm giá
   ========================================================= */

let availableVouchers = null; // tải một lần từ /api/promotions

// Mô tả ngắn mức giảm của một voucher
function voucherValue(v) {
    if (v.discountType === 'freeship') return 'Miễn phí giao hàng';
    if (v.discountType === 'percent') {
        return `Giảm ${v.discountValue}%${v.maxDiscount != null ? ` (tối đa ${formatPrice(v.maxDiscount)})` : ''}`;
    }
    return `Giảm ${formatPrice(v.discountValue)}`;
}

// Tạo danh sách mã giảm giá khách có thể chọn.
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

// Bỏ mã giảm giá đang áp dụng.
function clearPromotion() {
    promotionCode = '';
    sessionStorage.removeItem('mcd_promo');
}

// Tải danh sách mã giảm giá đang có (chỉ tải một lần).
async function loadVouchers() {
    if (availableVouchers !== null) return;
    try {
        const result = await Api.get('/promotions');
        availableVouchers = result.data || [];
    } catch {
        availableVouchers = []; // không tải được thì vẫn nhập mã bằng tay được
    }
}
