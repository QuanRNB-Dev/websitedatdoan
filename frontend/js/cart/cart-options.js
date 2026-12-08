/* =========================================================
   Giỏ hàng: tùy chọn món (size nước, thêm phô mai...)
   Cách tính giống hệt máy chủ (backend/config/productOptions.js);
   khi đặt hàng máy chủ vẫn tính lại giá.
   ========================================================= */

const CartOptions = {
    // groups: product.options từ API; selections: { groupId: 'id' | ['id', ...] }
    describe(groups, selections) {
        const result = { selections: {}, key: '', text: '', extraPrice: 0 };
        const keyParts = [];
        const textParts = [];
        (groups || []).forEach((group) => {
            const value = selections ? selections[group.id] : undefined;
            const wanted = Array.isArray(value) ? value : (value == null || value === '' ? [] : [value]);
            let picked = group.choices.filter((c) => wanted.includes(c.id));
            if (group.type === 'single') {
                if (!picked.length) picked = [group.choices.find((c) => c.default) || group.choices[0]];
                picked = picked.slice(0, 1);
            }
            if (!picked.length) return;
            result.selections[group.id] = picked.map((c) => c.id);
            keyParts.push(`${group.id}=${picked.map((c) => c.id).join('+')}`);
            result.extraPrice += picked.reduce((sum, c) => sum + c.price, 0);
            const labels = picked.map((c) => (c.price > 0 ? `${c.label} (+${formatPrice(c.price)})` : c.label));
            textParts.push(group.type === 'single' ? `${group.label}: ${labels[0]}` : labels.join(', '));
        });
        result.key = keyParts.join(';');
        result.text = textParts.join(' · ');
        return result;
    }
};
