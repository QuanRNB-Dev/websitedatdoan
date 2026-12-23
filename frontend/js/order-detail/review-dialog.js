/* =========================================================
   Chi tiết đơn hàng: hộp thoại đánh giá món
   ========================================================= */

// Mở hộp thoại chấm sao và viết nhận xét cho một món.
function openReviewDialog(productId, productName, orderIdValue) {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
        <div class="modal" role="dialog" aria-modal="true">
            <h3>Đánh giá món ăn</h3>
            <p class="modal-desc">${escapeHtml(productName)}</p>
            <div class="field">
                <label>Số sao</label>
                <div class="star-input" id="starInput">
                    ${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-value="${n}">★</button>`).join('')}
                </div>
            </div>
            <div class="field">
                <label for="reviewComment">Nhận xét (không bắt buộc)</label>
                <textarea id="reviewComment" placeholder="Chia sẻ cảm nhận của bạn..."></textarea>
            </div>
            <p class="form-error" id="reviewError"></p>
            <div class="modal-actions">
                <button type="button" class="btn btn-ghost" data-action="cancel">Hủy</button>
                <button type="button" class="btn btn-primary" data-action="submit">Gửi đánh giá</button>
            </div>
        </div>`;

    document.body.appendChild(backdrop);

    let rating = 0;
    const starButtons = backdrop.querySelectorAll('#starInput button');
    starButtons.forEach((button) => {
        button.addEventListener('click', () => {
            rating = Number(button.dataset.value);
            starButtons.forEach((b) => b.classList.toggle('on', Number(b.dataset.value) <= rating));
        });
    });

    backdrop.addEventListener('click', async (event) => {
        if (event.target === backdrop || event.target.dataset.action === 'cancel') {
            backdrop.remove();
            return;
        }
        if (event.target.dataset.action !== 'submit') return;

        const errorEl = backdrop.querySelector('#reviewError');
        if (rating < 1) {
            errorEl.textContent = 'Vui lòng chọn số sao.';
            return;
        }

        const button = event.target;
        setLoading(button, true, 'Đang gửi...');
        try {
            await Api.post('/account/reviews', {
                productId, orderId: orderIdValue, rating,
                comment: backdrop.querySelector('#reviewComment').value.trim()
            });
            backdrop.remove();
            showToast('Cảm ơn bạn đã đánh giá!', 'success');
            load();
        } catch (error) {
            errorEl.textContent = error.message;
            setLoading(button, false);
        }
    });
}
