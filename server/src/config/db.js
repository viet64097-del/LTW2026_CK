const mongoose = require("mongoose");

async function connectDB() {
    const mongoUri = process.env.MONGO_URI?.trim() || process.env.MONGODB_URI?.trim() || "";
    const atlasUrl = URL.canParse(mongoUri) ? new URL(mongoUri) : null;

    if (atlasUrl?.protocol !== "mongodb+srv:" || !atlasUrl.hostname.toLowerCase().endsWith(".mongodb.net")) {
        throw new Error("Điền MONGO_URI trong server/.env bằng URI mongodb+srv:// từ MongoDB Atlas (.mongodb.net).");
    }

    const { pathname, searchParams } = atlasUrl;
    const hasDatabase = pathname.length > 1
        || [...searchParams.keys()].some((key) => key.toLowerCase() === "dbname");
    try {
        await mongoose.connect(mongoUri, hasDatabase ? {} : { dbName: "Cooker_DB" });
    } catch (error) {
        throw new Error(`Kết nối Atlas thất bại (${error.name}). Kiểm tra URI, tài khoản cơ sở dữ liệu và IP Access List.`);
    }

    console.log(`Đã kết nối MongoDB (${mongoose.connection.name})`);
}

module.exports = connectDB;
