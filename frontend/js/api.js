/* =========================================================
   Lớp gọi API dùng chung cho toàn bộ trang
   Frontend và backend chạy cùng một địa chỉ nên dùng đường dẫn tương đối.
   ========================================================= */

const API_BASE = '/api';
const TOKEN_KEY = 'mcd_token';
const USER_KEY = 'mcd_user';

/* ---------- Đường dẫn giữa các trang ----------
   Tính thư mục ".../pages/" từ địa chỉ trang hiện tại, để link chạy được
   dù mở qua server (/pages/...), Live Server (/frontend/pages/...)
   hay đang ở trang con (pages/admin/, pages/staff/). */
// Tính đường dẫn gốc của thư mục pages/ để tạo link giữa các trang.
const PAGES_ROOT = (() => {
    const path = window.location.pathname;
    const index = path.lastIndexOf('/pages/');
    return index >= 0 ? path.slice(0, index + '/pages/'.length) : '/pages/';
})();

// pageUrl('menu.html?onSale=1') -> đường dẫn đầy đủ tới trang đó
function pageUrl(page) {
    return PAGES_ROOT + page;
}

/* ---------- Lưu phiên đăng nhập ---------- */
const Auth = {
    // "Ghi nhớ đăng nhập" -> localStorage, ngược lại -> sessionStorage
    save(token, user, remember) {
        const store = remember ? localStorage : sessionStorage;
        const other = remember ? sessionStorage : localStorage;
        other.removeItem(TOKEN_KEY);
        other.removeItem(USER_KEY);
        store.setItem(TOKEN_KEY, token);
        store.setItem(USER_KEY, JSON.stringify(user));
    },

    // Lấy token đăng nhập đã lưu.
    getToken() {
        return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
    },

    // Lấy thông tin người dùng đã lưu.
    getUser() {
        const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
        try {
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    },

    // Kiểm tra đã đăng nhập chưa.
    isLoggedIn() {
        return !!this.getToken();
    },

    // Xóa token và thông tin người dùng (đăng xuất).
    clear() {
        [localStorage, sessionStorage].forEach((store) => {
            store.removeItem(TOKEN_KEY);
            store.removeItem(USER_KEY);
        });
    },

    // Chuyển về trang đăng nhập, ghi nhớ trang đang muốn vào
    requireLogin(returnUrl) {
        const target = returnUrl || window.location.pathname + window.location.search;
        window.location.href = pageUrl(`login.html?next=${encodeURIComponent(target)}`);
    }
};

/* ---------- Gọi API ---------- */
async function request(path, { method = 'GET', body, auth = false } = {}) {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    const token = Auth.getToken();
    if (auth || token) {
        if (token) headers.Authorization = `Bearer ${token}`;
    }

    let response;
    try {
        response = await fetch(API_BASE + path, {
            method,
            headers,
            body: body !== undefined ? JSON.stringify(body) : undefined
        });
    } catch {
        const error = new Error('Không kết nối được máy chủ. Vui lòng kiểm tra kết nối mạng.');
        error.status = 0;
        throw error;
    }

    let data = null;
    try {
        data = await response.json();
    } catch {
        data = null;
    }

    if (!response.ok) {
        // Token hết hạn: xóa phiên để người dùng đăng nhập lại
        if (response.status === 401 && auth) Auth.clear();
        const error = new Error((data && data.message) || 'Đã xảy ra lỗi, vui lòng thử lại.');
        error.status = response.status;
        error.data = data;
        throw error;
    }

    return data;
}

const Api = {
    get: (path, options) => request(path, { ...options, method: 'GET' }),
    post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
    put: (path, body, options) => request(path, { ...options, method: 'PUT', body }),
    patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
    delete: (path, options) => request(path, { ...options, method: 'DELETE' })
};

/* ---------- Hàm tiện ích dùng chung ---------- */

// Định dạng tiền Việt: 89000 -> "89.000đ"
function formatPrice(value) {
    const number = Number(value) || 0;
    return number.toLocaleString('vi-VN') + 'đ';
}

// Chống chèn mã HTML khi hiển thị dữ liệu từ máy chủ
function escapeHtml(text) {
    return String(text == null ? '' : text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// Hiện thông báo nổi ở góc màn hình
function showToast(message, type = 'success') {
    let container = document.getElementById('toastContainer');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toastContainer';
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => toast.classList.add('toast-hide'), 2600);
    setTimeout(() => toast.remove(), 3000);
}

// Khóa nút trong lúc chờ máy chủ trả lời
function setLoading(button, isLoading, loadingText = 'Đang xử lý...') {
    if (!button) return;
    if (isLoading) {
        button.dataset.originalHtml = button.innerHTML;
        button.disabled = true;
        button.innerHTML = loadingText;
    } else {
        button.disabled = false;
        if (button.dataset.originalHtml) button.innerHTML = button.dataset.originalHtml;
    }
}

window.Api = Api;
window.Auth = Auth;
window.formatPrice = formatPrice;
window.escapeHtml = escapeHtml;
window.showToast = showToast;
window.setLoading = setLoading;
