/* =========================================================
   Trang đặt hàng: kiểm tra thông tin và gửi đơn
   ========================================================= */

// Kiểm tra thông tin rồi gửi yêu cầu đặt hàng, xong chuyển sang trang đặt hàng thành công.
async function placeOrder(event) {
    const button = event.currentTarget;
    const errorEl = document.getElementById('checkoutError');
    if (errorEl) errorEl.textContent = '';

    const choice = document.querySelector('input[name="addressChoice"]:checked');
    const paymentInput = document.querySelector('input[name="paymentMethod"]:checked');
    const note = document.getElementById('orderNote').value.trim();

    if (!paymentInput) {
        const message = 'Vui lòng chọn phương thức thanh toán';
        document.getElementById('paymentError').textContent = message;
        showToast(message, 'error');
        return;
    }
    const paymentMethod = paymentInput.value;

    // Gửi kèm tổng tiền khách đang thấy để máy chủ phát hiện giá vừa thay đổi
    const payload = { paymentMethod, note, expectedTotal: cartData.total };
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
        showToast(error.message, 'error');
        setLoading(button, false);
        // Giá món hoặc phí giao vừa đổi: tải lại hóa đơn để khách kiểm tra rồi xác nhận lại
        if (error.status === 409) {
            await refreshSummary();
            return;
        }
        if (errorEl) errorEl.textContent = error.message;
    }
}

// Hiện lỗi và đưa con trỏ tới ô nhập bị sai.
function showFieldError(message, fieldId) {
    const errorEl = document.getElementById('checkoutError');
    if (errorEl) errorEl.textContent = message;
    const field = document.getElementById(fieldId);
    if (field) field.focus();
    showToast(message, 'error');
}
