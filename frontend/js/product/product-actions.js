/* =========================================================
   Chi tiết món: chọn số lượng, thêm vào giỏ, mua ngay
   ========================================================= */

// Gắn sự kiện chọn tùy chọn, số lượng, thêm vào giỏ trên trang chi tiết món.
function bindActions(product) {
    const quantityInput = document.getElementById('quantity');
    const groups = product.options || [];
    const basePrice = product.sale_price != null ? product.sale_price : product.price;

    // Cập nhật giá ngay khi khách đổi tùy chọn có tính phí
    function currentChoice() {
        return groups.length ? CartOptions.describe(groups, readSelections(groups)) : null;
    }
    // Tính lại giá theo tùy chọn đang chọn.
    function refreshPrice() {
        const chosen = currentChoice();
        const extra = chosen ? chosen.extraPrice : 0;
        document.getElementById('productPrice').textContent = formatPrice(basePrice + extra);
        const summary = document.getElementById('optionsSummary');
        if (summary && chosen) {
            summary.hidden = !chosen.text;
            summary.textContent = chosen.text ? `Bạn chọn: ${chosen.text}` : '';
        }
    }
    const optionsBox = document.getElementById('productOptions');
    if (optionsBox) optionsBox.addEventListener('change', refreshPrice);
    refreshPrice();

    // Giới hạn số lượng trong khoảng cho phép.
    const clamp = () => {
        let value = Number(quantityInput.value) || 1;
        if (value > MAX_ITEM_QUANTITY) showToast(MAX_QUANTITY_MESSAGE, 'error');
        value = Math.min(Math.max(Math.floor(value), 1), MAX_ITEM_QUANTITY);
        quantityInput.value = value;
        return value;
    };

    document.getElementById('decreaseQty').addEventListener('click', () => {
        quantityInput.value = Math.max(Number(quantityInput.value) - 1, 1);
    });
    document.getElementById('increaseQty').addEventListener('click', () => {
        const next = Number(quantityInput.value) + 1;
        if (next > MAX_ITEM_QUANTITY) {
            showToast(MAX_QUANTITY_MESSAGE, 'error');
            return;
        }
        quantityInput.value = next;
    });
    quantityInput.addEventListener('change', clamp);

    // Thêm món với số lượng và tùy chọn hiện tại vào giỏ.
    async function addToCart() {
        const quantity = clamp();
        await Cart.add(product, quantity, currentChoice());
    }

    document.getElementById('addToCartButton').addEventListener('click', async (event) => {
        const button = event.currentTarget;
        setLoading(button, true, 'Đang thêm...');
        try {
            await addToCart();
            showToast('Thêm món ăn vào giỏ hàng thành công', 'success');
        } catch (error) {
            showToast(error.message, 'error');
        } finally {
            setLoading(button, false);
        }
    });

    document.getElementById('buyNowButton').addEventListener('click', async (event) => {
        const button = event.currentTarget;
        setLoading(button, true, 'Đang xử lý...');
        try {
            await addToCart();
            window.location.href = pageUrl('cart.html');
        } catch (error) {
            showToast(error.message, 'error');
            setLoading(button, false);
        }
    });
}
