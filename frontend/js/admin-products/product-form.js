/* =========================================================
   Quản lý thực đơn: hộp thoại thêm / sửa món
   ========================================================= */

const modal = document.getElementById('productModal');
const form = document.getElementById('productForm');
const modalTitle = document.getElementById('productModalTitle');
const errorEl = document.getElementById('productError');

let editingId = null;

// Mở hộp thoại thêm/sửa món ăn.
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

// Đóng hộp thoại món ăn.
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

document.getElementById('cancelProduct').addEventListener('click', closeModal);
modal.addEventListener('click', (event) => { if (event.target === modal) closeModal(); });
