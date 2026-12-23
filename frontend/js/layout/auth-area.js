/* =========================================================
   Khung giao diện: khu vực tài khoản trên header
   ========================================================= */

// Vẽ khu vực đăng nhập trên header (nút đăng nhập hoặc menu tài khoản).
function renderAuthArea() {
    const area = document.getElementById('authArea');
    if (!area) return;

    const user = Auth.getUser();
    if (!user) {
        area.innerHTML = `
            <a href="${pageUrl(`login.html`)}" class="login-btn">Đăng nhập</a>
            <a href="${pageUrl(`register.html`)}" class="register-btn">Đăng ký</a>`;
        return;
    }

    const initial = (user.fullName || '?').trim().charAt(0).toUpperCase();
    const adminLinks = user.role === 'admin'
        ? `<a href="${pageUrl(`admin/dashboard.html`)}"><i class="fa-solid fa-gauge-high"></i> Trang quản trị</a>`
        : '';
    const staffLinks = ['staff', 'admin'].includes(user.role)
        ? `<a href="${pageUrl(`staff/orders.html`)}"><i class="fa-solid fa-clipboard-check"></i> Xử lý đơn hàng</a>`
        : '';

    area.innerHTML = `
        <div class="user-menu">
            <button type="button" class="user-menu-trigger" id="userMenuTrigger"
                    aria-haspopup="true" aria-expanded="false">
                <span class="user-menu-avatar">${escapeHtml(initial)}</span>
                <span class="user-name">${escapeHtml(user.fullName)}</span>
                <i class="fa-solid fa-chevron-down" style="font-size:12px"></i>
            </button>
            <div class="user-dropdown" id="userDropdown" hidden>
                <a href="${pageUrl(`account.html`)}"><i class="fa-solid fa-user"></i> Tài khoản của tôi</a>
                <a href="${pageUrl(`orders.html`)}"><i class="fa-solid fa-receipt"></i> Đơn hàng của tôi</a>
                ${staffLinks}
                ${adminLinks}
                <div class="divider"></div>
                <button type="button" class="logout" id="logoutButton">
                    <i class="fa-solid fa-right-from-bracket"></i> Đăng xuất
                </button>
            </div>
        </div>`;

    const trigger = document.getElementById('userMenuTrigger');
    const dropdown = document.getElementById('userDropdown');

    trigger.addEventListener('click', (event) => {
        event.stopPropagation();
        const willOpen = dropdown.hidden;
        dropdown.hidden = !willOpen;
        trigger.setAttribute('aria-expanded', String(willOpen));
    });

    document.addEventListener('click', () => {
        if (!dropdown.hidden) {
            dropdown.hidden = true;
            trigger.setAttribute('aria-expanded', 'false');
        }
    });

    document.getElementById('logoutButton').addEventListener('click', () => {
        Auth.clear();
        GuestCart.clear();
        showToast('Đã đăng xuất', 'info');
        setTimeout(() => { window.location.href = pageUrl('index.html'); }, 600);
    });
}
