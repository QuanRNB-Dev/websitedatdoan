/* =========================================================
   Trang thực đơn: lọc, tìm kiếm, sắp xếp và phân trang
   ========================================================= */

const productList = document.getElementById('productList');
const pagination = document.getElementById('pagination');
const resultCount = document.getElementById('resultCount');
const filterForm = document.getElementById('filterForm');
const filterKeyword = document.getElementById('filterKeyword');
const filterCategory = document.getElementById('filterCategory');
const filterPrice = document.getElementById('filterPrice');
const filterSort = document.getElementById('filterSort');
const filterOnSale = document.getElementById('filterOnSale');
const resetFilter = document.getElementById('resetFilter');

let currentProducts = [];

// Trạng thái bộ lọc được đồng bộ với địa chỉ trang để có thể chia sẻ liên kết
function readStateFromUrl() {
    const params = new URLSearchParams(window.location.search);
    return {
        q: params.get('q') || '',
        category: params.get('category') || '',
        price: params.get('price') || '',
        sort: params.get('sort') || 'popular',
        onSale: params.get('onSale') === '1',
        page: Number(params.get('page')) || 1
    };
}

// Ghi bộ lọc hiện tại lên URL (giữ được khi tải lại trang).
function writeStateToUrl(state, replace = false) {
    const params = new URLSearchParams();
    if (state.q) params.set('q', state.q);
    if (state.category) params.set('category', state.category);
    if (state.price) params.set('price', state.price);
    if (state.sort && state.sort !== 'popular') params.set('sort', state.sort);
    if (state.onSale) params.set('onSale', '1');
    if (state.page > 1) params.set('page', String(state.page));

    const url = `${window.location.pathname}${params.toString() ? '?' + params : ''}`;
    if (replace) window.history.replaceState(state, '', url);
    else window.history.pushState(state, '', url);
}

// Điền bộ lọc vào form.
function applyStateToForm(state) {
    filterKeyword.value = state.q;
    filterCategory.value = state.category;
    filterPrice.value = state.price;
    filterSort.value = state.sort;
    filterOnSale.checked = state.onSale;
}

// Tải danh mục vào ô lọc.
async function loadCategories(selected) {
    try {
        const result = await Api.get('/categories');
        const options = result.data
            .map((c) => `<option value="${escapeHtml(c.slug)}">${escapeHtml(c.name)} (${c.product_count})</option>`)
            .join('');
        filterCategory.innerHTML = '<option value="">Tất cả danh mục</option>' + options;
        filterCategory.value = selected || '';
    } catch {
        // Không tải được danh mục thì vẫn dùng được phần còn lại
    }
}

// Tải danh sách món theo bộ lọc và vẽ thẻ món.
async function loadProducts(state) {
    productList.innerHTML = '<p class="loading-text">Đang tải thực đơn...</p>';
    pagination.innerHTML = '';

    const params = new URLSearchParams();
    if (state.q) params.set('q', state.q);
    if (state.category) params.set('category', state.category);
    if (state.sort) params.set('sort', state.sort);
    if (state.onSale) params.set('onSale', '1');
    params.set('page', String(state.page));
    params.set('limit', '12');

    if (state.price) {
        const [min, max] = state.price.split('-');
        if (min) params.set('minPrice', min);
        if (max) params.set('maxPrice', max);
    }

    try {
        const result = await Api.get('/products?' + params.toString());
        currentProducts = result.data;

        // Cập nhật tiêu đề theo danh mục đang chọn
        const titleEl = document.getElementById('menuTitle');
        const crumbEl = document.getElementById('breadcrumbCurrent');
        if (state.category && filterCategory.selectedOptions.length) {
            const name = filterCategory.selectedOptions[0].textContent.replace(/\s*\(\d+\)$/, '');
            titleEl.textContent = name;
            crumbEl.textContent = name;
        } else if (state.onSale) {
            titleEl.textContent = 'Món đang khuyến mãi';
            crumbEl.textContent = 'Ưu đãi';
        } else {
            titleEl.textContent = 'Thực đơn';
            crumbEl.textContent = 'Thực đơn';
        }

        if (!currentProducts.length) {
            productList.innerHTML = `
                <div class="empty-state">
                    <i class="fa-solid fa-utensils"></i>
                    Không tìm thấy món ăn phù hợp với lựa chọn của bạn.
                </div>`;
            resultCount.textContent = '';
            return;
        }

        resultCount.textContent = `Tìm thấy ${result.pagination.total} món ăn.`;
        productList.innerHTML = currentProducts.map(renderProductCard).join('');
        bindAddToCart(productList, currentProducts);

        renderPagination(pagination, result.pagination, (page) => {
            const next = { ...state, page };
            writeStateToUrl(next);
            loadProducts(next);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    } catch (error) {
        productList.innerHTML = `<div class="empty-state"><i class="fa-solid fa-triangle-exclamation"></i>${escapeHtml(error.message)}</div>`;
    }
}

filterForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const state = {
        q: filterKeyword.value.trim(),
        category: filterCategory.value,
        price: filterPrice.value,
        sort: filterSort.value,
        onSale: filterOnSale.checked,
        page: 1
    };
    writeStateToUrl(state);
    loadProducts(state);
});

resetFilter.addEventListener('click', () => {
    const state = { q: '', category: '', price: '', sort: 'popular', onSale: false, page: 1 };
    applyStateToForm(state);
    writeStateToUrl(state);
    loadProducts(state);
});

window.addEventListener('popstate', () => {
    const state = readStateFromUrl();
    applyStateToForm(state);
    loadProducts(state);
});

(async function init() {
    const state = readStateFromUrl();
    await loadCategories(state.category);
    applyStateToForm(state);
    loadProducts(state);
})();
