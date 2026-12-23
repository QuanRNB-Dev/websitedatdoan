// Lỗi có kèm mã HTTP, dùng để trả thông báo thân thiện cho người dùng
class HttpError extends Error {
    // status: mã HTTP (400, 401, 404...), message: thông báo trả cho người dùng.
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}
module.exports = HttpError;
