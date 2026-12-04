/* =========================================================
   Trang liên hệ: hiển thị thông tin cửa hàng
   ========================================================= */

const storeInfo = document.getElementById('storeInfo');

(async function load() {
    try {
        const result = await Api.get('/store');
        const store = result.data;

        if (!store) {
            storeInfo.innerHTML = '<p class="text-muted">Chưa có thông tin cửa hàng.</p>';
            return;
        }

        storeInfo.innerHTML = `
            <p style="font-size:19px; font-weight:800; margin-bottom:12px">${escapeHtml(store.name)}</p>
            <p style="margin-bottom:9px"><i class="fa-solid fa-location-dot" style="color:var(--brand); width:22px"></i>
               ${escapeHtml(store.address)}</p>
            <p style="margin-bottom:9px"><i class="fa-solid fa-phone" style="color:var(--brand); width:22px"></i>
               ${escapeHtml(store.phone)}</p>
            <p style="margin-bottom:9px"><i class="fa-solid fa-envelope" style="color:var(--brand); width:22px"></i>
               ${escapeHtml(store.email)}</p>
            <p style="margin-bottom:9px"><i class="fa-solid fa-clock" style="color:var(--brand); width:22px"></i>
               ${escapeHtml(store.openTime.slice(0, 5))} - ${escapeHtml(store.closeTime.slice(0, 5))} hằng ngày</p>
            <p style="margin-bottom:14px"><i class="fa-solid fa-truck" style="color:var(--brand); width:22px"></i>
               Phí giao hàng: ${formatPrice(store.deliveryFee)}</p>
            <p><span class="badge ${store.isOpen ? 'badge-completed' : 'badge-cancelled'}">
               ${store.isOpen ? 'Đang mở cửa' : 'Tạm ngưng nhận đơn'}</span></p>`;
    } catch (error) {
        storeInfo.innerHTML = `<p class="text-muted">${escapeHtml(error.message)}</p>`;
    }
})();
