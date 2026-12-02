# Sổ Tay Nấu Ăn

Ứng dụng React để khám phá công thức và tìm món theo nguyên liệu, với máy chủ Express và cơ sở dữ liệu MongoDB.

## Chạy dự án

Cần Node.js 20.19 trở lên và một MongoDB đang chạy. Tạo một tài khoản MongoDB có quyền `readWrite` trên `Cooker_DB`. Tài khoản này dùng cho kết nối cơ sở dữ liệu của backend. [Hướng dẫn tạo tài khoản MongoDB](https://www.mongodb.com/docs/manual/tutorial/create-users/)

Trong `mongosh`, chạy các lệnh sau bằng tài khoản có quyền tạo người dùng. `passwordPrompt()` yêu cầu bạn nhập mật khẩu tại chỗ.

```javascript
use Cooker_DB
db.createUser({
  user: "cooker_app",
  pwd: passwordPrompt(),
  roles: [{ role: "readWrite", db: "Cooker_DB" }]
})
```

1. Từ thư mục gốc, cài đặt và cấu hình máy chủ.

   ```bash
   cd server
   npm install
   cp -n .env.example .env
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

   Điền giá trị vừa tạo vào `JWT_SECRET` trong `server/.env`. Điền tên tài khoản vào `MONGODB_USERNAME` và mật khẩu vào `MONGODB_PASSWORD`. `MONGODB_DATABASE` là cơ sở dữ liệu của ứng dụng, còn `MONGODB_AUTH_SOURCE` là cơ sở dữ liệu nơi tạo tài khoản. Tệp mẫu dùng `Cooker_DB` cho cả hai. Git bỏ qua `server/.env`.

2. Khởi động máy chủ từ thư mục `server`.

   ```bash
   npm start
   ```

3. Mở một terminal khác tại thư mục gốc và khởi động giao diện.

   ```bash
   cd client
   npm ci
   npm start
   ```

   Giao diện chạy mặc định tại [localhost:3000](http://localhost:3000). Nếu API chạy ở địa chỉ khác, đặt `REACT_APP_API_URL` trong `client/.env.local`, ví dụ `http://localhost:5001/api`, rồi khởi động lại giao diện.

## Kết nối bằng MongoDB Compass

Trong **New Connection → Advanced Connection Options**, điền host và cổng ở tab **General**. Ở tab **Authentication**, chọn **Username / Password**, rồi nhập tài khoản, mật khẩu và **Authentication Database** theo `server/.env`. Bấm **Connect** và mở `Cooker_DB`. Với MongoDB chạy trên máy cá nhân, mỗi thành viên sử dụng tài khoản trên máy của mình. [Hướng dẫn xác thực trong Compass](https://www.mongodb.com/docs/compass/connect/advanced-connection-options/authentication-connection/)

## Dữ liệu mẫu

Để tạo dữ liệu mẫu, dùng một cơ sở dữ liệu demo trống và điền tên vào `MONGODB_DATABASE`. Tài khoản cần quyền `readWrite` trên cơ sở dữ liệu demo. `MONGODB_AUTH_SOURCE` vẫn trỏ tới nơi tạo tài khoản. Từ thư mục `server`, chạy `node seed.js` để tạo tài khoản website, loại món, công thức, đánh giá và thực đơn mẫu.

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
