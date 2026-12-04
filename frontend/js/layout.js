/* =========================================================
   Khung giao diện dùng chung: header, chân trang, bảo vệ trang
   ========================================================= */

/* ---------- Khu vực tài khoản trên header ---------- */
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

/* ---------- Thông tin cửa hàng ở chân trang ---------- */
async function renderStoreInfo() {
    const addressEl = document.getElementById('footerAddress');
    if (!addressEl) return;

    try {
        const result = await Api.get('/store');
        const store = result.data;
        if (!store) {
            addressEl.textContent = 'Chưa có thông tin cửa hàng.';
            return;
        }

        addressEl.textContent = store.address;

        const contactEl = document.getElementById('footerContact');
        if (contactEl) contactEl.textContent = `Điện thoại: ${store.phone} · Email: ${store.email}`;

        const hoursEl = document.getElementById('footerHours');
        if (hoursEl) {
            hoursEl.textContent =
                `Giờ mở cửa: ${store.openTime.slice(0, 5)} - ${store.closeTime.slice(0, 5)}` +
                ` · Phí giao hàng: ${formatPrice(store.deliveryFee)}`;
        }

        if (!store.isOpen) showStoreClosedBanner();
    } catch {
        addressEl.textContent = 'Không tải được thông tin cửa hàng.';
    }
}

function showStoreClosedBanner() {
    if (document.querySelector('.store-closed-banner')) return;
    const banner = document.createElement('div');
    banner.className = 'store-closed-banner';
    banner.innerHTML = '<i class="fa-solid fa-circle-exclamation"></i> Cửa hàng đang tạm ngưng nhận đơn. Bạn vẫn có thể xem thực đơn.';
    const container = document.querySelector('.page-container') || document.body;
    container.insertBefore(banner, container.firstChild);
}

/* ---------- Ô tìm kiếm trên header ---------- */
function bindHeaderSearch() {
    const form = document.getElementById('headerSearchForm');
    const input = document.getElementById('headerSearch');
    if (!form || !input) return;

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const keyword = input.value.trim();
        window.location.href = keyword
            ? pageUrl(`menu.html?q=${encodeURIComponent(keyword)}`)
            : pageUrl('menu.html');
    });
}

/* ---------- Bảo vệ trang theo vai trò ---------- */
async function requireRole(...roles) {
    if (!Auth.isLoggedIn()) {
        Auth.requireLogin();
        return false;
    }
    try {
        // Hỏi lại máy chủ để chắc chắn vai trò còn đúng
        const result = await Api.get('/auth/me', { auth: true });
        const user = result.data.user;

        if (!roles.includes(user.role)) {
            document.body.innerHTML = `
                <div class="page-wrap text-center">
                    <div class="card">
                        <h2 class="page-title">Không có quyền truy cập</h2>
                        <p class="page-subtitle">Trang này chỉ dành cho ${roles.join(' / ')}.</p>
                        <a href="${pageUrl(`index.html`)}" class="btn btn-primary">Về trang chủ</a>
                    </div>
                </div>`;
            return false;
        }
        return true;
    } catch {
        Auth.requireLogin();
        return false;
    }
}

/* ---------- Hộp thoại xác nhận ---------- */
function confirmDialog({ title, message, confirmText = 'Đồng ý', cancelText = 'Hủy', danger = false, requireReason = false, reasonLabel = 'Lý do' }) {
    return new Promise((resolve) => {
        const backdrop = document.createElement('div');
        backdrop.className = 'modal-backdrop';
        backdrop.innerHTML = `
            <div class="modal" role="dialog" aria-modal="true">
                <h3>${escapeHtml(title)}</h3>
                <p class="modal-desc">${escapeHtml(message)}</p>
                ${requireReason ? `
                <div class="field">
                    <label for="dialogReason">${escapeHtml(reasonLabel)}</label>
                    <textarea id="dialogReason" placeholder="Nhập ${escapeHtml(reasonLabel.toLowerCase())}..."></textarea>
                    <p class="form-error" id="dialogError"></p>
                </div>` : ''}
                <div class="modal-actions">
                    <button type="button" class="btn btn-ghost" data-action="cancel">${escapeHtml(cancelText)}</button>
                    <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-action="ok">${escapeHtml(confirmText)}</button>
                </div>
            </div>`;

        document.body.appendChild(backdrop);
        const reasonInput = backdrop.querySelector('#dialogReason');
        if (reasonInput) reasonInput.focus();

        const close = (value) => {
            backdrop.remove();
            document.removeEventListener('keydown', onKey);
            resolve(value);
        };

        function onKey(event) {
            if (event.key === 'Escape') close(null);
        }
        document.addEventListener('keydown', onKey);

        backdrop.addEventListener('click', (event) => {
            if (event.target === backdrop) close(null);

            const action = event.target.dataset.action;
            if (action === 'cancel') close(null);
            if (action === 'ok') {
                if (requireReason) {
                    const reason = reasonInput.value.trim();
                    if (reason.length < 3) {
                        backdrop.querySelector('#dialogError').textContent = 'Vui lòng nhập ít nhất 3 ký tự.';
                        reasonInput.focus();
                        return;
                    }
                    close({ reason });
                    return;
                }
                close({ reason: null });
            }
        });
    });
}

/* ---------- Phân trang ---------- */
function renderPagination(container, pagination, onChange) {
    if (!container) return;
    const { page, totalPages } = pagination;

    if (!totalPages || totalPages <= 1) {
        container.innerHTML = '';
        return;
    }

    const pages = [];
    const push = (n) => { if (!pages.includes(n) && n >= 1 && n <= totalPages) pages.push(n); };
    push(1);
    for (let i = page - 1; i <= page + 1; i += 1) push(i);
    push(totalPages);
    pages.sort((a, b) => a - b);

    let html = `<button type="button" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>
        <i class="fa-solid fa-chevron-left"></i></button>`;

    let previous = 0;
    pages.forEach((n) => {
        if (n - previous > 1) html += '<button type="button" disabled>...</button>';
        html += `<button type="button" data-page="${n}" class="${n === page ? 'active' : ''}">${n}</button>`;
        previous = n;
    });

    html += `<button type="button" data-page="${page + 1}" ${page >= totalPages ? 'disabled' : ''}>
        <i class="fa-solid fa-chevron-right"></i></button>`;

    container.innerHTML = html;
    container.querySelectorAll('button[data-page]').forEach((button) => {
        button.addEventListener('click', () => {
            const target = Number(button.dataset.page);
            if (target >= 1 && target <= totalPages && target !== page) onChange(target);
        });
    });
}

/* ---------- Khởi động chung ---------- */
document.addEventListener('DOMContentLoaded', () => {
    renderAuthArea();
    bindHeaderSearch();
    updateCartBadge();
    renderStoreInfo();
});

window.requireRole = requireRole;
window.confirmDialog = confirmDialog;
window.renderPagination = renderPagination;
window.renderAuthArea = renderAuthArea;
