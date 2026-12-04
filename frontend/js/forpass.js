/* =========================================================
   Trang quên mật khẩu: gọi API /api/auth/forgot-password
   ========================================================= */

const forgotForm = document.getElementById('forgotForm');
const emailInput = document.getElementById('email');
const errorMessage = document.getElementById('error-message');
const successMessage = document.getElementById('success-message');
const submitButton = forgotForm.querySelector('button[type="submit"]');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

forgotForm.addEventListener('submit', async function (event) {
    event.preventDefault();

    const email = emailInput.value.trim();
    errorMessage.textContent = '';
    successMessage.style.display = 'none';

    if (email === '') {
        errorMessage.textContent = 'Vui lòng nhập email của bạn!';
        emailInput.focus();
        return;
    }
    if (!EMAIL_RE.test(email)) {
        errorMessage.textContent = 'Email không đúng định dạng!';
        emailInput.focus();
        return;
    }

    setLoading(submitButton, true, 'Đang gửi...');

    try {
        const result = await Api.post('/auth/forgot-password', { email });
        successMessage.textContent = result.message;
        successMessage.style.display = 'block';
        emailInput.value = '';
    } catch (error) {
        errorMessage.textContent = error.message;
    } finally {
        setLoading(submitButton, false);
    }
});
