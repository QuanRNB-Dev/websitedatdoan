// Lỗi có kèm mã HTTP, dùng để trả thông báo thân thiện cho người dùng
class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}
module.exports = HttpError;
