/* =========================================================
   Trang quản trị: quản lý danh mục món ăn
   ========================================================= */

const tableBody = document.getElementById('categoryTableBody');
const modal = document.getElementById('categoryModal');
const form = document.getElementById('categoryForm');
const modalTitle = document.getElementById('categoryModalTitle');
const errorEl = document.getElementById('categoryError');

let editingId = null;
let categories = [];

// Tải danh sách danh mục và vẽ bảng.
async function load() {
    tableBody.innerHTML = '<tr><td colspan="7" class="loading-text">Đang tải...</td></tr>';
    try {
        const result = await Api.get('/admin/categories');
        categories = result.data;

        if (!categories.length) {
            tableBody.innerHTML = '<tr><td colspan="7" class="empty-state">Chưa có danh mục nào.</td></tr>';
            return;
        }

        tableBody.innerHTML = categories.map((category) => `
            <tr>
              <td style="font-size:24px">${escapeHtml(category.icon || '🍽️')}</td>
              <td><strong>${escapeHtml(category.name)}</strong></td>
              <td class="text-muted">${escapeHtml(category.slug)}</td>
              <td class="num">${category.product_count}</td>
              <td class="num">${category.sort_order}</td>
              <td><span class="badge ${category.is_active ? 'badge-completed' : 'badge-muted'}">
                  ${category.is_active ? 'Hiển thị' : 'Đã ẩn'}</span></td>
              <td>
                <div class="actions">
                  <button type="button" class="btn btn-ghost btn-sm" data-edit="${category.id}">Sửa</button>
                  <button type="button" class="btn btn-ghost btn-sm" data-delete="${category.id}"
                          data-name="${escapeHtml(category.name)}" style="color:var(--danger)">Xóa</button>
                </div>
              </td>
            </tr>`).join('');

        tableBody.querySelectorAll('button[data-edit]').forEach((button) => {
            button.addEventListener('click', () => {
                openModal(categories.find((c) => c.id === Number(button.dataset.edit)));
            });
        });

        tableBody.querySelectorAll('button[data-delete]').forEach((button) => {
            button.addEventListener('click', async () => {
                const confirmed = await confirmDialog({
                    title: 'Xóa danh mục?',
                    message: `Danh mục "${button.dataset.name}" sẽ bị xóa. Chỉ xóa được khi danh mục không còn món ăn.`,
                    confirmText: 'Xóa', danger: true
                });
                if (!confirmed) return;

                try {
                    await Api.delete('/admin/categories/' + button.dataset.delete);
                    showToast('Đã xóa danh mục', 'info');
                    load();
                } catch (error) {
                    showToast(error.message, 'error');
                }
            });
        });
    } catch (error) {
        tableBody.innerHTML = `<tr><td colspan="7" class="empty-state">${escapeHtml(error.message)}</td></tr>`;
    }
}

// Mở hộp thoại thêm/sửa danh mục.
function openModal(category) {
    editingId = category ? category.id : null;
    modalTitle.textContent = category ? 'Sửa danh mục' : 'Thêm danh mục';
    errorEl.textContent = '';

    document.getElementById('categoryName').value = category ? category.name : '';
    document.getElementById('categoryIcon').value = category ? (category.icon || '') : '';
    document.getElementById('categorySort').value = category ? category.sort_order : categories.length + 1;
    document.getElementById('categoryActive').checked = category ? !!category.is_active : true;

    modal.hidden = false;
    document.getElementById('categoryName').focus();
}

// Đóng hộp thoại danh mục.
function closeModal() {
    modal.hidden = true;
    editingId = null;
}

form.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorEl.textContent = '';

    const payload = {
        name: document.getElementById('categoryName').value.trim(),
        icon: document.getElementById('categoryIcon').value.trim(),
        sortOrder: Number(document.getElementById('categorySort').value) || 0,
        isActive: document.getElementById('categoryActive').checked
    };

    if (payload.name.length < 2) {
        errorEl.textContent = 'Tên danh mục phải có ít nhất 2 ký tự.';
        return;
    }

    const button = form.querySelector('button[type="submit"]');
    setLoading(button, true, 'Đang lưu...');
    try {
        if (editingId) await Api.put('/admin/categories/' + editingId, payload);
        else await Api.post('/admin/categories', payload);

        showToast(editingId ? 'Đã cập nhật danh mục' : 'Đã thêm danh mục', 'success');
        closeModal();
        load();
    } catch (error) {
        errorEl.textContent = error.message;
    } finally {
        setLoading(button, false);
    }
});

document.getElementById('addCategoryButton').addEventListener('click', () => openModal(null));
document.getElementById('cancelCategory').addEventListener('click', closeModal);
modal.addEventListener('click', (event) => { if (event.target === modal) closeModal(); });

(async function init() {
    if (!await requireRole('admin')) return;
    load();
})();
