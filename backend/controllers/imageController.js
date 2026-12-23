/**
 * Xử lý ảnh món ăn: nhận ảnh tải lên (base64) lưu vào CSDL và trả ảnh ra theo id.
 */
const ProductImage = require('../models/productImageModel');
const HttpError = require('../utils/httpError');

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB

// Nhận diện định dạng bằng các byte đầu của tệp, không tin phần đuôi tên tệp
function detectImageType(buffer) {
    if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
    if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
        return 'image/png';
    }
    if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
        return 'image/webp';
    }
    return null;
}

// POST /api/admin/uploads  { data: "data:image/png;base64,..." hoặc chuỗi base64 }
exports.upload = async (req, res) => {
    const raw = typeof req.body.data === 'string' ? req.body.data : '';
    const base64 = raw.includes(',') ? raw.slice(raw.indexOf(',') + 1) : raw;
    if (!base64) throw new HttpError(400, 'Vui lòng chọn hình ảnh');

    const buffer = Buffer.from(base64, 'base64');
    if (!buffer.length) throw new HttpError(400, 'Tệp hình ảnh không hợp lệ');
    if (buffer.length > MAX_BYTES) throw new HttpError(400, 'Hình ảnh vượt quá dung lượng cho phép (tối đa 2 MB)');

    const mimeType = detectImageType(buffer);
    if (!mimeType) throw new HttpError(400, 'Định dạng hình ảnh không hỗ trợ (chỉ nhận .jpg, .png, .webp)');

    const id = await ProductImage.create(mimeType, buffer);
    res.status(201).json({ success: true, message: 'Đã tải ảnh lên', data: { id, url: `/api/images/${id}` } });
};

// GET /api/images/:id - ai cũng xem được (ảnh hiển thị trên thực đơn)
exports.serve = async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new HttpError(404, 'Không tìm thấy hình ảnh');

    const image = await ProductImage.findById(id);
    if (!image) throw new HttpError(404, 'Không tìm thấy hình ảnh');

    res.set({
        'Content-Type': image.mime_type,
        'X-Content-Type-Options': 'nosniff',
        // Mỗi ảnh tải lên có mã riêng và không bao giờ bị sửa, nên cho trình duyệt lưu lâu
        'Cache-Control': 'public, max-age=31536000, immutable'
    });
    res.send(image.data);
};

exports.MAX_BYTES = MAX_BYTES;
