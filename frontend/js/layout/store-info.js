/* =========================================================
   Khung giao diện: thông tin cửa hàng ở chân trang
   ========================================================= */

// Tải thông tin cửa hàng và hiển thị ở footer.
async function renderStoreInfo() {
    const addressEl = document.getElementById('footerAddress');
    if (!addressEl) return;

    try {
        const result = await Api.get('/store');
        const store = result.data;
        if (!store) {
            addressEl.textContent = 'Chưa có thông tin cửa hàng.';
            return;
        }

        addressEl.textContent = store.address;

        const contactEl = document.getElementById('footerContact');
        if (contactEl) contactEl.textContent = `Điện thoại: ${store.phone} · Email: ${store.email}`;

        const hoursEl = document.getElementById('footerHours');
        if (hoursEl) {
            hoursEl.textContent =
                `Giờ mở cửa: ${store.openTime.slice(0, 5)} - ${store.closeTime.slice(0, 5)}` +
                ` · Phí giao hàng: ${formatPrice(store.deliveryFee)}`;
        }

        if (!store.isOpen) showStoreClosedBanner();
    } catch {
        addressEl.textContent = 'Không tải được thông tin cửa hàng.';
    }
}

// Hiện dải thông báo khi cửa hàng tạm đóng.
function showStoreClosedBanner() {
    if (document.querySelector('.store-closed-banner')) return;
    const banner = document.createElement('div');
    banner.className = 'store-closed-banner';
    banner.innerHTML = '<i class="fa-solid fa-circle-exclamation"></i> Cửa hàng đang tạm ngưng nhận đơn. Bạn vẫn có thể xem thực đơn.';
    const container = document.querySelector('.page-container') || document.body;
    container.insertBefore(banner, container.firstChild);
}
