/* =========================================================
   Chi tiết món: tùy chỉnh món (size, thêm / bớt)
   ========================================================= */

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
