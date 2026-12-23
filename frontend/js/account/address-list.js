/* =========================================================
   Trang tài khoản: danh sách địa chỉ giao hàng
   ========================================================= */

const addressList = document.getElementById('addressList');

// Tải và hiển thị sổ địa chỉ của người dùng.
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
