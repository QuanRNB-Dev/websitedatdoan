/* =========================================================
   Trang quản trị: quản lý thực đơn (thêm, sửa, ẩn, xóa món)
   ========================================================= */

const tableBody = document.getElementById('productTableBody');
const pagination = document.getElementById('pagination');
const filterForm = document.getElementById('filterForm');
const filterKeyword = document.getElementById('filterKeyword');
const filterCategory = document.getElementById('filterCategory');
const resetFilter = document.getElementById('resetFilter');
const addButton = document.getElementById('addProductButton');

const modal = document.getElementById('productModal');
const form = document.getElementById('productForm');
const modalTitle = document.getElementById('productModalTitle');
const errorEl = document.getElementById('productError');

let categories = [];
let currentPage = 1;
let editingId = null;
let pendingImage = null; // ảnh vừa chọn, chưa tải lên (chuỗi data:image/...;base64,...)

const PLACEHOLDER = '/assets/images/products/_placeholder.svg';
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const imageFileInput = document.getElementById('productImageFile');
const imagePreview = document.getElementById('productImagePreview');
const imageUrlInput = document.getElementById('productImage');

imagePreview.addEventListener('error', () => {
    if (!imagePreview.src.endsWith(PLACEHOLDER)) imagePreview.src = PLACEHOLDER;
});

// Chọn ảnh: kiểm tra định dạng, dung lượng và hiện ảnh xem trước
imageFileInput.addEventListener('change', () => {
    errorEl.textContent = '';
    pendingImage = null;
    const file = imageFileInput.files[0];
    if (!file) {
        imagePreview.src = imageUrlInput.value.trim() || PLACEHOLDER;
        return;
    }
    if (!IMAGE_TYPES.includes(file.type)) {
        errorEl.textContent = 'Định dạng hình ảnh không hỗ trợ (chỉ nhận .jpg, .png, .webp).';
        imageFileInput.value = '';
        return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
        errorEl.textContent = 'Hình ảnh vượt quá dung lượng cho phép (tối đa 2 MB).';
        imageFileInput.value = '';
        return;
    }
    const reader = new FileReader();
    reader.onload = () => {
        pendingImage = reader.result;
        imagePreview.src = reader.result;
    };
    reader.readAsDataURL(file);
});

// Nhập đường dẫn ảnh bằng tay thì bỏ ảnh đã chọn và xem trước theo đường dẫn
imageUrlInput.addEventListener('change', () => {
    pendingImage = null;
    imageFileInput.value = '';
    imagePreview.src = imageUrlInput.value.trim() || PLACEHOLDER;
});

async function loadCategories() {
    const result = await Api.get('/admin/categories');
    categories = result.data;

    filterCategory.innerHTML = '<option value="">Tất cả danh mục</option>' +
        categories.map((c) => `<option value="${escapeHtml(c.slug)}">${escapeHtml(c.name)}</option>`).join('');

    document.getElementById('productCategory').innerHTML =
        categories.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
}

async function loadProducts(page = 1) {
    currentPage = page;
    tableBody.innerHTML = '<tr><td colspan="6" class="loading-text">Đang tải...</td></tr>';

    const params = new URLSearchParams({ page: String(page), limit: '20' });
    if (filterKeyword.value.trim()) params.set('q', filterKeyword.value.trim());
    if (filterCategory.value) params.set('category', filterCategory.value);

    try {
        const result = await Api.get('/admin/products?' + params.toString());

        if (!result.data.length) {
            tableBody.innerHTML = '<tr><td colspan="6" class="empty-state">Chưa có món ăn nào.</td></tr>';
            pagination.innerHTML = '';
            return;
        }

        tableBody.innerHTML = result.data.map((product) => `
            <tr>
              <td>
                <div style="display:flex; align-items:center; gap:11px">
                  <img src="${escapeHtml(product.image_url || '/assets/images/products/_placeholder.svg')}"
                       alt="" width="46" height="46" style="border-radius:10px; object-fit:cover; background:#fff6ea"
                       onerror="this.src='/assets/images/products/_placeholder.svg'" />
                  <div>
                    <strong>${escapeHtml(product.name)}</strong>
                    ${product.badge ? `<br /><span class="badge badge-muted">${escapeHtml(product.badge)}</span>` : ''}
                    ${product.is_sample ? '<br /><span class="text-muted" style="font-size:12px">dữ liệu mẫu</span>' : ''}
                  </div>
                </div>
              </td>
              <td>${escapeHtml(product.category_name)}</td>
              <td class="num">${formatPrice(product.price)}</td>
              <td class="num">${product.sale_price != null ? formatPrice(product.sale_price) : '—'}</td>
              <td><span class="badge ${product.is_available ? 'badge-completed' : 'badge-muted'}">
                  ${product.is_available ? 'Đang bán' : 'Đã ẩn'}</span></td>
              <td>
                <div class="actions">
                  <button type="button" class="btn btn-ghost btn-sm" data-edit="${product.id}">Sửa</button>
                  <button type="button" class="btn btn-ghost btn-sm" data-toggle="${product.id}"
                          data-available="${product.is_available ? '1' : '0'}">
                      ${product.is_available ? 'Ẩn' : 'Hiện'}</button>
                  <button type="button" class="btn btn-ghost btn-sm" data-delete="${product.id}"
                          data-name="${escapeHtml(product.name)}" style="color:var(--danger)">Xóa</button>
                </div>
              </td>
            </tr>`).join('');

        bindRowActions(result.data);
        renderPagination(pagination, result.pagination, (next) => loadProducts(next));
    } catch (error) {
        tableBody.innerHTML = `<tr><td colspan="6" class="empty-state">${escapeHtml(error.message)}</td></tr>`;
    }
}

function bindRowActions(products) {
    tableBody.querySelectorAll('button[data-edit]').forEach((button) => {
        button.addEventListener('click', () => {
            const product = products.find((p) => p.id === Number(button.dataset.edit));
            openModal(product);
        });
    });

    tableBody.querySelectorAll('button[data-toggle]').forEach((button) => {
        button.addEventListener('click', async () => {
            const makeAvailable = button.dataset.available === '0';
            try {
                const result = await Api.patch(`/admin/products/${button.dataset.toggle}/availability`,
                    { isAvailable: makeAvailable });
                showToast(result.message, 'success');
                loadProducts(currentPage);
            } catch (error) {
                showToast(error.message, 'error');
            }
        });
    });

    tableBody.querySelectorAll('button[data-delete]').forEach((button) => {
        button.addEventListener('click', async () => {
            const confirmed = await confirmDialog({
                title: 'Xóa món ăn?',
                message: `Món "${button.dataset.name}" sẽ bị xóa khỏi hệ thống. Nếu món đã có trong đơn hàng, hãy ẩn thay vì xóa.`,
                confirmText: 'Xóa', danger: true
            });
            if (!confirmed) return;

            try {
                await Api.delete('/admin/products/' + button.dataset.delete);
                showToast('Đã xóa món ăn', 'info');
                loadProducts(currentPage);
            } catch (error) {
                showToast(error.message, 'error');
            }
        });
    });
}

function openModal(product) {
    editingId = product ? product.id : null;
    modalTitle.textContent = product ? 'Sửa món ăn' : 'Thêm món ăn';
    errorEl.textContent = '';

    document.getElementById('productName').value = product ? product.name : '';
    document.getElementById('productCategory').value = product ? product.category_id : (categories[0] || {}).id || '';
    document.getElementById('productPrice').value = product ? product.price : '';
    document.getElementById('productSalePrice').value = product && product.sale_price != null ? product.sale_price : '';
    document.getElementById('productDescription').value = product ? (product.description || '') : '';
    document.getElementById('productIngredients').value = product ? (product.ingredients || '') : '';
    document.getElementById('productImage').value = product ? (product.image_url || '') : '';
    document.getElementById('productBadge').value = product ? (product.badge || '') : '';
    document.getElementById('productAvailable').checked = product ? !!product.is_available : true;

    pendingImage = null;
    imageFileInput.value = '';
    imagePreview.src = (product && product.image_url) || PLACEHOLDER;

    modal.hidden = false;
    document.getElementById('productName').focus();
}

function closeModal() {
    modal.hidden = true;
    editingId = null;
}

form.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorEl.textContent = '';

    const salePriceRaw = document.getElementById('productSalePrice').value.trim();
    const payload = {
        name: document.getElementById('productName').value.trim(),
        categoryId: Number(document.getElementById('productCategory').value),
        price: Number(document.getElementById('productPrice').value),
        salePrice: salePriceRaw === '' ? null : Number(salePriceRaw),
        description: document.getElementById('productDescription').value.trim(),
        ingredients: document.getElementById('productIngredients').value.trim(),
        imageUrl: document.getElementById('productImage').value.trim(),
        badge: document.getElementById('productBadge').value.trim(),
        isAvailable: document.getElementById('productAvailable').checked
    };

    if (!payload.name) { errorEl.textContent = 'Tên món ăn không được bỏ trống.'; return; }
    if (payload.name.length < 2) { errorEl.textContent = 'Tên món ăn phải từ 2 ký tự trở lên.'; return; }
    if (!payload.categoryId) { errorEl.textContent = 'Vui lòng chọn danh mục.'; return; }
    if (!Number.isInteger(payload.price) || payload.price <= 0) {
        errorEl.textContent = 'Giá bán phải là số nguyên dương lớn hơn 0.'; return;
    }
    if (payload.salePrice !== null && payload.salePrice >= payload.price) {
        errorEl.textContent = 'Giá khuyến mãi phải nhỏ hơn giá gốc.'; return;
    }

    const button = form.querySelector('button[type="submit"]');
    setLoading(button, true, 'Đang lưu...');
    try {
        // Có ảnh mới thì tải lên trước, lấy đường dẫn gán cho món
        if (pendingImage) {
            const uploaded = await Api.post('/admin/uploads', { data: pendingImage });
            payload.imageUrl = uploaded.data.url;
            imageUrlInput.value = uploaded.data.url;
            pendingImage = null;
            imageFileInput.value = '';
        }

        if (editingId) await Api.put('/admin/products/' + editingId, payload);
        else await Api.post('/admin/products', payload);

        showToast(editingId ? 'Cập nhật thông tin món ăn thành công' : 'Thêm món ăn mới thành công!', 'success');
        closeModal();
        loadProducts(currentPage);
    } catch (error) {
        errorEl.textContent = error.message;
    } finally {
        setLoading(button, false);
    }
});

addButton.addEventListener('click', () => openModal(null));
document.getElementById('cancelProduct').addEventListener('click', closeModal);
modal.addEventListener('click', (event) => { if (event.target === modal) closeModal(); });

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
