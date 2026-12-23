/* =========================================================
   Thẻ món ăn dùng chung cho trang chủ và trang thực đơn
   ========================================================= */

const PLACEHOLDER_IMAGE = '/assets/images/products/_placeholder.svg';

// Chọn lớp CSS cho nhãn món (best seller, giảm giá...).
function productLabelClass(badge) {
    const text = (badge || '').toLowerCase();
    if (text.includes('best')) return 'best';
    if (text.includes('giảm') || text.includes('sale')) return 'discount';
    return 'popular';
}

// Tạo HTML thẻ món ăn dùng ở trang chủ và thực đơn.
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

/* ---------- Khách chưa đăng nhập: bấm vào món thì mời đăng nhập ---------- */

// Hiện hộp thoại mời đăng nhập.
function showLoginPrompt(returnUrl) {
    if (document.querySelector('.login-prompt')) return;
    const next = encodeURIComponent(returnUrl);
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop login-prompt';
    backdrop.innerHTML = `
        <div class="modal" role="dialog" aria-modal="true" aria-labelledby="loginPromptTitle" style="max-width:420px; text-align:center">
            <div style="font-size:44px; color:var(--brand); margin-bottom:6px"><i class="fa-solid fa-user-lock"></i></div>
            <h3 id="loginPromptTitle">Vui lòng đăng nhập</h3>
            <p class="modal-desc">Bạn cần đăng nhập để xem chi tiết món và đặt món.
                Chưa có tài khoản? Đăng ký miễn phí chỉ trong 1 phút.</p>
            <div class="modal-actions" style="justify-content:center; flex-wrap:wrap">
                <button type="button" class="btn btn-ghost" data-action="close">Để sau</button>
                <a class="btn btn-outline" href="${pageUrl(`register.html?next=${next}`)}">Đăng ký</a>
                <a class="btn btn-primary" href="${pageUrl(`login.html?next=${next}`)}">Đăng nhập</a>
            </div>
        </div>`;
    document.body.appendChild(backdrop);
    backdrop.querySelector('a.btn-primary').focus();

    // Đóng hộp thoại.
    const close = () => {
        backdrop.remove();
        document.removeEventListener('keydown', onKey);
    };
    // Nhấn Esc để đóng.
    function onKey(event) { if (event.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    backdrop.addEventListener('click', (event) => {
        if (event.target === backdrop || event.target.dataset.action === 'close') close();
    });
}

// Bắt ở pha capture để chặn trước cả link chi tiết và nút "+" thêm vào giỏ
document.addEventListener('click', (event) => {
    if (Auth.isLoggedIn()) return;
    const target = event.target.closest('.product-card a, .product-card .add-cart');
    if (!target) return;

    event.preventDefault();
    event.stopPropagation();
    // Đăng nhập xong thì mở luôn trang món vừa chọn
    const link = new URL(target.closest('.product-card').querySelector('a[href]').href);
    showLoginPrompt(link.pathname + link.search);
}, true);

window.showLoginPrompt = showLoginPrompt;
