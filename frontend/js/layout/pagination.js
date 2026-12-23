/* =========================================================
   Khung giao diện: phân trang
   ========================================================= */

// Vẽ nút phân trang và gọi onChange khi chọn trang.
function renderPagination(container, pagination, onChange) {
    if (!container) return;
    const { page, totalPages } = pagination;

    if (!totalPages || totalPages <= 1) {
        container.innerHTML = '';
        return;
    }

    const pages = [];
    // Thêm số trang vào danh sách nếu hợp lệ và chưa có.
    const push = (n) => { if (!pages.includes(n) && n >= 1 && n <= totalPages) pages.push(n); };
    push(1);
    for (let i = page - 1; i <= page + 1; i += 1) push(i);
    push(totalPages);
    pages.sort((a, b) => a - b);

    let html = `<button type="button" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>
        <i class="fa-solid fa-chevron-left"></i></button>`;

    let previous = 0;
    pages.forEach((n) => {
        if (n - previous > 1) html += '<button type="button" disabled>...</button>';
        html += `<button type="button" data-page="${n}" class="${n === page ? 'active' : ''}">${n}</button>`;
        previous = n;
    });

    html += `<button type="button" data-page="${page + 1}" ${page >= totalPages ? 'disabled' : ''}>
        <i class="fa-solid fa-chevron-right"></i></button>`;

    container.innerHTML = html;
    container.querySelectorAll('button[data-page]').forEach((button) => {
        button.addEventListener('click', () => {
            const target = Number(button.dataset.page);
            if (target >= 1 && target <= totalPages && target !== page) onChange(target);
        });
    });
}
