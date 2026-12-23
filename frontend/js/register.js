/* =========================================================
   Trang đăng ký: kiểm tra dữ liệu và gọi API /api/auth/register
   ========================================================= */

const registerForm = document.getElementById('registerForm');
const fullname = document.getElementById('fullname');
const email = document.getElementById('email');
const phone = document.getElementById('phone');
const password = document.getElementById('password');
const confirmPassword = document.getElementById('confirmPassword');
const agree = document.getElementById('agree');
const errorMessage = document.getElementById('error-message');
const toggleButtons = document.querySelectorAll('.toggle-password');
const submitButton = registerForm.querySelector('button[type="submit"]');

if (Auth.isLoggedIn()) {
    window.location.replace(pageUrl('index.html'));
}

/* ---------- 1. Ẩn / hiện mật khẩu ---------- */
toggleButtons.forEach(function (button) {
    button.addEventListener('click', function () {
        // Ưu tiên data-target, nếu không có thì tìm ô nhập cùng nhóm
        const targetId = button.dataset.target;
        const group = button.closest('.input-box') || button.parentElement;
        const input = (targetId && document.getElementById(targetId))
            || (group && group.querySelector('input[type="password"], input[type="text"]'));
        if (!input) return;

        const isHidden = input.type === 'password';
        input.type = isHidden ? 'text' : 'password';
        button.classList.toggle('fa-eye', isHidden);
        button.classList.toggle('fa-eye-slash', !isHidden);
    });
});

/* ---------- 2. Kiểm tra dữ liệu ---------- */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^(0|\+84)\d{9}$/;

// Kiểm tra form đăng ký; trả về ô lỗi và thông báo, hợp lệ thì trả null.
function validate() {
    if (fullname.value.trim().length < 2) {
        return { field: fullname, message: 'Vui lòng nhập họ và tên (ít nhất 2 ký tự)!' };
    }
    if (!EMAIL_RE.test(email.value.trim())) {
        return { field: email, message: 'Email không đúng định dạng!' };
    }
    if (!PHONE_RE.test(phone.value.replace(/\s/g, ''))) {
        return { field: phone, message: 'Số điện thoại không hợp lệ (10 số, bắt đầu bằng 0)!' };
    }
    if (password.value.length < 8) {
        return { field: password, message: 'Mật khẩu phải có ít nhất 8 ký tự!' };
    }
    if (!/[A-Za-z]/.test(password.value) || !/\d/.test(password.value)) {
        return { field: password, message: 'Mật khẩu phải gồm cả chữ và số!' };
    }
    if (password.value !== confirmPassword.value) {
        return { field: confirmPassword, message: 'Mật khẩu xác nhận không khớp!' };
    }
    if (agree && !agree.checked) {
        return { field: agree, message: 'Bạn cần đồng ý với điều khoản sử dụng!' };
    }
    return null;
}

/* ---------- 3. Gửi đăng ký ---------- */
registerForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    errorMessage.textContent = '';

    const problem = validate();
    if (problem) {
        errorMessage.textContent = problem.message;
        problem.field.focus();
        return;
    }

    setLoading(submitButton, true, 'Đang tạo tài khoản...');

    try {
        const result = await Api.post('/auth/register', {
            fullName: fullname.value.trim(),
            email: email.value.trim(),
            phone: phone.value.replace(/\s/g, ''),
            password: password.value,
            confirmPassword: confirmPassword.value
        });

        // Đăng ký xong thì đăng nhập luôn
        Auth.save(result.data.token, result.data.user, true);
        await Cart.mergeGuestCart();
        showToast('Đăng ký thành công! Đang chuyển đến trang chủ...', 'success');
        // Quay lại trang người dùng định vào trước đó (chỉ đường dẫn nội bộ)
        const next = new URLSearchParams(window.location.search).get('next');
        const destination = next && /^\/(?![\/\\])/.test(next) ? next : pageUrl('index.html');
        setTimeout(() => { window.location.href = destination; }, 900);
    } catch (error) {
        errorMessage.textContent = error.message;
        if (error.status === 409) {
            (/Email/.test(error.message) ? email : phone).focus();
        }
    } finally {
        setLoading(submitButton, false);
    }
});

document.querySelectorAll('.social-btn').forEach(function (button) {
    button.addEventListener('click', function (event) {
        event.preventDefault();
        showToast('Tính năng đăng ký bằng mạng xã hội chưa được tích hợp.', 'info');
    });
});
