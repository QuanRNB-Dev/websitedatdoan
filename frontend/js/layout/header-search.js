/* =========================================================
   Khung giao diện: ô tìm kiếm trên header
   ========================================================= */

// Gắn ô tìm kiếm trên header: chuyển sang trang thực đơn với từ khóa.
function bindHeaderSearch() {
    const form = document.getElementById('headerSearchForm');
    const input = document.getElementById('headerSearch');
    if (!form || !input) return;

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const keyword = input.value.trim();
        window.location.href = keyword
            ? pageUrl(`menu.html?q=${encodeURIComponent(keyword)}`)
            : pageUrl('menu.html');
    });
}
