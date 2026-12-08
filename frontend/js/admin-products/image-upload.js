/* =========================================================
   Quản lý thực đơn: chọn và xem trước ảnh món ăn
   ========================================================= */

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
