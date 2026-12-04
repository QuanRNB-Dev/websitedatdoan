/* =========================================================
   Trang đặt lại mật khẩu bằng liên kết gửi qua email
   ========================================================= */

const resetForm = document.getElementById('resetForm');
const errorEl = document.getElementById('resetError');
const token = new URLSearchParams(window.location.search).get('token');

if (!token) {
    errorEl.textContent = 'Liên kết không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu lại.';
    resetForm.querySelector('button[type="submit"]').disabled = true;
}

resetForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorEl.textContent = '';

    const password = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
        errorEl.textContent = 'Mật khẩu phải có ít nhất 8 ký tự, gồm cả chữ và số.';
        return;
    }
    if (password !== confirmPassword) {
        errorEl.textContent = 'Mật khẩu xác nhận không khớp.';
        return;
    }

    const button = resetForm.querySelector('button[type="submit"]');
    setLoading(button, true, 'Đang xử lý...');
    try {
        await Api.post('/auth/reset-password', { token, password, confirmPassword });
        showToast('Đặt lại mật khẩu thành công! Đang chuyển đến trang đăng nhập...', 'success');
        setTimeout(() => { window.location.href = pageUrl('login.html'); }, 1200);
    } catch (error) {
        errorEl.textContent = error.message;
        setLoading(button, false);
    }
});
