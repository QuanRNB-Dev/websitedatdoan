/* =========================================================
   Trang quản trị: quản lý thực đơn (thêm, sửa, ẩn, xóa món)
   Các phần trong thư mục js/admin-products/ (nạp trước file này):
   - image-upload.js
   - product-table.js
   - product-form.js
   - recipe-form.js
   ========================================================= */

const tableBody = document.getElementById('productTableBody');
const pagination = document.getElementById('pagination');
const filterForm = document.getElementById('filterForm');
const filterKeyword = document.getElementById('filterKeyword');
const filterCategory = document.getElementById('filterCategory');
const resetFilter = document.getElementById('resetFilter');
const addButton = document.getElementById('addProductButton');

let categories = [];
let currentPage = 1;

// Tải danh mục để dùng trong bộ lọc và form món ăn.
async function loadCategories() {
    const result = await Api.get('/admin/categories');
    categories = result.data;

    filterCategory.innerHTML = '<option value="">Tất cả danh mục</option>' +
        categories.map((c) => `<option value="${escapeHtml(c.slug)}">${escapeHtml(c.name)}</option>`).join('');

    document.getElementById('productCategory').innerHTML =
        categories.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
}

addButton.addEventListener('click', () => openModal(null));

filterForm.addEventListener('submit', (event) => { event.preventDefault(); loadProducts(1); });
resetFilter.addEventListener('click', () => {
    filterKeyword.value = '';
    filterCategory.value = '';
    loadProducts(1);
});

(async function init() {
    if (!await requireRole('admin')) return;
    await loadCategories();
    loadProducts();
})();
