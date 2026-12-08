/* =========================================================
   Khung giao diện dùng chung: header, chân trang, bảo vệ trang
   Các phần trong thư mục js/layout/ (nạp trước file này):
   - auth-area.js
   - store-info.js
   - header-search.js
   - require-role.js
   - confirm-dialog.js
   - pagination.js
   ========================================================= */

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
