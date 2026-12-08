/* =========================================================
   Trang tài khoản: thông tin cá nhân, đổi mật khẩu, địa chỉ
   Các phần trong thư mục js/account/ (nạp trước file này):
   - profile.js
   - password.js
   - address-list.js
   - address-dialog.js
   ========================================================= */

const addAddressButton = document.getElementById('addAddressButton');

addAddressButton.addEventListener('click', () => openAddressDialog(null));

if (!Auth.isLoggedIn()) {
    Auth.requireLogin(pageUrl('account.html'));
} else {
    loadProfile();
    loadAddresses();
}
