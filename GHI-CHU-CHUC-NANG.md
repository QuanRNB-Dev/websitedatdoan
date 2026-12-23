# Ghi chú chức năng từng file

Danh sách các file trong dự án và chức năng của từng file. Chi tiết từng hàm xem ghi chú ngay trong code.

---

## 1. Thư mục gốc

| File | Chức năng |
|---|---|
| `README.md` | Hướng dẫn cài đặt, chạy dự án, cấu trúc thư mục |
| `build-pages.py` | Sinh các trang HTML dùng chung header/footer (trừ index, login, register, forpass). Sửa giao diện chung thì sửa file này rồi chạy `python build-pages.py` |
| `render.yaml` | Cấu hình triển khai lên Render |
| `GHI-CHU-CHUC-NANG.md` | File này: liệt kê chức năng từng file |
| `tham-khao/` | Bản thiết kế trang chủ ban đầu để tham khảo, không dùng khi chạy |

## 2. Cơ sở dữ liệu (`database/`)

| File | Chức năng |
|---|---|
| `schema.sql` | Tạo các bảng: người dùng, danh mục, món ăn, ảnh, nguyên liệu, định lượng, giỏ hàng, đơn hàng, thanh toán, mã giảm giá, đánh giá, cửa hàng, sổ địa chỉ (16 bảng) |
| `seed/sample/*.json` | Dữ liệu mẫu (danh mục, món, mã giảm giá, người dùng, cửa hàng) |
| `seed/real/*.json` | Dữ liệu thật, cùng cấu trúc với dữ liệu mẫu |

## 3. Máy chủ (`backend/`)

### 3.1 Khởi động và cấu hình

| File | Chức năng |
|---|---|
| `server.js` | Khởi động Express: đọc JSON, phục vụ giao diện frontend, gắn các nhóm API, xử lý lỗi; kiểm tra kết nối MySQL rồi mở cổng |
| `config/env.js` | Đọc file `.env`: cổng, thông tin CSDL, SSL, khóa JWT, cấu hình VNPAY |
| `config/db.js` | Tạo pool kết nối MySQL dùng chung; `testConnection()` kiểm tra kết nối |
| `config/productOptions.js` | Khai báo tùy chọn món (size nước, đá, thêm phô mai...) theo danh mục; kiểm tra và tính tiền thêm cho lựa chọn của khách |
| `.env.example` | File mẫu biến môi trường |
| `package.json` | Thư viện và các lệnh `npm` (start, dev, test, db:init, db:seed...) |

### 3.2 Middleware và tiện ích

| File | Chức năng |
|---|---|
| `middleware/auth.js` | `requireAuth` bắt buộc đăng nhập, `optionalAuth` đăng nhập không bắt buộc, `requireRole` kiểm tra vai trò (customer, staff, admin) |
| `middleware/errorHandler.js` | Trả lỗi 404 khi sai đường dẫn và trả mọi lỗi về dạng JSON |
| `utils/asyncHandler.js` | Bọc hàm async để lỗi chuyển tới middleware xử lý lỗi |
| `utils/httpError.js` | Lớp lỗi có mã HTTP, dùng trong controller |
| `utils/jwt.js` | Tạo (`sign`) và kiểm tra (`verify`) token đăng nhập JWT |
| `utils/password.js` | Băm (`hashPassword`) và kiểm tra (`verifyPassword`) mật khẩu bằng scrypt |
| `utils/validators.js` | Kiểm tra email, số điện thoại, độ mạnh mật khẩu; tạo slug không dấu |
| `utils/vnpay.js` | Tạo URL thanh toán VNPAY có chữ ký, kiểm tra chữ ký kết quả trả về |

### 3.3 Định tuyến (`routes/`) - đường dẫn API

| File | Đường dẫn | Chức năng |
|---|---|---|
| `authRoutes.js` | `/api/auth` | Đăng ký, đăng nhập, thông tin tài khoản, quên/đặt lại/đổi mật khẩu |
| `productRoutes.js` | `/api/products` | Món nổi bật, danh sách món, chi tiết món |
| `categoryRoutes.js` | `/api/categories` | Danh sách danh mục |
| `storeRoutes.js` | `/api/store` | Thông tin cửa hàng |
| `promotionRoutes.js` | `/api/promotions` | Mã giảm giá đang dùng được |
| `cartRoutes.js` | `/api/cart` | Giỏ hàng: xem, thêm, sửa, xóa, gộp giỏ tạm, áp mã |
| `orderRoutes.js` | `/api/orders` | Đặt hàng, đơn của tôi, chi tiết, hủy, xác nhận đã nhận |
| `paymentRoutes.js` | `/api/payments` | Thanh toán VNPAY, thanh toán giả lập, trạng thái thanh toán |
| `accountRoutes.js` | `/api/account` | Hồ sơ, sổ địa chỉ, đánh giá món |
| `staffRoutes.js` | `/api/staff` | Nhân viên xử lý đơn hàng |
| `adminRoutes.js` | `/api/admin` | Quản trị: thống kê, món, nguyên liệu, danh mục, tài khoản, cửa hàng, mã giảm giá, tải ảnh |

### 3.4 Xử lý nghiệp vụ (`controllers/`)

| File | Chức năng |
|---|---|
| `authController.js` | Đăng ký (`register`), đăng nhập (`login`), lấy thông tin (`me`), quên mật khẩu (`forgotPassword`), đặt lại (`resetPassword`), đổi mật khẩu (`changePassword`) |
| `productController.js` | Danh sách món có lọc/phân trang (`list`), món nổi bật (`featured`), chi tiết món (`detail`), danh mục (`categories`) |
| `storeController.js` | Thông tin cửa hàng công khai (`get`) |
| `cartController.js` | Xem giỏ (`get`), thêm (`addItem`), sửa số lượng (`updateItem`), xóa (`removeItem`, `clear`), gộp giỏ tạm (`merge`), áp mã (`applyPromotion`); `buildCart` tính tạm tính, phí giao, giảm giá, tổng tiền |
| `orderController.js` | Đặt hàng từ giỏ (`create`), đơn của tôi (`listMine`), chi tiết (`detail`), khách hủy đơn (`cancel`), xác nhận đã nhận (`confirmReceived`) |
| `paymentController.js` | Tạo link VNPAY (`createVnpay`), nhận kết quả từ VNPAY (`vnpayIpn`, `vnpayReturn`), thanh toán giả lập (`simulate`), trạng thái thanh toán (`get`) |
| `accountController.js` | Sửa hồ sơ (`updateProfile`), sổ địa chỉ (`listAddresses`, `createAddress`, `updateAddress`, `setDefaultAddress`, `deleteAddress`), đánh giá (`createReview`, `listMyReviews`) |
| `staffController.js` | Danh sách đơn (`listOrders`), thống kê số đơn (`summary`), chi tiết (`orderDetail`), chuyển trạng thái (`advanceStatus`), hủy đơn (`cancelOrder`), thông tin khách (`customerInfo`) |
| `adminController.js` | Thống kê (`statistics`); quản lý món, nguyên liệu, định lượng, danh mục, tài khoản (khóa, đổi vai trò), cửa hàng (sửa, mở/đóng), mã giảm giá (thêm, sửa, bật/tắt, xóa) |
| `imageController.js` | Nhận ảnh món tải lên và lưu vào CSDL (`upload`), trả ảnh theo id (`serve`) |

### 3.5 Truy vấn CSDL (`models/`)

| File | Bảng | Chức năng |
|---|---|---|
| `userModel.js` | `users` | Tìm tài khoản, tạo tài khoản, sửa hồ sơ, mật khẩu, mã đặt lại mật khẩu |
| `categoryModel.js` | `categories` | Lấy, thêm, sửa, xóa danh mục; đếm số món |
| `productModel.js` | `products` | Tìm, lọc, phân trang, thêm, sửa, ẩn/hiện, xóa món; món nổi bật, món liên quan |
| `productImageModel.js` | `product_images` | Lưu và lấy ảnh món |
| `ingredientModel.js` | nguyên liệu, định lượng | Danh sách, thêm nguyên liệu; lấy và lưu định lượng của món |
| `cartModel.js` | `carts`, `cart_items` | Lấy giỏ, thêm, sửa số lượng, xóa dòng, xóa cả giỏ |
| `orderModel.js` | `orders`, món trong đơn, lịch sử, `payments` | Tạo đơn, tìm đơn, lọc đơn, đổi trạng thái, hủy, thanh toán, thống kê |
| `promotionModel.js` | `promotions` | Tìm mã còn hạn, thêm, sửa, bật/tắt, xóa mã; `calculateDiscount` tính số tiền giảm |
| `addressModel.js` | `addresses` | Sổ địa chỉ: lấy, thêm, sửa, xóa, đặt mặc định |
| `reviewModel.js` | `reviews` | Đánh giá món, điểm trung bình |
| `storeModel.js` | `store_info` | Thông tin cửa hàng, mở/đóng, phí giao |

### 3.6 Script quản lý CSDL (`scripts/`)

| File | Chức năng |
|---|---|
| `initDatabase.js` | Tạo CSDL và các bảng từ `schema.sql` (`npm run db:init`) |
| `migrateDatabase.js` | Nâng cấp CSDL cũ: thêm cột, chỉ mục, bảng còn thiếu, giữ nguyên dữ liệu |
| `seedDatabase.js` | Nạp dữ liệu mẫu hoặc dữ liệu thật từ `database/seed/` |
| `createAdmin.js` | Tạo tài khoản quản trị viên |

### 3.7 Kiểm thử (`tests/`)

| File | Chức năng |
|---|---|
| `unit.test.js` | Kiểm thử hàm: tính giảm giá, tùy chọn món, trạng thái đơn, mật khẩu, JWT, kiểm tra dữ liệu, VNPAY, định lượng |
| `api.test.js` | Kiểm thử API: đăng ký, đăng nhập, món ăn, danh mục, lỗi 404/400 |
| `pages.test.js` | Kiểm tra các trang HTML và file tĩnh được phục vụ đúng |
| `mockDb.js` | CSDL giả trong bộ nhớ, dùng thay MySQL khi chạy test |

## 4. Giao diện (`frontend/`)

### 4.1 Trang HTML (`pages/`)

| File | Chức năng |
|---|---|
| `index.html` | Trang chủ: banner, tìm kiếm, danh mục, món nổi bật |
| `login.html` | Thiết kế giao diện trang đăng nhập (email hoặc số điện thoại) |
| `register.html` | Thiết kế giao diện trang đăng ký tài khoản |
| `forpass.html` | Thiết kế giao diện trang quên mật khẩu |
| `reset-password.html` | Trang đặt mật khẩu mới từ liên kết |
| `menu.html` | Trang thực đơn: lọc danh mục, giá, từ khóa, phân trang |
| `product.html` | Trang chi tiết món: tùy chọn, số lượng, thêm vào giỏ, đánh giá |
| `cart.html` | Trang giỏ hàng: sửa số lượng, mã giảm giá, tổng tiền |
| `checkout.html` | Trang đặt hàng: địa chỉ, phương thức thanh toán |
| `order-success.html` | Trang đặt hàng thành công và thanh toán VNPAY |
| `orders.html` | Trang danh sách đơn hàng của tôi |
| `order-detail.html` | Trang chi tiết đơn: tiến trình, hủy, xác nhận nhận hàng, đánh giá |
| `account.html` | Trang tài khoản: hồ sơ, đổi mật khẩu, sổ địa chỉ |
| `contact.html` | Trang liên hệ |
| `staff/orders.html` | Trang nhân viên xử lý đơn hàng |
| `admin/dashboard.html` | Quản trị: bảng thống kê |
| `admin/products.html` | Quản trị: món ăn, ảnh, định lượng |
| `admin/categories.html` | Quản trị: danh mục |
| `admin/customers.html` | Quản trị: tài khoản |
| `admin/promotions.html` | Quản trị: mã giảm giá |
| `admin/store.html` | Quản trị: thông tin cửa hàng |

### 4.2 JavaScript dùng chung (`js/`)

| File | Chức năng |
|---|---|
| `api.js` | Gọi API máy chủ (`Api.get/post/put/patch/delete`), lưu token (`Auth`), hàm tiện ích: định dạng giá, thông báo nổi, link giữa các trang |
| `layout.js` + `layout/` | Khung chung cho mọi trang |
| `layout/auth-area.js` | Nút đăng nhập hoặc menu tài khoản trên header |
| `layout/store-info.js` | Thông tin cửa hàng ở footer, thông báo khi cửa hàng đóng |
| `layout/header-search.js` | Ô tìm kiếm trên header |
| `layout/require-role.js` | Chặn trang khi chưa đăng nhập hoặc sai vai trò |
| `layout/confirm-dialog.js` | Hộp thoại xác nhận dùng chung |
| `layout/pagination.js` | Nút phân trang dùng chung |
| `cart.js` + `cart/` | Giỏ hàng: dùng API khi đã đăng nhập, dùng localStorage khi chưa |
| `cart/guest-cart.js` | Giỏ tạm của khách chưa đăng nhập (localStorage) |
| `cart/cart-options.js` | Tính tùy chọn món giống máy chủ |
| `product-card.js` | Tạo thẻ món ăn, hộp thoại mời đăng nhập |

### 4.3 JavaScript từng trang

| File | Trang | Chức năng |
|---|---|---|
| `main.js` | Trang chủ | Tải danh mục, món nổi bật, tìm kiếm |
| `login.js` | Đăng nhập | Kiểm tra form, gọi API đăng nhập, chuyển trang theo vai trò |
| `register.js` | Đăng ký | Kiểm tra form, gọi API đăng ký |
| `forpass.js` | Quên mật khẩu | Gửi email yêu cầu đặt lại mật khẩu |
| `reset-password.js` | Đặt lại mật khẩu | Gửi mật khẩu mới kèm mã trong liên kết |
| `menu.js` | Thực đơn | Bộ lọc, lưu bộ lọc lên URL, tải và phân trang món |
| `product.js` + `product/` | Chi tiết món | `render-product.js` vẽ chi tiết và đánh giá; `product-options.js` khu vực chọn tùy chọn; `product-actions.js` tính giá, số lượng, thêm vào giỏ |
| `cart-page.js` + `cart-page/` | Giỏ hàng | `render-cart.js` vẽ giỏ; `cart-events.js` sửa số lượng, xóa, áp mã; `voucher.js` danh sách mã giảm giá |
| `checkout.js` + `checkout/` | Đặt hàng | `render-checkout.js` vẽ trang; `order-summary.js` tóm tắt tiền; `place-order.js` gửi đơn |
| `order-success.js` | Đặt hàng thành công | Hiện đơn vừa đặt, thanh toán VNPAY hoặc giả lập |
| `orders.js` | Đơn của tôi | Danh sách đơn có phân trang |
| `order-detail.js` + `order-detail/` | Chi tiết đơn | `render-order.js` vẽ đơn và tiến trình; `order-actions.js` hủy, xác nhận nhận hàng; `review-dialog.js` đánh giá món |
| `account.js` + `account/` | Tài khoản | `profile.js` hồ sơ; `password.js` đổi mật khẩu; `address-list.js` sổ địa chỉ; `address-dialog.js` thêm/sửa địa chỉ |
| `contact.js` | Liên hệ | Hiện thông tin cửa hàng |
| `staff-orders.js` + `staff-orders/` | Nhân viên | `order-summary.js` thống kê theo thời gian; `order-table.js` bảng đơn và thao tác; `order-modal.js` chi tiết đơn |
| `admin-dashboard.js` | Quản trị | Thống kê doanh thu, đơn hàng |
| `admin-products.js` + `admin-products/` | Quản trị món | `product-table.js` bảng món; `product-form.js` thêm/sửa món; `image-upload.js` chọn ảnh; `recipe-form.js` định lượng nguyên liệu |
| `admin-categories.js` | Quản trị danh mục | Thêm, sửa, xóa danh mục |
| `admin-customers.js` | Quản trị tài khoản | Tìm kiếm, đổi vai trò, khóa/mở khóa |
| `admin-promotions.js` | Quản trị mã giảm giá | Thêm, sửa, bật/tắt, xóa mã |
| `admin-store.js` | Quản trị cửa hàng | Sửa thông tin, mở/đóng cửa hàng |

### 4.4 CSS (`css/`)

| File | Chức năng |
|---|---|
| `main.css` + `main/` | Giao diện khung trang và trang chủ: reset, header, banner, danh mục, thẻ món, banner giao hàng, responsive |
| `components.css` + `components/` | Thành phần dùng chung: nút, form, bảng, nhãn trạng thái, hộp thoại, thông báo nổi, phân trang, giỏ hàng, sao đánh giá, tiến trình đơn, footer, menu tài khoản, khu quản trị |
| `login.css` + `login/` | Giao diện trang đăng nhập |
| `register.css` + `register/` | Giao diện trang đăng ký |
| `forpass.css` + `forpass/` | Giao diện trang quên mật khẩu |

### 4.5 Tài nguyên (`assets/`)

| Thư mục | Chức năng |
|---|---|
| `assets/images/` | Logo, ảnh banner, ảnh nền trang quên mật khẩu |
| `assets/images/products/` | Ảnh minh họa các món ăn |
| `assets/icons/` | Biểu tượng (giỏ hàng) |
