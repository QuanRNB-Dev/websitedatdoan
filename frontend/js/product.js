/* =========================================================
   Trang chi tiết món ăn
   ========================================================= */

const detailContainer = document.getElementById('productDetail');
const reviewsSection = document.getElementById('reviewsSection');
const reviewList = document.getElementById('reviewList');
const relatedSection = document.getElementById('relatedSection');
const relatedList = document.getElementById('relatedList');

const slug = new URLSearchParams(window.location.search).get('slug');

function renderStars(value) {
    const rounded = Math.round(value || 0);
    return '★'.repeat(rounded) + '☆'.repeat(5 - rounded);
}

// Khu vực tùy chỉnh món: radio cho nhóm chọn 1, checkbox cho nhóm chọn nhiều
function renderOptions(groups) {
    if (!groups || !groups.length) return '';
    return `
      <div class="product-options" id="productOptions">
        <h3 style="font-size:17px; margin:18px 0 4px"><i class="fa-solid fa-sliders"></i> Tùy chỉnh món</h3>
        ${groups.map((group) => `
          <fieldset style="border:2px solid var(--line); border-radius:14px; padding:10px 14px; margin-top:10px">
            <legend style="font-weight:800; padding:0 6px">
              ${escapeHtml(group.label)}
              <span class="text-muted" style="font-weight:600; font-size:13px">
                ${group.type === 'single' ? '(chọn 1)' : '(không bắt buộc)'}</span>
            </legend>
            <div style="display:flex; flex-wrap:wrap; gap:8px 18px">
              ${group.choices.map((choice) => `
                <label class="checkbox-row" style="cursor:pointer; margin:0">
                  <input type="${group.type === 'single' ? 'radio' : 'checkbox'}"
                         name="opt-${escapeHtml(group.id)}" value="${escapeHtml(choice.id)}"
                         data-group="${escapeHtml(group.id)}"
                         ${group.type === 'single' && choice.default ? 'checked' : ''} />
                  <span>${escapeHtml(choice.label)}${choice.price > 0
                      ? ` <span class="text-muted">(+${formatPrice(choice.price)})</span>` : ''}</span>
                </label>`).join('')}
            </div>
          </fieldset>`).join('')}
      </div>`;
}

// Đọc các tùy chọn đang được chọn trên form
function readSelections(groups) {
    const selections = {};
    (groups || []).forEach((group) => {
        const checked = [...document.querySelectorAll(`input[data-group="${CSS.escape(group.id)}"]:checked`)]
            .map((input) => input.value);
        selections[group.id] = group.type === 'single' ? checked[0] : checked;
    });
    return selections;
}

function renderDetail(product) {
    const hasSale = product.sale_price != null;
    const image = product.image_url || PLACEHOLDER_IMAGE;

    const ratingHtml = product.rating && product.rating.count
        ? `<p class="text-muted" style="margin-bottom:14px">
             <span class="stars">${renderStars(product.rating.average)}</span>
             ${product.rating.average}/5 · ${product.rating.count} đánh giá
           </p>`
        : '<p class="text-muted" style="margin-bottom:14px">Chưa có đánh giá</p>';

    return `
    <div class="card" style="display:grid; grid-template-columns: minmax(260px, 420px) 1fr; gap:32px; align-items:start">
      <div>
        <img src="${escapeHtml(image)}" alt="${escapeHtml(product.name)}"
             style="width:100%; border-radius:16px; background:#fff6ea"
             onerror="this.src='${PLACEHOLDER_IMAGE}'" />
      </div>
      <div>
        <p class="text-muted" style="font-weight:700; text-transform:uppercase; font-size:13px; letter-spacing:.5px">
          ${escapeHtml(product.category_name)}
        </p>
        <h1 class="page-title" style="margin:6px 0 10px">${escapeHtml(product.name)}</h1>
        ${ratingHtml}

        <p style="font-size:30px; font-weight:900; color:var(--brand); margin-bottom:6px">
          <span id="productPrice">${formatPrice(hasSale ? product.sale_price : product.price)}</span>
          ${hasSale ? `<del style="font-size:19px; color:#b9a18b; font-weight:600; margin-left:10px">${formatPrice(product.price)}</del>` : ''}
        </p>
        ${hasSale ? `<p class="badge badge-completed" style="margin-bottom:14px">Tiết kiệm ${formatPrice(product.price - product.sale_price)}</p>` : ''}

        <p class="text-muted" style="margin:14px 0; line-height:1.6">
          ${escapeHtml(product.description || 'Chưa có mô tả cho món này.')}
        </p>

        ${product.ingredients ? `
        <p style="margin-bottom:18px">
          <strong>Thành phần:</strong>
          <span class="text-muted">${escapeHtml(product.ingredients)}</span>
        </p>` : ''}

        ${product.is_available ? renderOptions(product.options) : ''}

        ${product.is_available ? `
        <p class="text-muted" id="optionsSummary" style="margin-top:12px; font-size:14px" hidden></p>
        <div style="display:flex; gap:14px; align-items:center; flex-wrap:wrap; margin-top:22px">
          <div class="qty-control">
            <button type="button" id="decreaseQty" aria-label="Giảm số lượng">−</button>
            <input type="number" id="quantity" value="1" min="1" max="${MAX_ITEM_QUANTITY}" aria-label="Số lượng" />
            <button type="button" id="increaseQty" aria-label="Tăng số lượng">+</button>
          </div>
          <button type="button" class="btn btn-primary" id="addToCartButton">
            <i class="fa-solid fa-cart-plus"></i> Thêm vào giỏ hàng
          </button>
          <button type="button" class="btn btn-outline" id="buyNowButton">Đặt ngay</button>
        </div>` : `
        <p class="badge badge-cancelled" style="margin-top:20px">Món ăn hiện đã ngừng phục vụ</p>`}
      </div>
    </div>`;
}

function renderReviews(reviews) {
    if (!reviews.length) {
        reviewList.innerHTML = '<p class="text-muted">Chưa có đánh giá nào cho món ăn này.</p>';
        return;
    }

    reviewList.innerHTML = reviews.map((review) => `
        <div style="padding:16px 0; border-bottom:1px solid var(--line)">
            <div class="flex-between" style="margin-bottom:6px">
                <strong>${escapeHtml(review.user_name)}</strong>
                <span class="text-muted" style="font-size:13.5px">
                    ${new Date(review.created_at).toLocaleDateString('vi-VN')}
                </span>
            </div>
            <p class="stars" style="margin-bottom:6px">${renderStars(review.rating)}</p>
            ${review.comment ? `<p class="text-muted">${escapeHtml(review.comment)}</p>` : ''}
        </div>`).join('');
}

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

function bindActions(product) {
    const quantityInput = document.getElementById('quantity');
    const groups = product.options || [];
    const basePrice = product.sale_price != null ? product.sale_price : product.price;

    // Cập nhật giá ngay khi khách đổi tùy chọn có tính phí
    function currentChoice() {
        return groups.length ? CartOptions.describe(groups, readSelections(groups)) : null;
    }
    function refreshPrice() {
        const chosen = currentChoice();
        const extra = chosen ? chosen.extraPrice : 0;
        document.getElementById('productPrice').textContent = formatPrice(basePrice + extra);
        const summary = document.getElementById('optionsSummary');
        if (summary && chosen) {
            summary.hidden = !chosen.text;
            summary.textContent = chosen.text ? `Bạn chọn: ${chosen.text}` : '';
        }
    }
    const optionsBox = document.getElementById('productOptions');
    if (optionsBox) optionsBox.addEventListener('change', refreshPrice);
    refreshPrice();

    const clamp = () => {
        let value = Number(quantityInput.value) || 1;
        if (value > MAX_ITEM_QUANTITY) showToast(MAX_QUANTITY_MESSAGE, 'error');
        value = Math.min(Math.max(Math.floor(value), 1), MAX_ITEM_QUANTITY);
        quantityInput.value = value;
        return value;
    };

    document.getElementById('decreaseQty').addEventListener('click', () => {
        quantityInput.value = Math.max(Number(quantityInput.value) - 1, 1);
    });
    document.getElementById('increaseQty').addEventListener('click', () => {
        const next = Number(quantityInput.value) + 1;
        if (next > MAX_ITEM_QUANTITY) {
            showToast(MAX_QUANTITY_MESSAGE, 'error');
            return;
        }
        quantityInput.value = next;
    });
    quantityInput.addEventListener('change', clamp);

    async function addToCart() {
        const quantity = clamp();
        await Cart.add(product, quantity, currentChoice());
    }

    document.getElementById('addToCartButton').addEventListener('click', async (event) => {
        const button = event.currentTarget;
        setLoading(button, true, 'Đang thêm...');
        try {
            await addToCart();
            showToast('Thêm món ăn vào giỏ hàng thành công', 'success');
        } catch (error) {
            showToast(error.message, 'error');
        } finally {
            setLoading(button, false);
        }
    });

    document.getElementById('buyNowButton').addEventListener('click', async (event) => {
        const button = event.currentTarget;
        setLoading(button, true, 'Đang xử lý...');
        try {
            await addToCart();
            window.location.href = pageUrl('cart.html');
        } catch (error) {
            showToast(error.message, 'error');
            setLoading(button, false);
        }
    });
}

loadProduct();
