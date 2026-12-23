/* =========================================================
   Chi tiết đơn hàng: hủy đơn, nhận hàng và các nút bấm
   ========================================================= */

// Gắn sự kiện hủy đơn, xác nhận đã nhận, đánh giá món.
function bindActions(order) {
    const cancelButton = document.getElementById('cancelButton');
    if (cancelButton) {
        cancelButton.addEventListener('click', async () => {
            const result = await confirmDialog({
                title: 'Hủy đơn hàng?',
                message: `Bạn có chắc muốn hủy đơn ${order.orderCode}? Thao tác này không thể hoàn tác.`,
                confirmText: 'Hủy đơn', cancelText: 'Không',
                danger: true, requireReason: true, reasonLabel: 'Lý do hủy'
            });
            if (!result) return;

            try {
                await Api.patch(`/orders/${order.id}/cancel`, { reason: result.reason });
                showToast('Đã hủy đơn hàng', 'success');
                load();
            } catch (error) {
                showToast(error.message, 'error');
            }
        });
    }

    const confirmButton = document.getElementById('confirmButton');
    if (confirmButton) {
        confirmButton.addEventListener('click', async () => {
            const confirmed = await confirmDialog({
                title: 'Xác nhận đã nhận hàng?',
                message: 'Đơn hàng sẽ chuyển sang trạng thái Hoàn thành.',
                confirmText: 'Đã nhận hàng'
            });
            if (!confirmed) return;

            try {
                await Api.patch(`/orders/${order.id}/received`, {});
                showToast('Cảm ơn bạn đã xác nhận!', 'success');
                load();
            } catch (error) {
                showToast(error.message, 'error');
            }
        });
    }

    detailContainer.querySelectorAll('button[data-review]').forEach((button) => {
        button.addEventListener('click', () => openReviewDialog(
            Number(button.dataset.review), button.dataset.name, order.id));
    });
}
