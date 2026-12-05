const mongoose = require("mongoose");

async function connectDB() {
    try {
        const mongoUri = process.env.MONGO_URI?.trim() || process.env.MONGODB_URI?.trim();
        const {
            MONGODB_HOST: host,
            MONGODB_PORT: port = "27017",
            MONGODB_DATABASE: database,
            MONGODB_USERNAME: username,
            MONGODB_PASSWORD: password,
            MONGODB_AUTH_SOURCE: authSource = database,
        } = process.env;
        const hasFieldConfig = [
            host, process.env.MONGODB_PORT, database, username, password,
            process.env.MONGODB_AUTH_SOURCE,
        ].some((value) => value !== undefined);

        if (mongoUri) {
            await mongoose.connect(mongoUri);
        } else if (hasFieldConfig) {
            if (!host?.trim() || !database?.trim() || !username?.trim() || !password || !authSource?.trim()) {
                throw new Error("Vui lòng cấu hình đầy đủ máy chủ, cơ sở dữ liệu, tài khoản và mật khẩu MongoDB");
            }

            if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
                throw new Error("MONGODB_PORT phải là số cổng từ 1 đến 65535");
            }

            await mongoose.connect(`mongodb://${host}:${port}/`, {
                dbName: database,
                user: username,
                pass: password,
                authSource,
            });
        } else {
            throw new Error("Vui lòng cấu hình kết nối MongoDB trong server/.env");
        }

        console.log(`Đã kết nối MongoDB (${mongoose.connection.name})`);
    } catch (error) {
        console.error("Kết nối MongoDB thất bại: ", error.message);
        process.exit(1);
    }
}

module.exports = connectDB;
