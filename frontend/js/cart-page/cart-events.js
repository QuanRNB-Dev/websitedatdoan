/* =========================================================
   Trang giỏ hàng: sửa số lượng, xóa món và các nút bấm
   ========================================================= */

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

// Gắn sự kiện tăng/giảm/xóa món và áp mã trên trang giỏ hàng.
function bindCartEvents(cart, maxQuantity) {
    const tbody = document.getElementById('cartTableBody');
    // Tìm món trong giỏ ứng với dòng bảng.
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

    // Áp dụng mã giảm giá và tải lại giỏ.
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

// Đổi số lượng một món (0 là xóa) rồi tải lại giỏ.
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
