/**
 * Tạo tài khoản quản trị viên thật (không ghi mật khẩu vào file dữ liệu).
 *
 * Cách dùng:
 *   ADMIN_NAME="Nguyễn Văn A" ADMIN_EMAIL="admin@domain.com" \
 *   ADMIN_PHONE="0912345678" ADMIN_PASSWORD="matkhau123" npm run create-admin
 *
 * Thêm ADMIN_ROLE=staff để tạo tài khoản nhân viên.
 */
const db = require('../config/db');
const { hashPassword } = require('../utils/password');
const { isEmail, isPhone, normalizePhone, normalizeEmail, passwordError } = require('../utils/validators');

// Kiểm tra thông tin, tạo mới hoặc nâng quyền tài khoản thành admin.
async function main() {
    const name = process.env.ADMIN_NAME;
    const email = process.env.ADMIN_EMAIL;
    const phone = process.env.ADMIN_PHONE;
    const password = process.env.ADMIN_PASSWORD;
    const role = (process.env.ADMIN_ROLE || 'admin').toLowerCase();

    const errors = [];
    if (!name || name.trim().length < 2) errors.push('ADMIN_NAME không hợp lệ');
    if (!isEmail(email)) errors.push('ADMIN_EMAIL không hợp lệ');
    if (!isPhone(phone)) errors.push('ADMIN_PHONE không hợp lệ (10 số, bắt đầu bằng 0)');
    const pwError = passwordError(password);
    if (pwError) errors.push(`ADMIN_PASSWORD: ${pwError}`);
    if (!['admin', 'staff'].includes(role)) errors.push('ADMIN_ROLE chỉ nhận admin hoặc staff');

    if (errors.length) {
        console.error('Thiếu hoặc sai thông tin:');
        errors.forEach((e) => console.error('  - ' + e));
        console.error('\nVí dụ:');
        console.error('  ADMIN_NAME="Nguyễn Văn A" ADMIN_EMAIL="admin@domain.com" \\');
        console.error('  ADMIN_PHONE="0912345678" ADMIN_PASSWORD="matkhau123" npm run create-admin');
        process.exit(1);
    }

    const mail = normalizeEmail(email);
    const tel = normalizePhone(phone);

    try {
        const [rows] = await db.query('SELECT id, role FROM users WHERE email = ? OR phone = ? LIMIT 1', [mail, tel]);
        if (rows.length) {
            await db.query('UPDATE users SET full_name = ?, password_hash = ?, role = ?, status = \'active\' WHERE id = ?',
                [name.trim(), hashPassword(password), role, rows[0].id]);
            console.log(`Đã cập nhật tài khoản sẵn có (id = ${rows[0].id}) thành ${role}.`);
        } else {
            const [result] = await db.query(
                'INSERT INTO users (full_name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)',
                [name.trim(), mail, tel, hashPassword(password), role]);
            console.log(`Đã tạo tài khoản ${role} (id = ${result.insertId}): ${mail}`);
        }
    } catch (error) {
        console.error('Lỗi:', error.message);
        process.exitCode = 1;
    } finally {
        await db.end();
    }
}

main();
