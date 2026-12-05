const { randomBytes } = require('node:crypto');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const template = readFileSync(join(__dirname, '../.env.example'), 'utf8');
const secret = randomBytes(32).toString('hex');
const config = template.replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${secret}`);

try {
    writeFileSync(join(__dirname, '../.env'), config, { flag: 'wx', mode: 0o600 });
    console.log('Đã tạo server/.env. Điền MONGO_URI bằng chuỗi kết nối MongoDB Atlas.');
} catch (error) {
    if (error.code !== 'EEXIST') throw error;
    console.log('Đang dùng server/.env hiện có.');
}
