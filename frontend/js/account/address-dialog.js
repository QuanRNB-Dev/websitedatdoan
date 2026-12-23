/* =========================================================
   Trang tài khoản: hộp thoại thêm / sửa địa chỉ
   ========================================================= */

// Mở hộp thoại thêm/sửa địa chỉ (có address là sửa, không có là thêm).
function openAddressDialog(address) {
    const isEdit = !!address;
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
        <div class="modal" role="dialog" aria-modal="true">
          <h3>${isEdit ? 'Sửa địa chỉ' : 'Thêm địa chỉ mới'}</h3>
          <form id="addressForm">
            <p class="form-error" id="addressError"></p>
            <div class="field-row">
              <div class="field">
                <label for="addrName">Tên người nhận *</label>
                <input type="text" id="addrName" value="${escapeHtml(address ? address.receiverName : '')}" />
              </div>
              <div class="field">
                <label for="addrPhone">Số điện thoại *</label>
                <input type="tel" id="addrPhone" value="${escapeHtml(address ? address.receiverPhone : '')}" />
              </div>
            </div>
            <div class="field">
              <label for="addrLine">Số nhà, tên đường *</label>
              <input type="text" id="addrLine" value="${escapeHtml(address ? address.addressLine : '')}" />
            </div>
            <div class="field-row">
              <div class="field">
                <label for="addrWard">Phường/Xã</label>
                <input type="text" id="addrWard" value="${escapeHtml(address && address.ward ? address.ward : '')}" />
              </div>
              <div class="field">
                <label for="addrDistrict">Quận/Huyện</label>
                <input type="text" id="addrDistrict" value="${escapeHtml(address && address.district ? address.district : '')}" />
              </div>
            </div>
            <div class="field">
              <label for="addrCity">Tỉnh/Thành phố *</label>
              <input type="text" id="addrCity" value="${escapeHtml(address ? address.city : '')}" />
            </div>
            <label class="checkbox-row">
              <input type="checkbox" id="addrDefault" ${address && address.isDefault ? 'checked' : ''} />
              Đặt làm địa chỉ mặc định
            </label>
            <div class="modal-actions">
              <button type="button" class="btn btn-ghost" data-action="cancel">Hủy</button>
              <button type="submit" class="btn btn-primary">Lưu</button>
            </div>
          </form>
        </div>`;

    document.body.appendChild(backdrop);
    document.getElementById('addrName').focus();

    backdrop.addEventListener('click', (event) => {
        if (event.target === backdrop || event.target.dataset.action === 'cancel') backdrop.remove();
    });

    backdrop.querySelector('#addressForm').addEventListener('submit', async (event) => {
        event.preventDefault();
        const errorEl = backdrop.querySelector('#addressError');
        errorEl.textContent = '';

        const payload = {
            receiverName: backdrop.querySelector('#addrName').value.trim(),
            receiverPhone: backdrop.querySelector('#addrPhone').value.replace(/\s/g, ''),
            addressLine: backdrop.querySelector('#addrLine').value.trim(),
            ward: backdrop.querySelector('#addrWard').value.trim(),
            district: backdrop.querySelector('#addrDistrict').value.trim(),
            city: backdrop.querySelector('#addrCity').value.trim(),
            isDefault: backdrop.querySelector('#addrDefault').checked
        };

        if (payload.receiverName.length < 2) { errorEl.textContent = 'Vui lòng nhập tên người nhận.'; return; }
        if (!/^(0|\+84)\d{9}$/.test(payload.receiverPhone)) { errorEl.textContent = 'Số điện thoại không hợp lệ.'; return; }
        if (payload.addressLine.length < 5) { errorEl.textContent = 'Vui lòng nhập số nhà, tên đường.'; return; }
        if (!payload.city) { errorEl.textContent = 'Vui lòng nhập tỉnh/thành phố.'; return; }

        const button = event.target.querySelector('button[type="submit"]');
        setLoading(button, true, 'Đang lưu...');
        try {
            if (isEdit) await Api.put(`/account/addresses/${address.id}`, payload);
            else await Api.post('/account/addresses', payload);

            backdrop.remove();
            showToast(isEdit ? 'Đã cập nhật địa chỉ' : 'Đã thêm địa chỉ', 'success');
            loadAddresses();
        } catch (error) {
            errorEl.textContent = error.message;
            setLoading(button, false);
        }
    });
}
