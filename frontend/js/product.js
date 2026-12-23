/* =========================================================
   Trang chi tiết món ăn
   Các phần trong thư mục js/product/ (nạp trước file này):
   - product-options.js
   - render-product.js
   - product-actions.js
   ========================================================= */

const detailContainer = document.getElementById('productDetail');
const reviewsSection = document.getElementById('reviewsSection');
const reviewList = document.getElementById('reviewList');
const relatedSection = document.getElementById('relatedSection');
const relatedList = document.getElementById('relatedList');

const slug = new URLSearchParams(window.location.search).get('slug');

// Tải chi tiết món theo slug trên URL và hiển thị.
async function loadProduct() {
    if (!slug) {
        detailContainer.innerHTML = '<div class="empty-state"><i class="fa-solid fa-triangle-exclamation"></i>Thiếu thông tin món ăn.</div>';
        return;
    }

    try {
        const result = await Api.get('/products/' + encodeURIComponent(slug));
        const product = result.data;

        document.title = `McDonald's - ${product.name}`;
        document.getElementById('breadcrumbCurrent').textContent = product.name;
        detailContainer.innerHTML = renderDetail(product);

        if (product.is_available) bindActions(product);

        reviewsSection.hidden = false;
        renderReviews(product.reviews || []);

        if (product.related && product.related.length) {
            relatedSection.hidden = false;
            relatedList.innerHTML = product.related.map(renderProductCard).join('');
            bindAddToCart(relatedList, product.related);
        }
    } catch (error) {
        detailContainer.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-triangle-exclamation"></i>
                ${escapeHtml(error.message)}
                <a href="${pageUrl(`menu.html`)}" class="btn btn-primary">Về thực đơn</a>
            </div>`;
    }
}

loadProduct();
