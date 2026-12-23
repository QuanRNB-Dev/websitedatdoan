/* =========================================================
   Trang quản trị: quản lý mã giảm giá (mức tối thiểu)
   ========================================================= */

const tableBody = document.getElementById('promotionTableBody');
const modal = document.getElementById('promotionModal');
const form = document.getElementById('promotionForm');
const errorEl = document.getElementById('promotionError');
const modalTitle = document.getElementById('promotionModalTitle');

let promotions = [];
let editingId = null;

// Tạo nhãn mức giảm (phần trăm, số tiền, miễn phí giao).
function discountLabel(promotion) {
    if (promotion.discount_type === 'freeship') {
        const cap = promotion.max_discount != null ? ` (tối đa ${formatPrice(promotion.max_discount)})` : '';
        return `Miễn phí giao hàng${cap}`;
    }
    if (promotion.discount_type === 'percent') {
        const cap = promotion.max_discount != null ? ` (tối đa ${formatPrice(promotion.max_discount)})` : '';
        return `${promotion.discount_value}%${cap}`;
    }
    return formatPrice(promotion.discount_value);
}

// Tải danh sách mã giảm giá và vẽ bảng.
async function load() {
    tableBody.innerHTML = '<tr><td colspan="8" class="loading-text">Đang tải...</td></tr>';
    try {
        const result = await Api.get('/admin/promotions');

        if (!result.data.length) {
            tableBody.innerHTML = '<tr><td colspan="8" class="empty-state">Chưa có mã giảm giá nào.</td></tr>';
            return;
        }

        const now = new Date();
        promotions = result.data;
        tableBody.innerHTML = result.data.map((promotion) => {
            const expired = new Date(promotion.ends_at) < now;
            const usage = promotion.usage_limit != null
                ? `${promotion.used_count}/${promotion.usage_limit}`
                : String(promotion.used_count);

            return `
            <tr>
              <td><strong>${escapeHtml(promotion.code)}</strong>
                  ${promotion.is_sample ? '<br /><span class="text-muted" style="font-size:12px">dữ liệu mẫu</span>' : ''}</td>
              <td class="text-muted">${escapeHtml(promotion.description || '—')}</td>
              <td>${discountLabel(promotion)}</td>
              <td class="num">${formatPrice(promotion.min_order)}</td>
              <td class="nowrap" style="font-size:13px">
                ${new Date(promotion.starts_at).toLocaleDateString('vi-VN')} →
                ${new Date(promotion.ends_at).toLocaleDateString('vi-VN')}
                ${expired ? '<br /><span class="badge badge-muted">Hết hạn</span>' : ''}
              </td>
              <td class="num">${usage}</td>
              <td><span class="badge ${promotion.is_active ? 'badge-completed' : 'badge-muted'}">
                  ${promotion.is_active ? 'Đang bật' : 'Đã tắt'}</span></td>
              <td>
                <div class="actions">
                  <button type="button" class="btn btn-ghost btn-sm" data-edit="${promotion.id}">Sửa</button>
                  <button type="button" class="btn btn-ghost btn-sm" data-toggle="${promotion.id}"
                          data-active="${promotion.is_active ? '1' : '0'}">
                      ${promotion.is_active ? 'Tắt' : 'Bật'}</button>
                  <button type="button" class="btn btn-ghost btn-sm" data-delete="${promotion.id}"
                          data-code="${escapeHtml(promotion.code)}" style="color:var(--danger)">Xóa</button>
                </div>
              </td>
            </tr>`;
        }).join('');

        tableBody.querySelectorAll('button[data-edit]').forEach((button) => {
            button.addEventListener('click', () => {
                openModal(promotions.find((p) => p.id === Number(button.dataset.edit)));
            });
        });

        tableBody.querySelectorAll('button[data-toggle]').forEach((button) => {
            button.addEventListener('click', async () => {
                try {
                    const result = await Api.patch(`/admin/promotions/${button.dataset.toggle}/status`,
                        { isActive: button.dataset.active === '0' });
                    showToast(result.message, 'success');
                    load();
                } catch (error) {
                    showToast(error.message, 'error');
                }
            });
        });

        tableBody.querySelectorAll('button[data-delete]').forEach((button) => {
            button.addEventListener('click', async () => {
                const confirmed = await confirmDialog({
                    title: 'Xóa mã giảm giá?',
                    message: `Mã "${button.dataset.code}" sẽ bị xóa. Mã đã dùng trong đơn hàng chỉ có thể tắt, không xóa được.`,
                    confirmText: 'Xóa', danger: true
                });
                if (!confirmed) return;

                try {
                    await Api.delete('/admin/promotions/' + button.dataset.delete);
                    showToast('Đã xóa mã giảm giá', 'info');
                    load();
                } catch (error) {
                    showToast(error.message, 'error');
                }
            });
        });
    } catch (error) {
        tableBody.innerHTML = `<tr><td colspan="8" class="empty-state">${escapeHtml(error.message)}</td></tr>`;
    }
}

// promotion = null: thêm mới; có giá trị: sửa mã đó
function openModal(promotion = null) {
    editingId = promotion ? promotion.id : null;
    modalTitle.textContent = promotion ? `Sửa mã ${promotion.code}` : 'Thêm mã giảm giá';
    errorEl.textContent = '';
    form.reset();

    // Ngày giờ theo giờ máy, dạng dùng cho ô datetime-local
    const format = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    const now = new Date();

    if (promotion) {
        document.getElementById('promoCode').value = promotion.code;
        document.getElementById('promoDescription').value = promotion.description || '';
        document.getElementById('promoType').value = promotion.discount_type;
        document.getElementById('promoValue').value = promotion.discount_type === 'freeship' ? '' : promotion.discount_value;
        document.getElementById('promoMinOrder').value = promotion.min_order;
        document.getElementById('promoMaxDiscount').value = promotion.max_discount != null ? promotion.max_discount : '';
        document.getElementById('promoStart').value = format(new Date(promotion.starts_at));
        document.getElementById('promoEnd').value = format(new Date(promotion.ends_at));
        document.getElementById('promoLimit').value = promotion.usage_limit != null ? promotion.usage_limit : '';
    } else {
        // Mặc định hiệu lực từ hôm nay đến 30 ngày sau
        document.getElementById('promoMinOrder').value = '0';
        document.getElementById('promoStart').value = format(now);
        document.getElementById('promoEnd').value = format(new Date(now.getTime() + 30 * 24 * 3600 * 1000));
    }
    syncValueField();

    modal.hidden = false;
    document.getElementById('promoCode').focus();
}

// Mã miễn phí giao hàng không cần nhập giá trị giảm
function syncValueField() {
    const isFreeship = document.getElementById('promoType').value === 'freeship';
    const valueInput = document.getElementById('promoValue');
    valueInput.disabled = isFreeship;
    if (isFreeship) valueInput.value = '';
}
document.getElementById('promoType').addEventListener('change', syncValueField);

// Đóng hộp thoại mã giảm giá.
function closeModal() {
    modal.hidden = true;
    editingId = null;
}

form.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorEl.textContent = '';

    const code = document.getElementById('promoCode').value.trim().toUpperCase();
    const maxDiscountRaw = document.getElementById('promoMaxDiscount').value.trim();
    const limitRaw = document.getElementById('promoLimit').value.trim();

    const payload = {
        code,
        description: document.getElementById('promoDescription').value.trim(),
        discountType: document.getElementById('promoType').value,
        discountValue: Number(document.getElementById('promoValue').value),
        minOrder: Number(document.getElementById('promoMinOrder').value) || 0,
        maxDiscount: maxDiscountRaw === '' ? null : Number(maxDiscountRaw),
        startsAt: document.getElementById('promoStart').value.replace('T', ' ') + ':00',
        endsAt: document.getElementById('promoEnd').value.replace('T', ' ') + ':00',
        usageLimit: limitRaw === '' ? null : Number(limitRaw)
    };

    if (!/^[A-Z0-9]{3,30}$/.test(payload.code)) {
        errorEl.textContent = 'Mã chỉ gồm chữ in hoa và số, dài 3-30 ký tự.';
        return;
    }
    if (payload.discountType !== 'freeship'
        && (!Number.isInteger(payload.discountValue) || payload.discountValue <= 0)) {
        errorEl.textContent = 'Giá trị giảm phải là số nguyên dương.';
        return;
    }
    if (payload.discountType === 'percent' && payload.discountValue > 100) {
        errorEl.textContent = 'Giảm theo phần trăm không được vượt quá 100.';
        return;
    }

    const button = form.querySelector('button[type="submit"]');
    setLoading(button, true, 'Đang lưu...');
    try {
        const result = editingId
            ? await Api.put(`/admin/promotions/${editingId}`, payload)
            : await Api.post('/admin/promotions', payload);
        showToast(result.message, 'success');
        closeModal();
        load();
    } catch (error) {
        errorEl.textContent = error.message;
    } finally {
        setLoading(button, false);
    }
});

document.getElementById('addPromotionButton').addEventListener('click', () => openModal());
document.getElementById('cancelPromotion').addEventListener('click', closeModal);
modal.addEventListener('click', (event) => { if (event.target === modal) closeModal(); });

(async function init() {
    if (!await requireRole('admin')) return;
    load();
})();
