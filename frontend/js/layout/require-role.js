/* =========================================================
   Khung giao diện: bảo vệ trang theo vai trò
   ========================================================= */

// Chặn trang nếu chưa đăng nhập hoặc không đúng vai trò.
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
