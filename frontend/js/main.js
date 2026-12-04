/* =========================================================
   Trang chủ: danh mục nổi bật, món được yêu thích, tìm kiếm
   ========================================================= */

const categoryList = document.getElementById('categoryList');
const productList = document.getElementById('productList');
const noResult = document.getElementById('noResult');
const heroSearchForm = document.getElementById('heroSearchForm');
const heroSearch = document.getElementById('heroSearch');

let featuredProducts = [];

/* ---------- Danh mục ---------- */
async function loadCategories() {
    try {
        const result = await Api.get('/categories');
        const categories = result.data;

        if (!categories.length) {
            categoryList.innerHTML = '<p class="empty-state">Chưa có danh mục nào.</p>';
            return;
        }

        categoryList.innerHTML = categories.map((category) => `
            <a class="category-card" href="${pageUrl(`menu.html?category=${encodeURIComponent(category.slug)}`)}">
                <span>${escapeHtml(category.icon || '🍽️')}</span>
                <p>${escapeHtml(category.name)}</p>
            </a>`).join('');
    } catch (error) {
        categoryList.innerHTML = `<p class="empty-state">${escapeHtml(error.message)}</p>`;
    }
}

/* ---------- Món ăn nổi bật ---------- */
async function loadFeaturedProducts() {
    try {
        const result = await Api.get('/products/featured?limit=8');
        featuredProducts = result.data;

        if (!featuredProducts.length) {
            productList.innerHTML = '';
            noResult.textContent = 'Thực đơn chưa có món nào.';
            noResult.style.display = 'block';
            return;
        }

        noResult.style.display = 'none';
        productList.innerHTML = featuredProducts.map(renderProductCard).join('');
        bindAddToCart(productList, featuredProducts);
    } catch (error) {
        productList.innerHTML = '';
        noResult.textContent = error.message;
        noResult.style.display = 'block';
    }
}

/* ---------- Tìm kiếm ở phần đầu trang ---------- */
if (heroSearchForm) {
    heroSearchForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const keyword = heroSearch.value.trim();
        window.location.href = keyword
            ? pageUrl(`menu.html?q=${encodeURIComponent(keyword)}`)
            : pageUrl('menu.html');
    });
}

loadCategories();
loadFeaturedProducts();
