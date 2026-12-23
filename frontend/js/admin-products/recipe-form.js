/* =========================================================
   Quản lý thực đơn: định lượng nguyên liệu cho 1 phần món
   ========================================================= */

const recipeModal = document.getElementById('recipeModal');
const recipeBody = document.getElementById('recipeBody');
const recipeError = document.getElementById('recipeError');
const recipeTitle = document.getElementById('recipeModalTitle');
const newIngredientForm = document.getElementById('newIngredientForm');
const newIngredientName = document.getElementById('newIngredientName');
const newIngredientUnit = document.getElementById('newIngredientUnit');

let ingredientList = [];
let recipeProductId = null;

// Tạo các thẻ <option> nguyên liệu cho ô chọn.
function ingredientOptions(selectedId) {
    return '<option value="">-- Chọn nguyên liệu --</option>' + ingredientList.map((i) =>
        `<option value="${i.id}" ${i.id === Number(selectedId) ? 'selected' : ''}>${escapeHtml(i.name)}</option>`).join('');
}

// Lấy đơn vị tính của nguyên liệu theo id.
const unitOf = (id) => (ingredientList.find((i) => i.id === Number(id)) || {}).unit || '';

// Thêm một dòng nguyên liệu vào bảng định lượng.
function addRecipeRow(item = {}) {
    const row = document.createElement('tr');
    row.innerHTML = `
        <td><select class="recipe-ingredient" aria-label="Nguyên liệu">${ingredientOptions(item.ingredientId)}</select></td>
        <td><div class="recipe-qty">
              <input type="number" class="recipe-quantity" aria-label="Lượng cho 1 phần" min="0" step="any"
                     placeholder="0" value="${item.quantity != null ? item.quantity : ''}" />
              <span class="recipe-unit">${escapeHtml(unitOf(item.ingredientId)) || '—'}</span>
            </div></td>
        <td><button type="button" class="btn btn-ghost btn-sm recipe-remove" aria-label="Xóa dòng" title="Xóa dòng">
              <i class="fa-solid fa-trash-can"></i></button></td>`;
    const select = row.querySelector('select');
    select.addEventListener('change', () => { row.querySelector('.recipe-unit').textContent = unitOf(select.value) || '—'; });
    row.querySelector('button').addEventListener('click', () => row.remove());
    recipeBody.appendChild(row);
}

// Mở hộp thoại định lượng của món và tải dữ liệu.
async function openRecipe(product) {
    recipeProductId = product.id;
    recipeTitle.textContent = `Định lượng: ${product.name}`;
    recipeError.textContent = '';
    recipeBody.innerHTML = '<tr><td colspan="3" class="loading-text">Đang tải...</td></tr>';
    recipeModal.hidden = false;

    try {
        const [ingredients, recipe] = await Promise.all([
            Api.get('/admin/ingredients'),
            Api.get(`/admin/products/${product.id}/recipe`)
        ]);
        ingredientList = ingredients.data;
        recipeBody.innerHTML = '';
        recipe.data.forEach((item) => addRecipeRow(item));
        if (!recipe.data.length) addRecipeRow();
    } catch (error) {
        recipeBody.innerHTML = '';
        recipeError.textContent = error.message;
    }
}

// Đóng hộp thoại định lượng.
function closeRecipe() {
    recipeModal.hidden = true;
    recipeProductId = null;
}

document.getElementById('addRecipeRow').addEventListener('click', () => addRecipeRow());

newIngredientForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    recipeError.textContent = '';
    try {
        const result = await Api.post('/admin/ingredients', {
            name: newIngredientName.value, unit: newIngredientUnit.value
        });
        ingredientList.push(result.data);
        ingredientList.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
        // Cập nhật danh sách chọn ở các dòng đang có, giữ nguyên lựa chọn
        recipeBody.querySelectorAll('select.recipe-ingredient').forEach((select) => {
            select.innerHTML = ingredientOptions(select.value);
        });
        addRecipeRow({ ingredientId: result.data.id });
        newIngredientName.value = '';
        newIngredientUnit.value = '';
        showToast(result.message, 'success');
    } catch (error) {
        recipeError.textContent = error.message;
    }
});

document.getElementById('saveRecipe').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    // Bỏ qua dòng trống hoàn toàn
    const items = [...recipeBody.querySelectorAll('tr')]
        .map((row) => ({
            ingredientId: row.querySelector('.recipe-ingredient') ? row.querySelector('.recipe-ingredient').value : '',
            quantity: row.querySelector('.recipe-quantity') ? row.querySelector('.recipe-quantity').value : ''
        }))
        .filter((item) => item.ingredientId || item.quantity)
        .map((item) => ({ ingredientId: Number(item.ingredientId), quantity: Number(item.quantity) }));

    setLoading(button, true, 'Đang lưu...');
    try {
        const result = await Api.put(`/admin/products/${recipeProductId}/recipe`, { items });
        showToast(result.message, 'success');
        closeRecipe();
    } catch (error) {
        recipeError.textContent = error.message;
    } finally {
        setLoading(button, false);
    }
});

document.getElementById('cancelRecipe').addEventListener('click', closeRecipe);
recipeModal.addEventListener('click', (event) => { if (event.target === recipeModal) closeRecipe(); });
