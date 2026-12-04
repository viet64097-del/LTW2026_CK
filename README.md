# Sổ Tay Nấu Ăn

Ứng dụng React để khám phá công thức và tìm món theo nguyên liệu, với máy chủ Express và cơ sở dữ liệu MongoDB.

## Chạy dự án

Cần Node.js 20.19 trở lên và quyền truy cập một MongoDB đang chạy. Mỗi thành viên tạo `server/.env` trên máy của mình. Tệp này nằm ngoài Git.

1. Từ thư mục gốc, cài đặt và cấu hình máy chủ.

   ```bash
   cd server
   npm install
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

   Nếu chưa có `.env`, sao chép `.env.example` thành `.env` bằng `cp .env.example .env` trên macOS/Linux hoặc `Copy-Item .env.example .env` trong PowerShell. Điền giá trị vừa tạo vào `JWT_SECRET`, rồi chọn cấu hình [MongoDB trên máy cá nhân](#mongodb-trên-máy-cá-nhân) hoặc [MongoDB dùng chung](#mongodb-dùng-chung).

2. Khởi động máy chủ từ thư mục `server`.

   ```bash
   npm start
   ```

   Sau khi terminal báo `Đã kết nối MongoDB`, mở [localhost:5000/api/health](http://localhost:5000/api/health) để kiểm tra API. Nếu đổi `PORT`, dùng cổng tương ứng.

3. Mở một terminal khác tại thư mục gốc và khởi động giao diện.

   ```bash
   cd client
   npm ci
   npm start
   ```

   Giao diện chạy mặc định tại [localhost:3000](http://localhost:3000). Nếu API chạy ở địa chỉ khác, đặt `REACT_APP_API_URL` trong `client/.env.local`, ví dụ `http://localhost:5001/api`, rồi khởi động lại giao diện.

### MongoDB trên máy cá nhân

`127.0.0.1` trỏ tới máy đang chạy backend. Với cấu hình mẫu, mỗi thành viên cần chạy MongoDB trên máy mình và tạo tài khoản có quyền `readWrite` trên `Cooker_DB`. Trong `mongosh`, dùng tài khoản có quyền tạo người dùng để chạy các lệnh sau. [Hướng dẫn tạo tài khoản MongoDB](https://www.mongodb.com/docs/manual/tutorial/create-users/)

```javascript
use Cooker_DB
db.createUser({
  user: "cooker_app",
  pwd: passwordPrompt(),
  roles: [{ role: "readWrite", db: "Cooker_DB" }]
})
```

Điền tài khoản và mật khẩu vào `MONGODB_USERNAME` và `MONGODB_PASSWORD`. `MONGODB_DATABASE` là cơ sở dữ liệu của ứng dụng. `MONGODB_AUTH_SOURCE` là cơ sở dữ liệu nơi tạo tài khoản. Nếu máy cá nhân đã chạy MongoDB ở `127.0.0.1:27017` với xác thực tắt, có thể đặt `MONGO_URI=mongodb://127.0.0.1:27017/Cooker_DB` trong `.env`.

### MongoDB dùng chung

Để cả nhóm dùng cùng dữ liệu, mỗi thành viên đặt URI của cùng một cụm MongoDB trong `MONGO_URI` và dùng cùng tên database trong URI, ví dụ `Cooker_DB`. Với Atlas, tạo tài khoản database có quyền trên `Cooker_DB`, thêm IP kết nối của từng thành viên vào IP Access List và lấy URI từ **Connect → Drivers**. [Hướng dẫn kết nối Atlas](https://www.mongodb.com/docs/atlas/driver-connection/)

```dotenv
MONGO_URI=mongodb+srv://USERNAME:PASSWORD@CLUSTER/Cooker_DB
```

Thay các giá trị mẫu bằng thông tin kết nối của thành viên. Mã hóa các ký tự đặc biệt trong mật khẩu khi đưa vào URI, ví dụ `@` thành `%40`. Backend dùng `MONGO_URI` trước, sau đó đến `MONGODB_URI`, rồi mới dùng các biến cấu hình riêng lẻ. [Định dạng URI MongoDB](https://www.mongodb.com/docs/manual/reference/connection-string-formats/)

## Kết nối bằng MongoDB Compass

Nếu dùng URI, dán URI từ `.env` vào **New Connection**. Nếu dùng các biến cấu hình riêng lẻ, mở **Advanced Connection Options**, điền host và cổng ở tab **General**, rồi nhập tài khoản, mật khẩu và **Authentication Database** ở tab **Authentication**. Bấm **Connect** và mở `Cooker_DB`. [Hướng dẫn xác thực trong Compass](https://www.mongodb.com/docs/compass/connect/advanced-connection-options/authentication-connection/)

## Dữ liệu mẫu

Để tạo dữ liệu mẫu, chọn một cơ sở dữ liệu demo trống và đặt tên database trong URI hoặc `MONGODB_DATABASE`, tùy cấu hình đang dùng. Tài khoản cần quyền `readWrite` trên cơ sở dữ liệu demo. Giữ `authSource` trong URI hoặc `MONGODB_AUTH_SOURCE` trỏ tới nơi tạo tài khoản nếu cần. Từ thư mục `server`, chạy `node seed.js` để tạo tài khoản website, loại món, công thức, đánh giá và thực đơn mẫu.

| Vai trò | Cách truy cập | Mật khẩu demo |
| --- | --- | --- |
| Khách | Mở trang chủ | — |
| Thành viên | `member1@gmail.com` hoặc `member2@gmail.com` | `123456` |
| Admin | `admin@gmail.com` | `123456` |

## Kiểm tra

Chạy từ thư mục `client`.

```bash
npm test -- --watchAll=false --runInBand
CI=true npm run build
```

Đăng nhập, đăng ký và kiểm duyệt bình luận trong tab Admin dùng API thật. Màn hình công thức, yêu thích, đánh giá của thành viên và các tab Admin còn lại dùng dữ liệu mẫu. Thực đơn tuần được lưu trong trình duyệt, hỗ trợ tạo danh sách đi chợ và in hoặc xuất PDF.
