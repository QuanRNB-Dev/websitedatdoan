/* =========================================================
   Trang tài khoản: đổi mật khẩu
   ========================================================= */

const passwordForm = document.getElementById('passwordForm');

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
