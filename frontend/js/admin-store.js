/* =========================================================
   Trang quản trị: thông tin và trạng thái hoạt động của cửa hàng
   ========================================================= */

const form = document.getElementById('storeForm');
const errorEl = document.getElementById('storeError');
const statusText = document.getElementById('storeStatusText');
const toggleButton = document.getElementById('toggleStoreButton');

let isOpen = true;

// Tải thông tin cửa hàng và điền vào form.
async function load() {
    try {
        const result = await Api.get('/admin/store');
        const store = result.data;

        if (!store) {
            statusText.textContent = 'Chưa có thông tin cửa hàng. Hãy điền biểu mẫu phía trên và lưu lại.';
            toggleButton.disabled = true;
            toggleButton.textContent = 'Chưa có dữ liệu';
            return;
        }

        document.getElementById('storeName').value = store.name;
        document.getElementById('storeLogo').value = store.logo_url || '';
        document.getElementById('storeAddress').value = store.address;
        document.getElementById('storePhone').value = store.phone;
        document.getElementById('storeEmail').value = store.email;
        document.getElementById('storeOpen').value = String(store.open_time).slice(0, 5);
        document.getElementById('storeClose').value = String(store.close_time).slice(0, 5);
        document.getElementById('storeFee').value = store.delivery_fee;

        isOpen = !!store.is_open;
        updateStatusUi();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// Cập nhật dòng trạng thái mở/đóng cửa và nút chuyển.
function updateStatusUi() {
    statusText.innerHTML = isOpen
        ? '<span class="badge badge-completed">Đang mở cửa</span> Cửa hàng đang nhận đơn hàng mới.'
        : '<span class="badge badge-cancelled">Tạm ngưng</span> Khách hàng không thể đặt đơn mới.';
    toggleButton.disabled = false;
    toggleButton.textContent = isOpen ? 'Tạm ngưng hoạt động' : 'Mở cửa hàng';
}

form.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorEl.textContent = '';

    const payload = {
        name: document.getElementById('storeName').value.trim(),
        logoUrl: document.getElementById('storeLogo').value.trim(),
        address: document.getElementById('storeAddress').value.trim(),
        phone: document.getElementById('storePhone').value.replace(/\s/g, ''),
        email: document.getElementById('storeEmail').value.trim(),
        openTime: document.getElementById('storeOpen').value,
        closeTime: document.getElementById('storeClose').value,
        deliveryFee: Number(document.getElementById('storeFee').value),
        isOpen
    };

    if (payload.name.length < 2) { errorEl.textContent = 'Vui lòng nhập tên cửa hàng.'; return; }
    if (payload.address.length < 5) { errorEl.textContent = 'Vui lòng nhập địa chỉ cửa hàng.'; return; }
    if (!/^(0|\+84)\d{9}$/.test(payload.phone)) { errorEl.textContent = 'Số điện thoại không hợp lệ.'; return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) { errorEl.textContent = 'Email không đúng định dạng.'; return; }
    if (!payload.openTime || !payload.closeTime) { errorEl.textContent = 'Vui lòng nhập giờ mở và đóng cửa.'; return; }
    if (payload.closeTime <= payload.openTime) { errorEl.textContent = 'Giờ đóng cửa phải sau giờ mở cửa.'; return; }
    if (!Number.isInteger(payload.deliveryFee) || payload.deliveryFee < 0) {
        errorEl.textContent = 'Phí giao hàng phải là số nguyên không âm.'; return;
    }

    const button = form.querySelector('button[type="submit"]');
    setLoading(button, true, 'Đang lưu...');
    try {
        await Api.put('/admin/store', payload);
        showToast('Cập nhật thông tin cửa hàng thành công', 'success');
    } catch (error) {
        errorEl.textContent = error.message;
    } finally {
        setLoading(button, false);
    }
});

toggleButton.addEventListener('click', async () => {
    const target = !isOpen;

    if (!target) {
        const confirmed = await confirmDialog({
            title: 'Tạm ngưng hoạt động?',
            message: 'Khách hàng sẽ không đặt được đơn mới cho đến khi cửa hàng mở lại.',
            confirmText: 'Tạm ngưng', danger: true
        });
        if (!confirmed) return;
    }

    setLoading(toggleButton, true, 'Đang xử lý...');
    try {
        const result = await Api.patch('/admin/store/status', { isOpen: target });
        isOpen = target;
        showToast(result.message, 'success');
        updateStatusUi();
    } catch (error) {
        // Máy chủ cảnh báo còn đơn chưa hoàn tất: hỏi lại rồi gửi kèm force
        if (error.status === 409 && error.data && error.data.requiresConfirm) {
            const confirmed = await confirmDialog({
                title: 'Vẫn tạm ngưng?',
                message: error.message,
                confirmText: 'Vẫn tạm ngưng', danger: true
            });
            if (confirmed) {
                try {
                    const forced = await Api.patch('/admin/store/status', { isOpen: target, force: true });
                    isOpen = target;
                    showToast(forced.message, 'success');
                    updateStatusUi();
                    return;
                } catch (innerError) {
                    showToast(innerError.message, 'error');
                }
            }
        } else {
            showToast(error.message, 'error');
        }
        updateStatusUi();
    } finally {
        setLoading(toggleButton, false);
        updateStatusUi();
    }
});

(async function init() {
    if (!await requireRole('admin')) return;
    load();
})();
