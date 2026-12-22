/* =========================================================
   Trang đăng nhập: kiểm tra dữ liệu và gọi API /api/auth/login
   ========================================================= */

const loginForm = document.getElementById('loginForm');
const account = document.getElementById('account');
const password = document.getElementById('password');
const togglePassword = document.getElementById('togglePassword');
const errorMessage = document.getElementById('error-message');
const rememberCheckbox = document.getElementById('remember');
const submitButton = loginForm.querySelector('button[type="submit"]');

// Nếu đã đăng nhập rồi thì chuyển thẳng vào trang chủ
if (Auth.isLoggedIn()) {
    window.location.replace(pageUrl('index.html'));
}

/* ---------- 1. Ẩn / hiện mật khẩu ---------- */
if (togglePassword) {
    togglePassword.addEventListener('click', function () {
        const isHidden = password.type === 'password';
        password.type = isHidden ? 'text' : 'password';
        togglePassword.classList.toggle('fa-eye', isHidden);
        togglePassword.classList.toggle('fa-eye-slash', !isHidden);
    });
}

/* ---------- 2. Xử lý đăng nhập ---------- */
loginForm.addEventListener('submit', async function (event) {
    event.preventDefault();

    const username = account.value.trim();
    const userPassword = password.value;

    errorMessage.textContent = '';

    if (username === '') {
        errorMessage.textContent = 'Vui lòng nhập email hoặc số điện thoại!';
        account.focus();
        return;
    }
    if (userPassword === '') {
        errorMessage.textContent = 'Vui lòng nhập mật khẩu!';
        password.focus();
        return;
    }

    setLoading(submitButton, true, 'Đang đăng nhập...');

    try {
        const result = await Api.post('/auth/login', {
            account: username,
            password: userPassword
        });

        Auth.save(
            result.data.token,
            result.data.user,
            rememberCheckbox ? rememberCheckbox.checked : false
        );

        // Gộp giỏ hàng tạm (nếu khách đã chọn món trước khi đăng nhập)
        await Cart.mergeGuestCart();

        // Quay lại trang người dùng định vào trước đó, nếu có
        const next = new URLSearchParams(window.location.search).get('next');
        const role = result.data.user.role;

        let destination = pageUrl('index.html');
        // Chỉ nhận đường dẫn nội bộ ("/..."), chặn "//site-khac.com" chuyển hướng ra ngoài
        if (next && /^\/(?![\/\\])/.test(next)) destination = next;
        else if (role === 'admin') destination = pageUrl('admin/dashboard.html');
        else if (role === 'staff') destination = pageUrl('staff/orders.html');

        window.location.href = destination;
    } catch (error) {
        errorMessage.textContent = error.message;
        password.focus();
        password.select();
    } finally {
        setLoading(submitButton, false);
    }
});

/* ---------- 3. Nút đăng nhập mạng xã hội (chưa tích hợp) ---------- */
document.querySelectorAll('.social-btn').forEach(function (button) {
    button.addEventListener('click', function (event) {
        event.preventDefault();
        showToast('Tính năng đăng nhập bằng mạng xã hội chưa được tích hợp.', 'info');
    });
});
