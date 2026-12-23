# Ghi chú chức năng từng file

Danh sách các file trong dự án và chức năng của từng file. Chi tiết từng hàm xem ghi chú ngay trong code.

---

## 0. Tổng quan: vai trò của frontend, backend, database

Dự án chia làm 3 phần, mỗi phần một nhiệm vụ:

| Phần | Thư mục | Công nghệ | Nhiệm vụ |
|---|---|---|---|
| Frontend (giao diện) | `frontend/` | HTML, CSS, JavaScript thuần | Hiển thị trang cho người dùng, nhận thao tác (bấm nút, điền form), gọi API backend và vẽ kết quả lên trang |
| Backend (máy chủ) | `backend/` | Node.js + Express | Nhận yêu cầu từ frontend, kiểm tra dữ liệu và quyền, xử lý nghiệp vụ (tính tiền, đặt đơn, thanh toán...), đọc/ghi database, trả kết quả JSON |
| Database (cơ sở dữ liệu) | `database/` | MySQL | Lưu trữ lâu dài mọi dữ liệu: tài khoản, món ăn, giỏ hàng, đơn hàng, thanh toán, mã giảm giá, đánh giá, cửa hàng |

### 0.1 Chức năng cụ thể của frontend

- **Hiển thị:** trang chủ, thực đơn, chi tiết món, giỏ hàng, đặt hàng, đơn hàng, tài khoản, trang nhân viên, trang quản trị.
- **Kiểm tra form trước khi gửi:** email, số điện thoại, mật khẩu, địa chỉ... (backend vẫn kiểm tra lại).
- **Lưu trạng thái đăng nhập:** token JWT và thông tin người dùng trong `localStorage`/`sessionStorage` (`frontend/js/api.js`, đối tượng `Auth`).
- **Giỏ hàng khi chưa đăng nhập:** lưu trong `localStorage` (`frontend/js/cart/guest-cart.js`). Khi đăng nhập, giỏ này được gộp vào giỏ trên máy chủ.
- **Chặn trang theo vai trò:** trang nhân viên và quản trị bắt đăng nhập đúng vai trò (`frontend/js/layout/require-role.js`).
- **Gọi API:** mọi trang gọi backend qua `Api.get/post/put/patch/delete` trong `frontend/js/api.js`.

Frontend **không** tự tính giá cuối cùng hay quyết định quyền: mọi thứ quan trọng đều do backend kiểm tra lại.

### 0.2 Chức năng cụ thể của backend

- **Xác thực và phân quyền:** đăng ký, đăng nhập, băm mật khẩu (scrypt), tạo và kiểm tra token JWT; 3 vai trò `customer` (khách), `staff` (nhân viên), `admin` (quản trị) (`backend/middleware/auth.js`).
- **Kiểm tra dữ liệu đầu vào:** mọi dữ liệu gửi lên đều được kiểm tra lại (`backend/utils/validators.js` và các hàm `validate...` trong controller).
- **Thực đơn:** tìm kiếm, lọc theo danh mục và giá, phân trang, món nổi bật, món liên quan, tùy chọn món.
- **Giỏ hàng:** thêm/sửa/xóa món, tính đơn giá kèm tùy chọn, phí giao hàng, áp mã giảm giá, tổng tiền.
- **Đặt hàng:** tạo đơn từ giỏ hàng, lưu món trong đơn, ghi lịch sử trạng thái. Trạng thái đơn đi theo thứ tự: chờ xác nhận (`pending`) → đang chế biến (`preparing`) → đang giao (`delivering`) → hoàn thành (`completed`). Chỉ hủy được khi đơn còn `pending` hoặc `preparing`.
- **Thanh toán:** thanh toán khi nhận hàng, VNPAY (tạo link, kiểm tra chữ ký kết quả), thanh toán giả lập khi chạy thử.
- **Nhân viên:** xem, lọc đơn, thống kê số đơn theo thời gian, chuyển trạng thái, hủy đơn.
- **Quản trị:** thống kê doanh thu; quản lý món ăn, ảnh món, nguyên liệu và định lượng, danh mục, tài khoản (khóa, đổi vai trò), thông tin cửa hàng (mở/đóng nhận đơn), mã giảm giá.
- **Phục vụ giao diện:** backend phục vụ luôn thư mục `frontend/`, nên frontend và backend chạy chung một địa chỉ.

Cấu trúc xử lý một yêu cầu trong backend:

```
routes/     nhận đường dẫn API, gắn middleware kiểm tra đăng nhập/quyền
  -> controllers/  kiểm tra dữ liệu, xử lý nghiệp vụ, trả JSON
    -> models/     chạy câu lệnh SQL với database
```

### 0.3 Chức năng cụ thể của database

- Lưu toàn bộ dữ liệu của website trong 16 bảng MySQL (chi tiết ở mục 2.1).
- Bảo đảm dữ liệu đúng: email và số điện thoại không trùng, khóa ngoại liên kết giữa các bảng (đơn hàng thuộc người dùng, món thuộc danh mục...).
- Đơn hàng lưu lại tên, giá, ảnh món tại thời điểm đặt (`order_items`), nên sửa hoặc xóa món sau này không làm sai đơn cũ.
- Tạo bảng bằng `npm run db:init`, nạp dữ liệu bằng `npm run db:seed`, nâng cấp CSDL cũ bằng `npm run db:migrate` (chạy trong thư mục `backend/`).

### 0.4 Frontend liên kết với backend như thế nào

1. **Frontend gửi yêu cầu:** `frontend/js/api.js`, hàm `request()` gọi `fetch('/api' + đường dẫn)`. Nếu đã đăng nhập, hàm gắn token vào header `Authorization: Bearer <token>`.
2. **Backend nhận yêu cầu:** `backend/server.js` gắn từng nhóm đường dẫn `/api/...` vào file trong `backend/routes/`.
3. **Backend xử lý:** route gọi hàm trong `backend/controllers/`, controller gọi `backend/models/`.
4. **Backend với database:** model dùng pool kết nối trong `backend/config/db.js` để chạy SQL. Thông tin kết nối lấy từ file `backend/.env`.
5. **Trả kết quả:** backend trả JSON dạng `{ success, message, data }`, frontend đọc và vẽ lên trang.

Ví dụ luồng đăng nhập:

```
login.html + login.js
  -> Api.post('/auth/login')            (frontend/js/api.js)
  -> POST /api/auth/login               (backend/server.js)
  -> routes/authRoutes.js
  -> controllers/authController.login   (kiểm tra tài khoản, mật khẩu, tạo token)
  -> models/userModel.findByAccount
  -> bảng users trong MySQL
```

### 0.5 Chức năng từng thư mục

```
website đặt đồ ăn 1/
├── backend/                 Máy chủ Node.js + Express
│   ├── config/              Cấu hình: biến môi trường, kết nối MySQL, tùy chọn món
│   ├── middleware/          Kiểm tra trước khi vào controller: đăng nhập, quyền, xử lý lỗi
│   ├── routes/              Khai báo đường dẫn API và chỉ tới hàm controller xử lý
│   ├── controllers/         Xử lý nghiệp vụ của từng API
│   ├── models/              Chạy câu lệnh SQL với database
│   ├── utils/               Hàm tiện ích dùng chung: JWT, mật khẩu, kiểm tra dữ liệu, VNPAY
│   ├── scripts/             Lệnh quản lý database: tạo bảng, nạp dữ liệu, nâng cấp, tạo admin
│   └── tests/               Kiểm thử tự động (npm test)
├── database/                Cơ sở dữ liệu
│   └── seed/                Dữ liệu ban đầu để nạp vào database
│       ├── sample/          Dữ liệu mẫu để chạy thử
│       └── real/            Dữ liệu thật của cửa hàng
├── frontend/                Giao diện người dùng
│   ├── pages/               Các trang HTML
│   │   ├── staff/           Trang dành cho nhân viên
│   │   └── admin/           Trang dành cho quản trị viên
│   ├── js/                  Code JavaScript: gọi API và vẽ dữ liệu lên trang
│   │   ├── layout/          Phần dùng chung cho mọi trang: header, footer, phân trang, hộp thoại
│   │   ├── cart/            Xử lý giỏ hàng dùng chung (giỏ tạm, tùy chọn món)
│   │   ├── product/         Các phần của trang chi tiết món
│   │   ├── cart-page/       Các phần của trang giỏ hàng
│   │   ├── checkout/        Các phần của trang đặt hàng
│   │   ├── order-detail/    Các phần của trang chi tiết đơn
│   │   ├── account/         Các phần của trang tài khoản
│   │   ├── staff-orders/    Các phần của trang nhân viên xử lý đơn
│   │   └── admin-products/  Các phần của trang quản trị món ăn
│   ├── css/                 Giao diện (màu sắc, bố cục, kích thước)
│   │   ├── main/            Khung trang và trang chủ
│   │   ├── components/      Thành phần dùng chung: nút, form, bảng, hộp thoại...
│   │   ├── login/           Trang đăng nhập
│   │   ├── register/        Trang đăng ký
│   │   └── forpass/         Trang quên mật khẩu
│   └── assets/              Tài nguyên tĩnh
│       ├── images/          Logo, banner, ảnh nền
│       │   └── products/    Ảnh minh họa món ăn
│       └── icons/           Biểu tượng
└── tham-khao/               Thiết kế ban đầu để tham khảo, không dùng khi chạy
```

Chi tiết từng thư mục backend:

| Thư mục | Dùng để làm gì | Ví dụ |
|---|---|---|
| `config/` | Chứa cấu hình dùng chung cho cả máy chủ. Đổi cổng, thông tin database, khóa bí mật thì sửa file `.env`, không sửa code | `db.js` tạo kết nối MySQL |
| `middleware/` | Chứa các hàm chạy **trước** controller để kiểm tra yêu cầu. Không đạt thì trả lỗi ngay, không vào controller | `requireAuth` chặn người chưa đăng nhập, `requireRole('admin')` chỉ cho admin |
| `routes/` | Như "bảng chỉ đường": mỗi dòng nối một đường dẫn + phương thức (GET, POST...) tới một hàm controller. Không chứa xử lý nghiệp vụ | `router.post('/login', wrap(controller.login))` nghĩa là `POST /api/auth/login` do `authController.login` xử lý |
| `controllers/` | Nơi xử lý chính của mỗi API: đọc dữ liệu gửi lên, kiểm tra, tính toán, gọi model, trả JSON về frontend | `cartController.buildCart` tính tạm tính, phí giao, giảm giá, tổng tiền |
| `models/` | Chỉ làm việc với database: mỗi hàm là một câu lệnh SQL. Controller gọi model, không viết SQL trực tiếp | `userModel.findByAccount` tìm tài khoản theo email hoặc SĐT |
| `utils/` | Hàm nhỏ dùng ở nhiều nơi, không thuộc riêng API nào | `password.js` băm mật khẩu |
| `scripts/` | Chạy bằng tay qua `npm run ...`, không chạy khi website hoạt động | `npm run db:init` tạo bảng |
| `tests/` | Kiểm tra code chạy đúng, dùng database giả nên không cần MySQL | `npm test` |

Chi tiết từng thư mục frontend:

| Thư mục | Dùng để làm gì |
|---|---|
| `pages/` | Khung HTML của từng trang: bố cục, ô nhập, nút. Dữ liệu (món, đơn hàng...) do JavaScript điền vào sau |
| `js/` | Mỗi trang có một file JS chính cùng tên (`menu.html` dùng `menu.js`). Trang lớn được tách nhỏ vào thư mục cùng tên (`product.js` + thư mục `product/`); các phần trong thư mục được nạp trước file chính |
| `css/` | Mỗi trang lớn có một file CSS chính (`login.css`) nạp các phần nhỏ trong thư mục cùng tên (`login/`) |
| `assets/` | Ảnh và biểu tượng dùng trên giao diện |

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

### 2.1 Các bảng trong database

| Bảng | Lưu gì | Dùng cho chức năng |
|---|---|---|
| `users` | Tài khoản: họ tên, email, SĐT, mật khẩu đã băm, vai trò, trạng thái khóa, mã đặt lại mật khẩu | Đăng ký, đăng nhập, phân quyền, quên mật khẩu, quản trị tài khoản |
| `addresses` | Sổ địa chỉ giao hàng của từng người dùng, địa chỉ mặc định | Trang tài khoản, chọn địa chỉ khi đặt hàng |
| `categories` | Danh mục món: tên, slug, biểu tượng, thứ tự, ẩn/hiện | Lọc thực đơn, quản trị danh mục |
| `products` | Món ăn: tên, mô tả, giá, giá khuyến mãi, ảnh, nhãn, đang bán hay không | Thực đơn, chi tiết món, quản trị món |
| `product_images` | Ảnh món tải lên (dữ liệu nhị phân) | Ảnh món do quản trị viên tải lên |
| `ingredients` | Nguyên liệu và đơn vị tính | Quản trị định lượng |
| `product_ingredients` | Định lượng: mỗi món dùng bao nhiêu của nguyên liệu nào | Quản trị định lượng |
| `carts` | Giỏ hàng của mỗi người dùng (mỗi người một giỏ) | Giỏ hàng |
| `cart_items` | Món trong giỏ: số lượng, tùy chọn đã chọn | Giỏ hàng |
| `promotions` | Mã giảm giá: loại giảm (phần trăm, số tiền, miễn phí giao), giá trị, đơn tối thiểu, thời hạn, số lượt dùng | Áp mã ở giỏ hàng, quản trị mã giảm giá |
| `orders` | Đơn hàng: mã đơn, người nhận, địa chỉ, tạm tính, phí giao, giảm giá, tổng tiền, phương thức và trạng thái thanh toán, trạng thái đơn | Đặt hàng, theo dõi đơn, nhân viên xử lý, thống kê |
| `order_items` | Món trong đơn: tên, ảnh, tùy chọn, đơn giá, số lượng tại thời điểm đặt | Chi tiết đơn |
| `order_status_history` | Lịch sử đổi trạng thái đơn: trạng thái, ai đổi, ghi chú, thời gian | Tiến trình đơn, nhân viên xem ai đã xử lý |
| `payments` | Các lần thanh toán: phương thức, số tiền, trạng thái, mã giao dịch | Thanh toán VNPAY, giả lập |
| `reviews` | Đánh giá món: số sao, nhận xét, thuộc đơn nào | Đánh giá sau khi nhận hàng, hiện ở chi tiết món |
| `store_info` | Thông tin cửa hàng (chỉ 1 dòng): tên, địa chỉ, SĐT, giờ mở/đóng, phí giao, đang nhận đơn hay không | Footer, trang liên hệ, phí giao, quản trị cửa hàng |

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
