/* =========================================================
   Quản lý thực đơn: bảng danh sách món
   ========================================================= */

// Tải danh sách món theo trang và vẽ bảng.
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
                  <button type="button" class="btn btn-ghost btn-sm" data-recipe="${product.id}">Định lượng</button>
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

// Gắn sự kiện sửa, ẩn/hiện, định lượng, xóa cho từng dòng.
function bindRowActions(products) {
    tableBody.querySelectorAll('button[data-edit]').forEach((button) => {
        button.addEventListener('click', () => {
            const product = products.find((p) => p.id === Number(button.dataset.edit));
            openModal(product);
        });
    });

    tableBody.querySelectorAll('button[data-recipe]').forEach((button) => {
        button.addEventListener('click', () => {
            openRecipe(products.find((p) => p.id === Number(button.dataset.recipe)));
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
