/* =========================================================
   Khung giao diện: hộp thoại xác nhận
   ========================================================= */

// Hiện hộp thoại xác nhận, trả về Promise với lựa chọn của người dùng.
function confirmDialog({ title, message, confirmText = 'Đồng ý', cancelText = 'Hủy', showCancel = true, danger = false, requireReason = false, reasonLabel = 'Lý do' }) {
    return new Promise((resolve) => {
        const backdrop = document.createElement('div');
        backdrop.className = 'modal-backdrop';
        backdrop.innerHTML = `
            <div class="modal" role="dialog" aria-modal="true">
                <h3>${escapeHtml(title)}</h3>
                <p class="modal-desc">${escapeHtml(message)}</p>
                ${requireReason ? `
                <div class="field">
                    <label for="dialogReason">${escapeHtml(reasonLabel)}</label>
                    <textarea id="dialogReason" placeholder="Nhập ${escapeHtml(reasonLabel.toLowerCase())}..."></textarea>
                    <p class="form-error" id="dialogError"></p>
                </div>` : ''}
                <div class="modal-actions">
                    ${showCancel ? `<button type="button" class="btn btn-ghost" data-action="cancel">${escapeHtml(cancelText)}</button>` : ''}
                    <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-action="ok">${escapeHtml(confirmText)}</button>
                </div>
            </div>`;

        document.body.appendChild(backdrop);
        const reasonInput = backdrop.querySelector('#dialogReason');
        if (reasonInput) reasonInput.focus();

        // Đóng hộp thoại và trả kết quả.
        const close = (value) => {
            backdrop.remove();
            document.removeEventListener('keydown', onKey);
            resolve(value);
        };

        // Nhấn Esc để đóng.
        function onKey(event) {
            if (event.key === 'Escape') close(null);
        }
        document.addEventListener('keydown', onKey);

        backdrop.addEventListener('click', (event) => {
            if (event.target === backdrop) close(null);

            const action = event.target.dataset.action;
            if (action === 'cancel') close(null);
            if (action === 'ok') {
                if (requireReason) {
                    const reason = reasonInput.value.trim();
                    if (reason.length < 3) {
                        backdrop.querySelector('#dialogError').textContent = 'Vui lòng nhập ít nhất 3 ký tự.';
                        reasonInput.focus();
                        return;
                    }
                    close({ reason });
                    return;
                }
                close({ reason: null });
            }
        });
    });
}
