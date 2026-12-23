/**
 * Nâng cấp cấu trúc CSDL đang chạy lên phiên bản mới mà KHÔNG xóa dữ liệu.
 * Chạy: npm run db:migrate
 *
 * Khác với db:init (xóa và tạo lại toàn bộ bảng), script này chỉ thêm những
 * cột / bảng còn thiếu. Chạy nhiều lần cũng không sao: phần nào đã có thì bỏ qua.
 */
const mysql = require('mysql2/promise');
const { DB } = require('../config/env');

// Kiểm tra bảng đã có cột chưa.
async function columnExists(conn, table, column) {
    const [rows] = await conn.query(
        `SELECT 1 FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`, [table, column]);
    return rows.length > 0;
}

// Kiểm tra bảng đã có chỉ mục chưa.
async function indexExists(conn, table, index) {
    const [rows] = await conn.query(
        `SELECT 1 FROM information_schema.STATISTICS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?`, [table, index]);
    return rows.length > 0;
}

// Kiểm tra bảng đã tồn tại chưa.
async function tableExists(conn, table) {
    const [rows] = await conn.query(
        `SELECT 1 FROM information_schema.TABLES
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?`, [table]);
    return rows.length > 0;
}

// Mỗi bước: kiểm tra đã làm chưa, chưa thì thực hiện
const STEPS = [
    {
        name: 'Bảng product_images (lưu ảnh món ăn tải lên)',
        done: (c) => tableExists(c, 'product_images'),
        run: (c) => c.query(`
            CREATE TABLE product_images (
              id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
              mime_type VARCHAR(30) NOT NULL,
              data MEDIUMBLOB NOT NULL,
              created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`)
    },
    {
        name: 'Cột cart_items.options_key',
        done: (c) => columnExists(c, 'cart_items', 'options_key'),
        run: (c) => c.query(
            "ALTER TABLE cart_items ADD COLUMN options_key VARCHAR(100) NOT NULL DEFAULT '' AFTER quantity")
    },
    {
        name: 'Cột cart_items.options_json',
        done: (c) => columnExists(c, 'cart_items', 'options_json'),
        run: (c) => c.query('ALTER TABLE cart_items ADD COLUMN options_json VARCHAR(1000) NULL AFTER options_key')
    },
    {
        // Thêm khóa mới trước rồi mới bỏ khóa cũ: khóa ngoại cart_id luôn có chỉ mục để dùng
        name: 'Khóa duy nhất cart_items (cart_id, product_id, options_key)',
        done: (c) => indexExists(c, 'cart_items', 'uq_cart_line'),
        run: (c) => c.query(
            'ALTER TABLE cart_items ADD UNIQUE KEY uq_cart_line (cart_id, product_id, options_key)')
    },
    {
        name: 'Bỏ khóa cũ cart_items (cart_id, product_id)',
        done: async (c) => !(await indexExists(c, 'cart_items', 'uq_cart_product')),
        run: (c) => c.query('ALTER TABLE cart_items DROP INDEX uq_cart_product')
    },
    {
        name: 'Cột order_items.options_text',
        done: (c) => columnExists(c, 'order_items', 'options_text'),
        run: (c) => c.query('ALTER TABLE order_items ADD COLUMN options_text VARCHAR(500) NULL AFTER product_image')
    },
    {
        name: "Loại mã giảm giá 'freeship' (miễn phí giao hàng)",
        done: async (c) => {
            const [rows] = await c.query(
                `SELECT COLUMN_TYPE AS type FROM information_schema.COLUMNS
                 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'promotions' AND COLUMN_NAME = 'discount_type'`);
            return rows.length > 0 && rows[0].type.includes("'freeship'");
        },
        run: (c) => c.query(
            "ALTER TABLE promotions MODIFY discount_type ENUM('percent','fixed','freeship') NOT NULL")
    },
    {
        name: 'Bảng ingredients (nguyên liệu)',
        done: (c) => tableExists(c, 'ingredients'),
        run: (c) => c.query(`
            CREATE TABLE ingredients (
              id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
              name VARCHAR(100) NOT NULL UNIQUE,
              unit VARCHAR(20) NOT NULL,
              created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`)
    },
    {
        name: 'Bảng product_ingredients (định lượng món ăn)',
        done: (c) => tableExists(c, 'product_ingredients'),
        run: (c) => c.query(`
            CREATE TABLE product_ingredients (
              product_id INT UNSIGNED NOT NULL,
              ingredient_id INT UNSIGNED NOT NULL,
              quantity DECIMAL(10,2) NOT NULL,
              PRIMARY KEY (product_id, ingredient_id),
              FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
              FOREIGN KEY (ingredient_id) REFERENCES ingredients(id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`)
    }
];

// Chạy lần lượt các bước nâng cấp còn thiếu.
async function main() {
    let conn;
    try {
        conn = await mysql.createConnection({ ...DB, multipleStatements: false });
    } catch (error) {
        console.error('Không kết nối được MySQL:', error.message);
        console.error('Kiểm tra lại DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, DB_PORT trong file backend/.env');
        process.exit(1);
    }

    try {
        if (!(await tableExists(conn, 'cart_items'))) {
            console.error('Chưa có bảng nào. Với CSDL mới hãy chạy: npm run db:init');
            process.exitCode = 1;
            return;
        }

        let changed = 0;
        for (const step of STEPS) {
            if (await step.done(conn)) {
                console.log(`  [đã có]   ${step.name}`);
                continue;
            }
            await step.run(conn);
            changed += 1;
            console.log(`  [đã thêm] ${step.name}`);
        }
        console.log(changed ? `\nHoàn tất: đã nâng cấp ${changed} mục, dữ liệu cũ được giữ nguyên.`
            : '\nCSDL đã ở phiên bản mới nhất, không cần thay đổi.');
    } catch (error) {
        console.error('Lỗi khi nâng cấp CSDL:', error.message);
        process.exitCode = 1;
    } finally {
        await conn.end();
    }
}

main();
