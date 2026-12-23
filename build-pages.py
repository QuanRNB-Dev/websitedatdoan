#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Sinh các trang HTML dùng chung một khuôn header/footer.

Chạy lại khi muốn đổi header hoặc footer cho tất cả các trang:
    python3 build-pages.py

Script này chỉ tạo file HTML trong frontend/pages/. Phần xử lý nằm ở frontend/js/.
"""
import pathlib

ROOT = pathlib.Path(__file__).parent
PAGES = ROOT / "frontend" / "pages"

HEAD = """<!doctype html>
<html lang="vi">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>{title}</title>

    <link rel="icon" href="{up}assets/images/logo.svg" />

    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;500;600;700;800;900&display=swap"
      rel="stylesheet"
    />
    <link
      rel="stylesheet"
      href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css"
    />

    <link rel="stylesheet" href="{up}css/main.css" />
    <link rel="stylesheet" href="{up}css/components.css" />
  </head>

  <body>
    <div class="page-container">
"""

HEADER = """      <!-- ================= HEADER ================= -->
      <header class="header">
        <a href="/pages/index.html" class="logo">
          <span class="logo-icon">
            <img src="{up}assets/images/logo.svg" alt="" width="40" height="40" />
          </span>
          <div class="logo-text">
            <h2>McDonald's</h2>
            <span>Order Your Food</span>
          </div>
        </a>

        <nav class="navbar">
          <a href="/pages/index.html"{home_active}><i class="fa-solid fa-house"></i> Trang chủ</a>
          <a href="/pages/menu.html"{menu_active}>Thực đơn</a>
          <a href="/pages/menu.html?onSale=1">Ưu đãi</a>
          <a href="/pages/contact.html"{contact_active}>Liên hệ</a>
        </nav>

        <div class="header-right">
          <form class="search-box" id="headerSearchForm" role="search">
            <i class="fa-solid fa-magnifying-glass"></i>
            <input type="text" id="headerSearch" placeholder="Tìm kiếm món ăn..."
                   aria-label="Tìm kiếm món ăn" />
          </form>

          <a href="/pages/cart.html" class="cart" id="cartButton" aria-label="Giỏ hàng">
            <i class="fa-solid fa-cart-shopping"></i>
            <span id="cartCount">0</span>
          </a>

          <div id="authArea" class="auth-area">
            <a href="/pages/login.html" class="login-btn">Đăng nhập</a>
            <a href="/pages/register.html" class="register-btn">Đăng ký</a>
          </div>
        </div>
      </header>
"""

FOOTER = """      <!-- ================= FOOTER ================= -->
      <footer class="site-footer">
        <div class="footer-inner">
          <div class="footer-col">
            <h4>McDonald's</h4>
            <p id="footerAddress">Đang tải thông tin cửa hàng...</p>
            <p id="footerContact"></p>
            <p id="footerHours"></p>
          </div>
          <div class="footer-col">
            <h4>Liên kết</h4>
            <a href="/pages/menu.html">Thực đơn</a>
            <a href="/pages/menu.html?onSale=1">Ưu đãi</a>
            <a href="/pages/orders.html">Đơn hàng của tôi</a>
            <a href="/pages/contact.html">Liên hệ</a>
          </div>
          <div class="footer-col">
            <h4>Hỗ trợ</h4>
            <a href="/pages/contact.html">Câu hỏi thường gặp</a>
            <a href="/pages/contact.html">Chính sách giao hàng</a>
            <a href="/pages/contact.html">Điều khoản sử dụng</a>
          </div>
        </div>
      </footer>
"""

TAIL = """    </div>

{scripts}
  </body>
</html>
"""

BASE_SCRIPTS = ["api.js", "cart.js", "layout.js"]

# File JS được tách nhỏ: các phần nằm trong js/<tên file>/ và phải nạp TRƯỚC file chính.
SCRIPT_PARTS = {
    "account.js": ["profile.js", "password.js", "address-list.js", "address-dialog.js"],
    "admin-products.js": ["image-upload.js", "product-table.js", "product-form.js", "recipe-form.js"],
    "cart-page.js": ["voucher.js", "render-cart.js", "cart-events.js"],
    "cart.js": ["cart-options.js", "guest-cart.js"],
    "checkout.js": ["order-summary.js", "render-checkout.js", "place-order.js"],
    "layout.js": ["auth-area.js", "store-info.js", "header-search.js", "require-role.js", "confirm-dialog.js", "pagination.js"],
    "order-detail.js": ["render-order.js", "order-actions.js", "review-dialog.js"],
    "product.js": ["product-options.js", "render-product.js", "product-actions.js"],
    "staff-orders.js": ["order-summary.js", "order-table.js", "order-modal.js"],
}


# Ghi chú chức năng từng trang, được chèn vào đầu file HTML sinh ra.
PAGE_NOTES = {
    "menu": "Trang thực đơn: lọc theo danh mục, giá, từ khóa và phân trang danh sách món.",
    "product": "Trang chi tiết món: ảnh, giá, tùy chọn, số lượng, thêm vào giỏ, đánh giá và món liên quan.",
    "cart": "Trang giỏ hàng: sửa số lượng, xóa món, chọn/nhập mã giảm giá, xem tổng tiền.",
    "checkout": "Trang đặt hàng: chọn địa chỉ giao, phương thức thanh toán, ghi chú và xác nhận đặt.",
    "order-success": "Trang đặt hàng thành công: thông tin đơn vừa đặt và nút thanh toán VNPAY.",
    "orders": "Trang đơn hàng của tôi: danh sách đơn đã đặt và trạng thái.",
    "order-detail": "Trang chi tiết đơn hàng: tiến trình, món, tiền, hủy đơn, xác nhận đã nhận, đánh giá món.",
    "account": "Trang tài khoản: sửa hồ sơ, đổi mật khẩu, quản lý sổ địa chỉ.",
    "contact": "Trang liên hệ: thông tin cửa hàng và form gửi liên hệ.",
    "reset-password": "Trang đặt lại mật khẩu: nhập mật khẩu mới từ liên kết quên mật khẩu.",
    "staff/orders": "Trang nhân viên: thống kê và xử lý đơn hàng (lọc, xem chi tiết, chuyển trạng thái, hủy).",
    "admin/dashboard": "Trang quản trị - bảng điều khiển: thống kê doanh thu, đơn hàng theo khoảng thời gian.",
    "admin/products": "Trang quản trị - món ăn: thêm, sửa, ẩn/hiện, xóa món, tải ảnh, định lượng nguyên liệu.",
    "admin/categories": "Trang quản trị - danh mục: thêm, sửa, ẩn/hiện, xóa danh mục món.",
    "admin/customers": "Trang quản trị - tài khoản: tìm kiếm, đổi vai trò, khóa/mở khóa tài khoản.",
    "admin/promotions": "Trang quản trị - mã giảm giá: thêm, sửa, bật/tắt, xóa mã.",
    "admin/store": "Trang quản trị - cửa hàng: sửa thông tin, giờ mở cửa, phí giao, mở/đóng nhận đơn.",
}


def add_note(html, name):
    """Chèn dòng ghi chú chức năng trang ngay sau <!doctype html>."""
    return html.replace("<!doctype html>\n", f"<!doctype html>\n<!-- {PAGE_NOTES[name]} -->\n", 1)


def with_parts(scripts):
    """Chèn các phần đã tách vào trước file chính tương ứng."""
    result = []
    for script in scripts:
        folder = script[: -len(".js")]
        result += [f"{folder}/{part}" for part in SCRIPT_PARTS.get(script, [])]
        result.append(script)
    return result


def relative_links(html, name):
    """Đổi link "/pages/x.html" thành đường dẫn tương đối theo vị trí trang,
    để link chạy được cả khi mở bằng Live Server hoặc mở file trực tiếp."""
    prefix = "../" * name.count("/")
    return html.replace('href="/pages/', 'href="' + prefix)


def build(name, title, body, scripts, active=""):
    """Tạo một trang có header + footer chung."""
    up = "../" * (name.count("/") + 1)
    all_scripts = with_parts(BASE_SCRIPTS + scripts)
    script_tags = "\n".join(
        f'    <script src="{up}js/{s}"></script>' for s in all_scripts
    )

    html = (
        HEAD.format(title=title, up=up)
        + HEADER.format(
            up=up,
            home_active=' class="active"' if active == "home" else "",
            menu_active=' class="active"' if active == "menu" else "",
            contact_active=' class="active"' if active == "contact" else "",
        )
        + body
        + FOOTER
        + TAIL.format(scripts=script_tags)
    )

    html = add_note(relative_links(html, name), name)
    path = PAGES / f"{name}.html"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(html, encoding="utf-8")
    return path


def build_admin(name, title, body, scripts, active):
    """Tạo trang quản trị với thanh điều hướng bên trái."""
    up = "../" * (name.count("/") + 1)
    all_scripts = with_parts(BASE_SCRIPTS + scripts)
    script_tags = "\n".join(
        f'    <script src="{up}js/{s}"></script>' for s in all_scripts
    )

    def link(href, icon, label, key):
        css = ' class="active"' if key == active else ""
        return f'          <a href="{href}"{css}><i class="fa-solid {icon}"></i> {label}</a>'

    nav = "\n".join([
        '          <div class="nav-group">Tổng quan</div>',
        link("/pages/admin/dashboard.html", "fa-gauge-high", "Bảng điều khiển", "dashboard"),
        '          <div class="nav-group">Bán hàng</div>',
        link("/pages/staff/orders.html", "fa-clipboard-check", "Đơn hàng", "orders"),
        link("/pages/admin/promotions.html", "fa-ticket", "Mã giảm giá", "promotions"),
        '          <div class="nav-group">Thực đơn</div>',
        link("/pages/admin/products.html", "fa-burger", "Món ăn", "products"),
        link("/pages/admin/categories.html", "fa-layer-group", "Danh mục", "categories"),
        '          <div class="nav-group">Hệ thống</div>',
        link("/pages/admin/customers.html", "fa-users", "Tài khoản", "customers"),
        link("/pages/admin/store.html", "fa-store", "Cửa hàng", "store"),
        '          <a href="/pages/index.html"><i class="fa-solid fa-arrow-left"></i> Về trang bán hàng</a>',
    ])

    html = f"""<!doctype html>
<html lang="vi">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>{title}</title>

    <link rel="icon" href="{up}assets/images/logo.svg" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;500;600;700;800;900&display=swap"
      rel="stylesheet"
    />
    <link
      rel="stylesheet"
      href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css"
    />
    <link rel="stylesheet" href="{up}css/main.css" />
    <link rel="stylesheet" href="{up}css/components.css" />
  </head>

  <body>
    <div class="admin-layout">
      <aside class="admin-sidebar">
        <div class="brand">
          <img src="{up}assets/images/logo.svg" alt="" />
          <div>
            <strong>McDonald's</strong>
            <small>Trang quản trị</small>
          </div>
        </div>
        <nav class="admin-nav">
{nav}
        </nav>
      </aside>

      <main class="admin-main">
{body}
      </main>
    </div>

{script_tags}
  </body>
</html>
"""
    html = add_note(relative_links(html, name), name)
    path = PAGES / f"{name}.html"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(html, encoding="utf-8")
    return path


# =====================================================================
# Nội dung từng trang
# =====================================================================

MENU_BODY = """      <section class="page-wrap">
        <nav class="breadcrumb">
          <a href="/pages/index.html">Trang chủ</a> <i class="fa-solid fa-angle-right"></i>
          <span id="breadcrumbCurrent">Thực đơn</span>
        </nav>

        <h1 class="page-title" id="menuTitle">Thực đơn</h1>
        <p class="page-subtitle" id="menuSubtitle">Chọn món bạn yêu thích và thêm vào giỏ hàng.</p>

        <div class="card" style="margin-bottom: 24px">
          <form class="filter-bar mb-0" id="filterForm">
            <input type="search" id="filterKeyword" placeholder="Tìm món ăn..." aria-label="Từ khóa" />

            <select id="filterCategory" aria-label="Danh mục">
              <option value="">Tất cả danh mục</option>
            </select>

            <select id="filterPrice" aria-label="Mức giá">
              <option value="">Mọi mức giá</option>
              <option value="0-30000">Dưới 30.000đ</option>
              <option value="30000-60000">30.000đ - 60.000đ</option>
              <option value="60000-100000">60.000đ - 100.000đ</option>
              <option value="100000-">Trên 100.000đ</option>
            </select>

            <select id="filterSort" aria-label="Sắp xếp">
              <option value="popular">Nổi bật</option>
              <option value="price-asc">Giá thấp đến cao</option>
              <option value="price-desc">Giá cao đến thấp</option>
              <option value="name-asc">Tên A - Z</option>
              <option value="newest">Mới nhất</option>
            </select>

            <label class="checkbox-row">
              <input type="checkbox" id="filterOnSale" />
              Chỉ món khuyến mãi
            </label>

            <button type="submit" class="btn btn-primary btn-sm">Lọc</button>
            <button type="button" class="btn btn-ghost btn-sm" id="resetFilter">Xóa lọc</button>
          </form>
        </div>

        <p class="text-muted" id="resultCount"></p>

        <div class="product-list" id="productList" style="margin-top: 16px">
          <p class="loading-text">Đang tải thực đơn...</p>
        </div>

        <div class="pagination" id="pagination"></div>
      </section>
"""

PRODUCT_BODY = """      <section class="page-wrap">
        <nav class="breadcrumb">
          <a href="/pages/index.html">Trang chủ</a> <i class="fa-solid fa-angle-right"></i>
          <a href="/pages/menu.html">Thực đơn</a> <i class="fa-solid fa-angle-right"></i>
          <span id="breadcrumbCurrent">Chi tiết món</span>
        </nav>

        <div id="productDetail">
          <p class="loading-text">Đang tải thông tin món ăn...</p>
        </div>

        <section id="reviewsSection" hidden>
          <div class="card mt-24">
            <h2 class="card-title"><i class="fa-solid fa-star"></i> Đánh giá của khách hàng</h2>
            <div id="reviewList"></div>
          </div>
        </section>

        <section id="relatedSection" hidden>
          <div class="section-heading mt-24">
            <h3><i class="fa-solid fa-utensils"></i> Món tương tự</h3>
          </div>
          <div class="product-list" id="relatedList"></div>
        </section>
      </section>
"""

CART_BODY = """      <section class="page-wrap">
        <nav class="breadcrumb">
          <a href="/pages/index.html">Trang chủ</a> <i class="fa-solid fa-angle-right"></i>
          <span>Giỏ hàng</span>
        </nav>

        <h1 class="page-title">Giỏ hàng của bạn</h1>
        <p class="page-subtitle" id="cartSubtitle">Kiểm tra lại các món trước khi đặt hàng.</p>

        <div id="cartContent">
          <p class="loading-text">Đang tải giỏ hàng...</p>
        </div>
      </section>
"""

CHECKOUT_BODY = """      <section class="page-wrap">
        <nav class="breadcrumb">
          <a href="/pages/index.html">Trang chủ</a> <i class="fa-solid fa-angle-right"></i>
          <a href="/pages/cart.html">Giỏ hàng</a> <i class="fa-solid fa-angle-right"></i>
          <span>Đặt hàng</span>
        </nav>

        <h1 class="page-title">Đặt hàng</h1>
        <p class="page-subtitle">Điền thông tin giao hàng và chọn cách thanh toán.</p>

        <div id="checkoutContent">
          <p class="loading-text">Đang tải...</p>
        </div>
      </section>
"""

ORDER_SUCCESS_BODY = """      <section class="page-wrap" style="max-width: 760px">
        <div id="successContent">
          <p class="loading-text">Đang tải thông tin đơn hàng...</p>
        </div>
      </section>
"""

ORDERS_BODY = """      <section class="page-wrap">
        <nav class="breadcrumb">
          <a href="/pages/index.html">Trang chủ</a> <i class="fa-solid fa-angle-right"></i>
          <span>Đơn hàng của tôi</span>
        </nav>

        <h1 class="page-title">Đơn hàng của tôi</h1>
        <p class="page-subtitle">Theo dõi trạng thái và lịch sử đặt món của bạn.</p>

        <div class="filter-bar">
          <select id="filterStatus" aria-label="Lọc theo trạng thái">
            <option value="">Tất cả trạng thái</option>
            <option value="pending">Chờ xác nhận</option>
            <option value="preparing">Đang chế biến</option>
            <option value="delivering">Đang giao</option>
            <option value="completed">Hoàn thành</option>
            <option value="cancelled">Đã hủy</option>
          </select>
          <label class="text-muted" for="filterFrom" style="font-weight:700">Từ ngày</label>
          <input type="date" id="filterFrom" aria-label="Từ ngày" />
          <label class="text-muted" for="filterTo" style="font-weight:700">Đến ngày</label>
          <input type="date" id="filterTo" aria-label="Đến ngày" />
        </div>

        <div id="orderList">
          <p class="loading-text">Đang tải đơn hàng...</p>
        </div>

        <div class="pagination" id="pagination"></div>
      </section>
"""

ORDER_DETAIL_BODY = """      <section class="page-wrap">
        <nav class="breadcrumb">
          <a href="/pages/index.html">Trang chủ</a> <i class="fa-solid fa-angle-right"></i>
          <a href="/pages/orders.html">Đơn hàng của tôi</a> <i class="fa-solid fa-angle-right"></i>
          <span id="breadcrumbCurrent">Chi tiết đơn</span>
        </nav>

        <div id="orderDetail">
          <p class="loading-text">Đang tải chi tiết đơn hàng...</p>
        </div>
      </section>
"""

ACCOUNT_BODY = """      <section class="page-wrap">
        <nav class="breadcrumb">
          <a href="/pages/index.html">Trang chủ</a> <i class="fa-solid fa-angle-right"></i>
          <span>Tài khoản của tôi</span>
        </nav>

        <h1 class="page-title">Tài khoản của tôi</h1>
        <p class="page-subtitle">Quản lý thông tin cá nhân, mật khẩu và địa chỉ giao hàng.</p>

        <div class="card">
          <h2 class="card-title"><i class="fa-solid fa-user"></i> Thông tin cá nhân</h2>
          <form id="profileForm">
            <p class="form-error" id="profileError"></p>
            <div class="field-row">
              <div class="field">
                <label for="profileName">Họ và tên</label>
                <input type="text" id="profileName" autocomplete="name" />
              </div>
              <div class="field">
                <label for="profilePhone">Số điện thoại</label>
                <input type="tel" id="profilePhone" autocomplete="tel" />
              </div>
            </div>
            <div class="field">
              <label for="profileEmail">Email</label>
              <input type="email" id="profileEmail" disabled />
              <p class="field-hint">Email dùng để đăng nhập, không thể thay đổi.</p>
            </div>
            <button type="submit" class="btn btn-primary">Lưu thay đổi</button>
          </form>
        </div>

        <div class="card">
          <h2 class="card-title"><i class="fa-solid fa-lock"></i> Đổi mật khẩu</h2>
          <form id="passwordForm">
            <p class="form-error" id="passwordError"></p>
            <div class="field">
              <label for="currentPassword">Mật khẩu hiện tại</label>
              <input type="password" id="currentPassword" autocomplete="current-password" />
            </div>
            <div class="field-row">
              <div class="field">
                <label for="newPassword">Mật khẩu mới</label>
                <input type="password" id="newPassword" autocomplete="new-password" />
                <p class="field-hint">Ít nhất 8 ký tự, gồm cả chữ và số.</p>
              </div>
              <div class="field">
                <label for="confirmNewPassword">Xác nhận mật khẩu mới</label>
                <input type="password" id="confirmNewPassword" autocomplete="new-password" />
              </div>
            </div>
            <button type="submit" class="btn btn-primary">Đổi mật khẩu</button>
          </form>
        </div>

        <div class="card">
          <div class="flex-between">
            <h2 class="card-title mb-0"><i class="fa-solid fa-location-dot"></i> Địa chỉ giao hàng</h2>
            <button type="button" class="btn btn-outline btn-sm" id="addAddressButton">
              <i class="fa-solid fa-plus"></i> Thêm địa chỉ
            </button>
          </div>
          <div id="addressList" class="mt-16">
            <p class="loading-text">Đang tải địa chỉ...</p>
          </div>
        </div>
      </section>
"""

CONTACT_BODY = """      <section class="page-wrap" style="max-width: 900px">
        <nav class="breadcrumb">
          <a href="/pages/index.html">Trang chủ</a> <i class="fa-solid fa-angle-right"></i>
          <span>Liên hệ</span>
        </nav>

        <h1 class="page-title">Liên hệ với cửa hàng</h1>
        <p class="page-subtitle">Thông tin liên hệ và các câu hỏi thường gặp.</p>

        <div class="card">
          <h2 class="card-title"><i class="fa-solid fa-store"></i> Thông tin cửa hàng</h2>
          <div id="storeInfo">
            <p class="loading-text">Đang tải...</p>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title"><i class="fa-solid fa-circle-question"></i> Câu hỏi thường gặp</h2>

          <h3 style="font-size: 16px; margin-bottom: 6px">Thời gian giao hàng là bao lâu?</h3>
          <p class="text-muted" style="margin-bottom: 16px">
            Đơn hàng thường được giao trong vòng 30 đến 45 phút kể từ khi cửa hàng xác nhận,
            tùy khoảng cách và tình trạng giao thông.
          </p>

          <h3 style="font-size: 16px; margin-bottom: 6px">Tôi có thể hủy đơn hàng không?</h3>
          <p class="text-muted" style="margin-bottom: 16px">
            Bạn có thể tự hủy đơn khi đơn đang ở trạng thái "Chờ xác nhận" hoặc "Đang chế biến".
            Khi đơn đã chuyển sang "Đang giao" thì không thể hủy trên website.
          </p>

          <h3 style="font-size: 16px; margin-bottom: 6px">Website hỗ trợ cách thanh toán nào?</h3>
          <p class="text-muted" style="margin-bottom: 16px">
            Hiện có thanh toán khi nhận hàng (COD) và thanh toán trực tuyến qua cổng VNPay.
          </p>

          <h3 style="font-size: 16px; margin-bottom: 6px">Dùng mã giảm giá như thế nào?</h3>
          <p class="text-muted mb-0">
            Nhập mã tại trang giỏ hàng hoặc trang đặt hàng. Hệ thống sẽ kiểm tra điều kiện
            (giá trị đơn tối thiểu, thời gian hiệu lực) rồi trừ trực tiếp vào tổng tiền.
          </p>
        </div>
      </section>
"""

RESET_BODY = """      <section class="page-wrap" style="max-width: 560px">
        <h1 class="page-title">Đặt lại mật khẩu</h1>
        <p class="page-subtitle">Nhập mật khẩu mới cho tài khoản của bạn.</p>

        <div class="card">
          <form id="resetForm">
            <p class="form-error" id="resetError"></p>
            <div class="field">
              <label for="newPassword">Mật khẩu mới</label>
              <input type="password" id="newPassword" autocomplete="new-password" />
              <p class="field-hint">Ít nhất 8 ký tự, gồm cả chữ và số.</p>
            </div>
            <div class="field">
              <label for="confirmPassword">Xác nhận mật khẩu mới</label>
              <input type="password" id="confirmPassword" autocomplete="new-password" />
            </div>
            <button type="submit" class="btn btn-primary btn-block">Đặt lại mật khẩu</button>
          </form>
          <p class="text-center mt-16">
            <a href="/pages/login.html" style="color: var(--brand); font-weight: 700">Quay lại đăng nhập</a>
          </p>
        </div>
      </section>
"""

STAFF_ORDERS_BODY = """      <section class="page-wrap">
        <div class="flex-between" style="margin-bottom: 18px">
          <div>
            <h1 class="page-title mb-0">Xử lý đơn hàng</h1>
            <p class="page-subtitle mb-0">Tiếp nhận, xác nhận và cập nhật trạng thái đơn hàng.</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" id="refreshButton">
            <i class="fa-solid fa-rotate"></i> Tải lại
          </button>
        </div>

        <div class="filter-bar" id="rangeBar">
          <select id="rangePreset" aria-label="Khoảng thời gian">
            <option value="">Tất cả thời gian</option>
            <option value="today">Hôm nay</option>
            <option value="7">7 ngày qua</option>
            <option value="30">30 ngày qua</option>
            <option value="month">Tháng này</option>
            <option value="custom">Tùy chọn</option>
          </select>
          <input type="date" id="fromDate" aria-label="Từ ngày" />
          <input type="date" id="toDate" aria-label="Đến ngày" />
        </div>

        <div class="stat-grid" id="summaryGrid"></div>

        <div class="card">
          <form class="filter-bar" id="filterForm">
            <input type="search" id="filterKeyword" placeholder="Mã đơn, tên hoặc SĐT khách..." />
            <select id="filterStatus">
              <option value="">Tất cả trạng thái</option>
              <option value="pending">Chờ xác nhận</option>
              <option value="preparing">Đang chế biến</option>
              <option value="delivering">Đang giao</option>
              <option value="completed">Hoàn thành</option>
              <option value="cancelled">Đã hủy</option>
            </select>
            <button type="submit" class="btn btn-primary btn-sm">Tìm kiếm</button>
            <button type="button" class="btn btn-ghost btn-sm" id="resetFilter">Xóa lọc</button>
          </form>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Mã đơn</th>
                  <th>Khách hàng</th>
                  <th>Ngày đặt</th>
                  <th class="num">Tổng tiền</th>
                  <th>Thanh toán</th>
                  <th>Trạng thái</th>
                  <th>Người xử lý</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody id="orderTableBody">
                <tr><td colspan="8" class="loading-text">Đang tải đơn hàng...</td></tr>
              </tbody>
            </table>
          </div>

          <div class="pagination" id="pagination"></div>
        </div>
      </section>

      <div class="modal-backdrop" id="orderModal" hidden>
        <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
          <div id="modalContent"></div>
        </div>
      </div>
"""


# ---------------------- Trang quản trị ----------------------

ADMIN_DASHBOARD_BODY = """        <div class="admin-topbar">
          <div>
            <h1 class="page-title mb-0">Bảng điều khiển</h1>
            <p class="page-subtitle mb-0">Tổng quan hoạt động kinh doanh của cửa hàng.</p>
          </div>
          <div class="filter-bar mb-0">
            <input type="date" id="fromDate" aria-label="Từ ngày" />
            <input type="date" id="toDate" aria-label="Đến ngày" />
            <button type="button" class="btn btn-primary btn-sm" id="applyRange">Xem</button>
          </div>
        </div>

        <div class="stat-grid" id="statGrid">
          <p class="loading-text">Đang tải số liệu...</p>
        </div>

        <div class="card">
          <h2 class="card-title"><i class="fa-solid fa-chart-simple"></i> Doanh thu theo ngày</h2>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>Ngày</th><th class="num">Số đơn</th><th class="num">Doanh thu</th></tr>
              </thead>
              <tbody id="revenueBody"></tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title"><i class="fa-solid fa-ranking-star"></i> Món bán chạy</h2>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>Món ăn</th><th class="num">Đã bán</th><th class="num">Doanh thu</th></tr>
              </thead>
              <tbody id="topProductBody"></tbody>
            </table>
          </div>
        </div>
"""

ADMIN_PRODUCTS_BODY = """        <div class="admin-topbar">
          <div>
            <h1 class="page-title mb-0">Quản lý thực đơn</h1>
            <p class="page-subtitle mb-0">Thêm, sửa, ẩn hoặc xóa món ăn.</p>
          </div>
          <button type="button" class="btn btn-primary" id="addProductButton">
            <i class="fa-solid fa-plus"></i> Thêm món ăn
          </button>
        </div>

        <div class="card">
          <form class="filter-bar" id="filterForm">
            <input type="search" id="filterKeyword" placeholder="Tìm theo tên món..." />
            <select id="filterCategory"><option value="">Tất cả danh mục</option></select>
            <button type="submit" class="btn btn-primary btn-sm">Tìm kiếm</button>
            <button type="button" class="btn btn-ghost btn-sm" id="resetFilter">Xóa lọc</button>
          </form>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Món ăn</th>
                  <th>Danh mục</th>
                  <th class="num">Giá bán</th>
                  <th class="num">Giá KM</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody id="productTableBody">
                <tr><td colspan="6" class="loading-text">Đang tải...</td></tr>
              </tbody>
            </table>
          </div>

          <div class="pagination" id="pagination"></div>
        </div>

        <div class="modal-backdrop" id="productModal" hidden>
          <div class="modal" role="dialog" aria-modal="true">
            <h3 id="productModalTitle">Thêm món ăn</h3>
            <form id="productForm">
              <p class="form-error" id="productError"></p>
              <div class="field">
                <label for="productName">Tên món ăn *</label>
                <input type="text" id="productName" />
              </div>
              <div class="field">
                <label for="productCategory">Danh mục *</label>
                <select id="productCategory"></select>
              </div>
              <div class="field-row">
                <div class="field">
                  <label for="productPrice">Giá bán (VND) *</label>
                  <input type="number" id="productPrice" min="0" step="1000" />
                </div>
                <div class="field">
                  <label for="productSalePrice">Giá khuyến mãi (VND)</label>
                  <input type="number" id="productSalePrice" min="0" step="1000" />
                  <p class="field-hint">Để trống nếu không khuyến mãi.</p>
                </div>
              </div>
              <div class="field">
                <label for="productDescription">Mô tả</label>
                <textarea id="productDescription"></textarea>
              </div>
              <div class="field">
                <label for="productIngredients">Thành phần</label>
                <textarea id="productIngredients"></textarea>
              </div>
              <div class="field">
                <label for="productImageFile">Hình ảnh</label>
                <div style="display:flex; gap:14px; align-items:center; flex-wrap:wrap">
                  <img id="productImagePreview" src="/assets/images/products/_placeholder.svg" alt="Ảnh xem trước"
                       width="76" height="76" style="border-radius:12px; object-fit:cover; background:#fff6ea" />
                  <input type="file" id="productImageFile"
                         accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" />
                </div>
                <p class="field-hint">Chọn ảnh .jpg, .png hoặc .webp, tối đa 2 MB. Hoặc nhập đường dẫn ảnh bên dưới.</p>
              </div>
              <div class="field-row">
                <div class="field">
                  <label for="productImage">Đường dẫn ảnh</label>
                  <input type="text" id="productImage" placeholder="/assets/images/products/ten-mon.jpg" />
                </div>
                <div class="field">
                  <label for="productBadge">Nhãn hiển thị</label>
                  <input type="text" id="productBadge" placeholder="Best Seller, Giảm giá..." />
                </div>
              </div>
              <label class="checkbox-row">
                <input type="checkbox" id="productAvailable" checked /> Đang bán
              </label>
              <div class="modal-actions">
                <button type="button" class="btn btn-ghost" id="cancelProduct">Hủy</button>
                <button type="submit" class="btn btn-primary">Lưu</button>
              </div>
            </form>
          </div>
        </div>

        <div class="modal-backdrop" id="recipeModal" hidden>
          <div class="modal" role="dialog" aria-modal="true" aria-labelledby="recipeModalTitle" style="max-width: 720px">
            <h3 id="recipeModalTitle">Định lượng món ăn</h3>
            <p class="field-hint">Lượng nguyên liệu dùng cho 1 phần món, ví dụ 120 g bột mì, 1 lát phô mai.</p>
            <p class="form-error" id="recipeError"></p>
            <div class="table-wrap">
              <table class="data-table recipe-table">
                <thead>
                  <tr><th>Nguyên liệu</th><th class="num">Lượng / 1 phần</th><th style="width: 56px"></th></tr>
                </thead>
                <tbody id="recipeBody"></tbody>
              </table>
            </div>
            <button type="button" class="btn btn-ghost btn-sm mt-16" id="addRecipeRow">
              <i class="fa-solid fa-plus"></i> Thêm dòng
            </button>
            <div class="recipe-new">
              <p><i class="fa-solid fa-seedling"></i> Chưa có nguyên liệu trong danh sách? Tạo mới:</p>
              <form id="newIngredientForm">
                <input type="text" id="newIngredientName" maxlength="100" placeholder="Tên, ví dụ: Bột mì"
                       aria-label="Tên nguyên liệu mới" />
                <input type="text" id="newIngredientUnit" maxlength="20" placeholder="Đơn vị: g, ml, cái"
                       aria-label="Đơn vị tính" />
                <button type="submit" class="btn btn-primary btn-sm"><i class="fa-solid fa-plus"></i> Tạo</button>
              </form>
            </div>
            <div class="modal-actions">
              <button type="button" class="btn btn-ghost" id="cancelRecipe">Hủy</button>
              <button type="button" class="btn btn-primary" id="saveRecipe">Lưu định lượng</button>
            </div>
          </div>
        </div>
"""

ADMIN_CATEGORIES_BODY = """        <div class="admin-topbar">
          <div>
            <h1 class="page-title mb-0">Quản lý danh mục</h1>
            <p class="page-subtitle mb-0">Nhóm các món ăn theo danh mục hiển thị trên thực đơn.</p>
          </div>
          <button type="button" class="btn btn-primary" id="addCategoryButton">
            <i class="fa-solid fa-plus"></i> Thêm danh mục
          </button>
        </div>

        <div class="card">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Biểu tượng</th>
                  <th>Tên danh mục</th>
                  <th>Đường dẫn</th>
                  <th class="num">Số món</th>
                  <th class="num">Thứ tự</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody id="categoryTableBody">
                <tr><td colspan="7" class="loading-text">Đang tải...</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="modal-backdrop" id="categoryModal" hidden>
          <div class="modal" role="dialog" aria-modal="true">
            <h3 id="categoryModalTitle">Thêm danh mục</h3>
            <form id="categoryForm">
              <p class="form-error" id="categoryError"></p>
              <div class="field">
                <label for="categoryName">Tên danh mục *</label>
                <input type="text" id="categoryName" />
              </div>
              <div class="field-row">
                <div class="field">
                  <label for="categoryIcon">Biểu tượng</label>
                  <input type="text" id="categoryIcon" placeholder="🍔" />
                </div>
                <div class="field">
                  <label for="categorySort">Thứ tự hiển thị</label>
                  <input type="number" id="categorySort" value="0" />
                </div>
              </div>
              <label class="checkbox-row">
                <input type="checkbox" id="categoryActive" checked /> Hiển thị trên thực đơn
              </label>
              <div class="modal-actions">
                <button type="button" class="btn btn-ghost" id="cancelCategory">Hủy</button>
                <button type="submit" class="btn btn-primary">Lưu</button>
              </div>
            </form>
          </div>
        </div>
"""

ADMIN_CUSTOMERS_BODY = """        <div class="admin-topbar">
          <div>
            <h1 class="page-title mb-0">Quản lý tài khoản</h1>
            <p class="page-subtitle mb-0">Xem thông tin khách hàng, phân quyền và khóa tài khoản.</p>
          </div>
        </div>

        <div class="card">
          <form class="filter-bar" id="filterForm">
            <input type="search" id="filterKeyword" placeholder="Tên, email hoặc số điện thoại..." />
            <select id="filterRole">
              <option value="">Tất cả vai trò</option>
              <option value="customer">Khách hàng</option>
              <option value="staff">Nhân viên</option>
              <option value="admin">Quản trị viên</option>
            </select>
            <button type="submit" class="btn btn-primary btn-sm">Tìm kiếm</button>
            <button type="button" class="btn btn-ghost btn-sm" id="resetFilter">Xóa lọc</button>
          </form>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Họ tên</th>
                  <th>Liên hệ</th>
                  <th>Vai trò</th>
                  <th class="num">Số đơn</th>
                  <th class="num">Đã chi</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody id="customerTableBody">
                <tr><td colspan="7" class="loading-text">Đang tải...</td></tr>
              </tbody>
            </table>
          </div>

          <div class="pagination" id="pagination"></div>
        </div>
"""

ADMIN_PROMOTIONS_BODY = """        <div class="admin-topbar">
          <div>
            <h1 class="page-title mb-0">Mã giảm giá</h1>
            <p class="page-subtitle mb-0">Tạo và quản lý mã giảm giá áp dụng cho đơn hàng.</p>
          </div>
          <button type="button" class="btn btn-primary" id="addPromotionButton">
            <i class="fa-solid fa-plus"></i> Thêm mã giảm giá
          </button>
        </div>

        <div class="card">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Mã</th>
                  <th>Mô tả</th>
                  <th>Mức giảm</th>
                  <th class="num">Đơn tối thiểu</th>
                  <th>Hiệu lực</th>
                  <th class="num">Đã dùng</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody id="promotionTableBody">
                <tr><td colspan="8" class="loading-text">Đang tải...</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="modal-backdrop" id="promotionModal" hidden>
          <div class="modal" role="dialog" aria-modal="true">
            <h3 id="promotionModalTitle">Thêm mã giảm giá</h3>
            <form id="promotionForm">
              <p class="form-error" id="promotionError"></p>
              <div class="field">
                <label for="promoCode">Mã giảm giá *</label>
                <input type="text" id="promoCode" placeholder="VD: GIAM20K" style="text-transform: uppercase" />
                <p class="field-hint">Chỉ gồm chữ in hoa và số, dài 3-30 ký tự.</p>
              </div>
              <div class="field">
                <label for="promoDescription">Mô tả</label>
                <input type="text" id="promoDescription" placeholder="Giảm 20.000đ cho đơn từ 150.000đ" />
              </div>
              <div class="field-row">
                <div class="field">
                  <label for="promoType">Hình thức giảm *</label>
                  <select id="promoType">
                    <option value="percent">Theo phần trăm (%)</option>
                    <option value="fixed">Số tiền cố định (VND)</option>
                    <option value="freeship">Miễn phí giao hàng</option>
                  </select>
                </div>
                <div class="field">
                  <label for="promoValue">Giá trị giảm *</label>
                  <input type="number" id="promoValue" min="1" />
                </div>
              </div>
              <div class="field-row">
                <div class="field">
                  <label for="promoMinOrder">Đơn tối thiểu (VND)</label>
                  <input type="number" id="promoMinOrder" min="0" step="1000" value="0" />
                </div>
                <div class="field">
                  <label for="promoMaxDiscount">Giảm tối đa (VND)</label>
                  <input type="number" id="promoMaxDiscount" min="0" step="1000" />
                  <p class="field-hint">Dùng khi giảm theo phần trăm.</p>
                </div>
              </div>
              <div class="field-row">
                <div class="field">
                  <label for="promoStart">Bắt đầu *</label>
                  <input type="datetime-local" id="promoStart" />
                </div>
                <div class="field">
                  <label for="promoEnd">Kết thúc *</label>
                  <input type="datetime-local" id="promoEnd" />
                </div>
              </div>
              <div class="field">
                <label for="promoLimit">Giới hạn lượt dùng</label>
                <input type="number" id="promoLimit" min="1" placeholder="Để trống nếu không giới hạn" />
              </div>
              <div class="modal-actions">
                <button type="button" class="btn btn-ghost" id="cancelPromotion">Hủy</button>
                <button type="submit" class="btn btn-primary">Lưu</button>
              </div>
            </form>
          </div>
        </div>
"""

ADMIN_STORE_BODY = """        <div class="admin-topbar">
          <div>
            <h1 class="page-title mb-0">Thông tin cửa hàng</h1>
            <p class="page-subtitle mb-0">Cập nhật dữ liệu cửa hàng và trạng thái nhận đơn.</p>
          </div>
        </div>

        <div class="card" style="max-width: 760px">
          <form id="storeForm">
            <p class="form-error" id="storeError"></p>

            <div class="field">
              <label for="storeName">Tên cửa hàng *</label>
              <input type="text" id="storeName" />
            </div>
            <div class="field">
              <label for="storeLogo">Đường dẫn logo</label>
              <input type="text" id="storeLogo" placeholder="/assets/images/logo.svg" />
            </div>
            <div class="field">
              <label for="storeAddress">Địa chỉ *</label>
              <input type="text" id="storeAddress" />
            </div>
            <div class="field-row">
              <div class="field">
                <label for="storePhone">Số điện thoại *</label>
                <input type="tel" id="storePhone" />
              </div>
              <div class="field">
                <label for="storeEmail">Email *</label>
                <input type="email" id="storeEmail" />
              </div>
            </div>
            <div class="field-row">
              <div class="field">
                <label for="storeOpen">Giờ mở cửa *</label>
                <input type="time" id="storeOpen" />
              </div>
              <div class="field">
                <label for="storeClose">Giờ đóng cửa *</label>
                <input type="time" id="storeClose" />
              </div>
            </div>
            <div class="field">
              <label for="storeFee">Phí giao hàng (VND) *</label>
              <input type="number" id="storeFee" min="0" step="1000" />
            </div>

            <button type="submit" class="btn btn-primary">Lưu thông tin</button>
          </form>
        </div>

        <div class="card" style="max-width: 760px">
          <h2 class="card-title"><i class="fa-solid fa-power-off"></i> Trạng thái hoạt động</h2>
          <div class="flex-between">
            <div>
              <p id="storeStatusText" class="text-muted mb-0">Đang tải...</p>
            </div>
            <button type="button" class="btn btn-outline" id="toggleStoreButton" disabled>
              Đang tải...
            </button>
          </div>
        </div>
"""


def main():
    build("menu", "McDonald's - Thực đơn", MENU_BODY, ["product-card.js", "menu.js"], active="menu")
    build("product", "McDonald's - Chi tiết món ăn", PRODUCT_BODY, ["product-card.js", "product.js"], active="menu")
    build("cart", "McDonald's - Giỏ hàng", CART_BODY, ["cart-page.js"])
    build("checkout", "McDonald's - Đặt hàng", CHECKOUT_BODY, ["checkout.js"])
    build("order-success", "McDonald's - Đặt hàng thành công", ORDER_SUCCESS_BODY, ["order-success.js"])
    build("orders", "McDonald's - Đơn hàng của tôi", ORDERS_BODY, ["orders.js"])
    build("order-detail", "McDonald's - Chi tiết đơn hàng", ORDER_DETAIL_BODY, ["order-detail.js"])
    build("account", "McDonald's - Tài khoản của tôi", ACCOUNT_BODY, ["account.js"])
    build("contact", "McDonald's - Liên hệ", CONTACT_BODY, ["contact.js"], active="contact")
    build("reset-password", "McDonald's - Đặt lại mật khẩu", RESET_BODY, ["reset-password.js"])
    build("staff/orders", "McDonald's - Xử lý đơn hàng", STAFF_ORDERS_BODY, ["staff-orders.js"])

    build_admin("admin/dashboard", "Quản trị - Bảng điều khiển", ADMIN_DASHBOARD_BODY,
                ["admin-dashboard.js"], "dashboard")
    build_admin("admin/products", "Quản trị - Thực đơn", ADMIN_PRODUCTS_BODY,
                ["admin-products.js"], "products")
    build_admin("admin/categories", "Quản trị - Danh mục", ADMIN_CATEGORIES_BODY,
                ["admin-categories.js"], "categories")
    build_admin("admin/customers", "Quản trị - Tài khoản", ADMIN_CUSTOMERS_BODY,
                ["admin-customers.js"], "customers")
    build_admin("admin/promotions", "Quản trị - Mã giảm giá", ADMIN_PROMOTIONS_BODY,
                ["admin-promotions.js"], "promotions")
    build_admin("admin/store", "Quản trị - Cửa hàng", ADMIN_STORE_BODY,
                ["admin-store.js"], "store")

    print("Đã tạo xong các trang HTML trong frontend/pages/")


if __name__ == "__main__":
    main()
