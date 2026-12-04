/* =========================================================
   Trang tài khoản: thông tin cá nhân, đổi mật khẩu, địa chỉ
   ========================================================= */

const profileForm = document.getElementById('profileForm');
const passwordForm = document.getElementById('passwordForm');
const addressList = document.getElementById('addressList');
const addAddressButton = document.getElementById('addAddressButton');

/* ---------- Thông tin cá nhân ---------- */
async function loadProfile() {
    try {
        const result = await Api.get('/auth/me', { auth: true });
        const user = result.data.user;
        document.getElementById('profileName').value = user.fullName;
        document.getElementById('profilePhone').value = user.phone;
        document.getElementById('profileEmail').value = user.email;
    } catch (error) {
        showToast(error.message, 'error');
    }
}

profileForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const errorEl = document.getElementById('profileError');
    errorEl.textContent = '';

    const fullName = document.getElementById('profileName').value.trim();
    const phone = document.getElementById('profilePhone').value.replace(/\s/g, '');

    if (fullName.length < 2) {
        errorEl.textContent = 'Vui lòng nhập họ và tên.';
        return;
    }
    if (!/^(0|\+84)\d{9}$/.test(phone)) {
        errorEl.textContent = 'Số điện thoại không hợp lệ.';
        return;
    }

    const button = profileForm.querySelector('button[type="submit"]');
    setLoading(button, true, 'Đang lưu...');
    try {
        const result = await Api.put('/account/profile', { fullName, phone });

        // Cập nhật lại tên hiển thị trên header
        const stored = Auth.getUser();
        const remember = !!localStorage.getItem('mcd_token');
        Auth.save(Auth.getToken(), { ...stored, ...result.data.user }, remember);
        renderAuthArea();

        showToast('Đã cập nhật thông tin cá nhân', 'success');
    } catch (error) {
        errorEl.textContent = error.message;
    } finally {
        setLoading(button, false);
    }
});

/* ---------- Đổi mật khẩu ---------- */
passwordForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const errorEl = document.getElementById('passwordError');
    errorEl.textContent = '';

    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmNewPassword').value;

    if (!currentPassword) {
        errorEl.textContent = 'Vui lòng nhập mật khẩu hiện tại.';
        return;
    }
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
        errorEl.textContent = 'Mật khẩu mới phải có ít nhất 8 ký tự, gồm cả chữ và số.';
        return;
    }
    if (newPassword !== confirmPassword) {
        errorEl.textContent = 'Mật khẩu xác nhận không khớp.';
        return;
    }

    const button = passwordForm.querySelector('button[type="submit"]');
    setLoading(button, true, 'Đang đổi...');
    try {
        await Api.post('/auth/change-password', { currentPassword, newPassword, confirmPassword });
        passwordForm.reset();
        showToast('Đổi mật khẩu thành công', 'success');
    } catch (error) {
        errorEl.textContent = error.message;
    } finally {
        setLoading(button, false);
    }
});

/* ---------- Địa chỉ giao hàng ---------- */
async function loadAddresses() {
    try {
        const result = await Api.get('/account/addresses');
        const items = result.data;

        if (!items.length) {
            addressList.innerHTML = '<p class="text-muted">Bạn chưa lưu địa chỉ nào.</p>';
            return;
        }

        addressList.innerHTML = items.map((address) => `
            <div style="border:2px solid var(--line); border-radius:14px; padding:15px; margin-bottom:12px">
              <div class="flex-between">
                <div>
                  <strong>${escapeHtml(address.receiverName)}</strong>
                  <span class="text-muted">· ${escapeHtml(address.receiverPhone)}</span>
                  ${address.isDefault ? '<span class="badge badge-completed" style="margin-left:8px">Mặc định</span>' : ''}
                  <p class="text-muted" style="margin-top:5px">${escapeHtml(address.fullAddress)}</p>
                </div>
                <div class="actions">
                  ${address.isDefault ? '' : `<button type="button" class="btn btn-ghost btn-sm"
                       data-default="${address.id}">Đặt mặc định</button>`}
                  <button type="button" class="btn btn-ghost btn-sm" data-edit="${address.id}">Sửa</button>
                  <button type="button" class="btn btn-ghost btn-sm" data-delete="${address.id}"
                          style="color:var(--danger)">Xóa</button>
                </div>
              </div>
            </div>`).join('');

        addressList.querySelectorAll('button[data-default]').forEach((button) => {
            button.addEventListener('click', async () => {
                try {
                    await Api.patch(`/account/addresses/${button.dataset.default}/default`, {});
                    showToast('Đã đặt làm địa chỉ mặc định', 'success');
                    loadAddresses();
                } catch (error) {
                    showToast(error.message, 'error');
                }
            });
        });

        addressList.querySelectorAll('button[data-edit]').forEach((button) => {
            button.addEventListener('click', () => {
                const address = items.find((a) => a.id === Number(button.dataset.edit));
                openAddressDialog(address);
            });
        });

        addressList.querySelectorAll('button[data-delete]').forEach((button) => {
            button.addEventListener('click', async () => {
                const confirmed = await confirmDialog({
                    title: 'Xóa địa chỉ?',
                    message: 'Địa chỉ này sẽ bị xóa khỏi sổ địa chỉ của bạn.',
                    confirmText: 'Xóa', danger: true
                });
                if (!confirmed) return;

                try {
                    await Api.delete(`/account/addresses/${button.dataset.delete}`);
                    showToast('Đã xóa địa chỉ', 'info');
                    loadAddresses();
                } catch (error) {
                    showToast(error.message, 'error');
                }
            });
        });
    } catch (error) {
        addressList.innerHTML = `<p class="text-muted">${escapeHtml(error.message)}</p>`;
    }
}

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

addAddressButton.addEventListener('click', () => openAddressDialog(null));

if (!Auth.isLoggedIn()) {
    Auth.requireLogin(pageUrl('account.html'));
} else {
    loadProfile();
    loadAddresses();
}
