/* =========================================================
   Thẻ món ăn dùng chung cho trang chủ và trang thực đơn
   ========================================================= */

const PLACEHOLDER_IMAGE = '/assets/images/products/_placeholder.svg';

function productLabelClass(badge) {
    const text = (badge || '').toLowerCase();
    if (text.includes('best')) return 'best';
    if (text.includes('giảm') || text.includes('sale')) return 'discount';
    return 'popular';
}

function renderProductCard(product) {
    const hasSale = product.sale_price != null;
    const image = product.image_url || PLACEHOLDER_IMAGE;
    const label = product.badge
        ? `<span class="product-label ${productLabelClass(product.badge)}">${escapeHtml(product.badge)}</span>`
        : '';
    const soldOut = !product.is_available
        ? '<span class="product-label" style="background:#8a6a52">Hết hàng</span>'
        : '';

    const price = hasSale
        ? `<del>${formatPrice(product.price)}</del> ${formatPrice(product.sale_price)}`
        : formatPrice(product.price);

    return `
    <article class="product-card" data-slug="${escapeHtml(product.slug)}">
      <div class="product-image">
        ${label || soldOut}
        <a href="${pageUrl(`product.html?slug=${encodeURIComponent(product.slug)}`)}">
          <img src="${escapeHtml(image)}" alt="${escapeHtml(product.name)}" loading="lazy"
               onerror="this.src='${PLACEHOLDER_IMAGE}'" />
        </a>
      </div>
      <div class="product-info">
        <h4><a href="${pageUrl(`product.html?slug=${encodeURIComponent(product.slug)}`)}">${escapeHtml(product.name)}</a></h4>
        <p>${escapeHtml((product.description || '').slice(0, 60))}</p>
        <div class="product-bottom">
          <span class="price">${price}</span>
          <button type="button" class="add-cart" data-id="${product.id}"
                  ${product.is_available ? '' : 'disabled'}
                  aria-label="Thêm ${escapeHtml(product.name)} vào giỏ hàng">
            <i class="fa-solid fa-plus"></i>
          </button>
        </div>
      </div>
    </article>`;
}

// Gắn sự kiện "thêm vào giỏ" cho toàn bộ thẻ trong một vùng
function bindAddToCart(container, products) {
    container.querySelectorAll('.add-cart').forEach((button) => {
        button.addEventListener('click', async () => {
            const id = Number(button.dataset.id);
            const product = products.find((p) => p.id === id);
            if (!product) return;

            button.disabled = true;
            try {
                await Cart.add(product, 1);
                showToast(`Đã thêm "${product.name}" vào giỏ hàng`, 'success');
            } catch (error) {
                showToast(error.message, 'error');
            } finally {
                button.disabled = false;
            }
        });
    });
}

window.renderProductCard = renderProductCard;
window.bindAddToCart = bindAddToCart;
window.PLACEHOLDER_IMAGE = PLACEHOLDER_IMAGE;
