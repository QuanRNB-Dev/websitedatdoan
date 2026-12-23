/**
 * Tạo cơ sở dữ liệu và toàn bộ bảng từ file database/schema.sql
 * Chạy: npm run db:init
 *
 * CẢNH BÁO: script này XÓA và tạo lại các bảng. Mọi dữ liệu cũ sẽ mất.
 */
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { DB } = require('../config/env');

const SCHEMA_FILE = path.join(__dirname, '../../database/schema.sql');

// Tách file SQL thành từng câu lệnh, bỏ qua dấu ; nằm trong chuỗi hoặc chú thích
function splitStatements(sql) {
    const statements = [];
    let current = '';
    let inSingle = false;
    let inDouble = false;
    let inLineComment = false;
    let inBlockComment = false;

    for (let i = 0; i < sql.length; i += 1) {
        const ch = sql[i];
        const next = sql[i + 1];

        if (inLineComment) {
            if (ch === '\n') { inLineComment = false; current += ch; }
            continue;
        }
        if (inBlockComment) {
            if (ch === '*' && next === '/') { inBlockComment = false; i += 1; }
            continue;
        }
        if (!inSingle && !inDouble) {
            if (ch === '-' && next === '-') { inLineComment = true; i += 1; continue; }
            if (ch === '/' && next === '*') { inBlockComment = true; i += 1; continue; }
        }

        if (ch === "'" && !inDouble && sql[i - 1] !== '\\') inSingle = !inSingle;
        else if (ch === '"' && !inSingle && sql[i - 1] !== '\\') inDouble = !inDouble;

        if (ch === ';' && !inSingle && !inDouble) {
            if (current.trim()) statements.push(current.trim());
            current = '';
            continue;
        }
        current += ch;
    }
    if (current.trim()) statements.push(current.trim());
    return statements;
}

// Đọc file schema, tách câu lệnh và chạy lần lượt.
async function main() {
    if (!fs.existsSync(SCHEMA_FILE)) {
        console.error(`Không tìm thấy file schema: ${SCHEMA_FILE}`);
        process.exit(1);
    }

    let connection;
    try {
        // Kết nối không chỉ định database để có thể tạo mới
        connection = await mysql.createConnection({
            host: DB.host, user: DB.user, password: DB.password, port: DB.port,
            ssl: DB.ssl,
            multipleStatements: false
        });
    } catch (error) {
        console.error('Không kết nối được MySQL:', error.message);
        console.error('Kiểm tra lại DB_HOST, DB_USER, DB_PASSWORD, DB_PORT trong file backend/.env');
        process.exit(1);
    }

    try {
        try {
            await connection.query(
                `CREATE DATABASE IF NOT EXISTS \`${DB.database}\`
                 CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
            console.log(`Đã tạo/kiểm tra cơ sở dữ liệu: ${DB.database}`);
        } catch (error) {
            // Một số dịch vụ cloud không cho tạo database mới: dùng database có sẵn
            console.warn(`Không tạo được database (${error.message}), dùng database có sẵn: ${DB.database}`);
        }

        await connection.changeUser({ database: DB.database });

        const sql = fs.readFileSync(SCHEMA_FILE, 'utf8');
        const statements = splitStatements(sql);

        for (const statement of statements) {
            await connection.query(statement);
        }

        const [tables] = await connection.query('SHOW TABLES');
        console.log(`Đã tạo ${tables.length} bảng:`);
        console.log('  ' + tables.map((t) => Object.values(t)[0]).join(', '));
        console.log('\nBước tiếp theo: npm run db:seed   (nạp dữ liệu mẫu)');
    } catch (error) {
        console.error('Lỗi khi tạo bảng:', error.message);
        process.exitCode = 1;
    } finally {
        await connection.end();
    }
}

main();
