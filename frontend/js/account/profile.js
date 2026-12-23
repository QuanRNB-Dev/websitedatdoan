/* =========================================================
   Trang tài khoản: thông tin cá nhân
   ========================================================= */

const profileForm = document.getElementById('profileForm');

// Tải thông tin cá nhân và điền vào form hồ sơ.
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
