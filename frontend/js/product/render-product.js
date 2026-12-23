/* =========================================================
   Chi tiết món: hiển thị thông tin và đánh giá
   ========================================================= */

// Tạo chuỗi sao (★☆) theo điểm.
function renderStars(value) {
    const rounded = Math.round(value || 0);
    return '★'.repeat(rounded) + '☆'.repeat(5 - rounded);
}

// Vẽ chi tiết món ăn.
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

// Vẽ danh sách đánh giá.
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
