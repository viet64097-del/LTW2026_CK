# Sổ Tay Nấu Ăn

Ứng dụng React để khám phá công thức và tìm món theo nguyên liệu, với máy chủ Express và cơ sở dữ liệu MongoDB.

## Chạy trên máy của thành viên hoặc giảng viên

Mỗi người có thể chạy giao diện, backend và MongoDB trên máy của mình. Các bước dưới đây tạo một bản demo độc lập với tài khoản và dữ liệu mẫu. Cần Node.js 20.19 trở lên và dịch vụ MongoDB Community Server đang chạy tại `127.0.0.1:27017`. Compass là tùy chọn để xem dữ liệu. [Cài MongoDB Community Server theo hệ điều hành](https://www.mongodb.com/docs/manual/administration/install-community/)

1. Từ thư mục gốc, cài đặt backend và tạo khóa JWT.

   ```bash
   cd server
   npm ci
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

   Nếu chưa có `server/.env`, chạy `cp .env.example .env` trên macOS/Linux hoặc `Copy-Item .env.example .env` trong PowerShell. Điền khóa vừa tạo vào `JWT_SECRET`. Cấu hình mẫu đã có `MONGO_URI=mongodb://127.0.0.1:27017/Cooker_DB` cho MongoDB cục bộ trên loopback. Nếu MongoDB yêu cầu xác thực hoặc cả nhóm dùng chung dữ liệu, chọn cấu hình tương ứng bên dưới. Giữ `.env` trên máy của bạn.

2. Từ thư mục `server`, nạp dữ liệu demo vào database trống trước lần chạy đầu. Đây là bước tạo tài khoản admin, danh mục và công thức mẫu. Sau đó khởi động backend.

   ```bash
   npm run seed
   npm start
   ```

   Nếu cơ sở dữ liệu đã có dữ liệu, chỉ chạy `npm start` để dùng tiếp hoặc đổi tên database trong URI thành `Cooker_Demo` để tạo một bản demo riêng. Khi terminal báo `Đã kết nối MongoDB` cùng tên database, mở [localhost:5000/api/health](http://localhost:5000/api/health) để kiểm tra API. Nếu cổng `5000` đã được dùng, đặt `PORT=5001` trong `server/.env` và dùng cổng `5001` khi kiểm tra.

3. Mở một terminal khác tại thư mục gốc và khởi động giao diện.

   ```bash
   cd client
   npm ci
   npm start
   ```

   Giao diện chạy mặc định tại [localhost:3000](http://localhost:3000). Khi mở giao diện qua HTTP, ứng dụng gọi API trên cùng tên máy chủ với cổng mặc định `5000`. Nếu đổi `PORT` của backend, đặt `REACT_APP_API_PORT` trong `client/.env.local` bằng cùng số cổng, ví dụ `REACT_APP_API_PORT=5001`, rồi khởi động lại giao diện.

### Mở ứng dụng từ thiết bị khác

1. Chạy backend và giao diện trên máy đang có tài khoản admin trong MongoDB. Cho thiết bị còn lại kết nối cùng mạng Wi-Fi hoặc LAN.
2. Trên thiết bị còn lại, mở địa chỉ **On Your Network** mà `npm start` của giao diện in ra, ví dụ `http://192.168.1.10:3000`.
3. Nếu trang mở được nhưng đăng nhập báo lỗi kết nối, thử mở `http://<IP-máy-chủ>:<PORT>/api/health` trên thiết bị đó. Kiểm tra backend đang chạy và tường lửa cho phép truy cập cổng API từ mạng nội bộ. Nếu từng đặt `REACT_APP_API_URL` thành `localhost` hoặc `127.0.0.1` trong `client/.env.local`, hãy xóa dòng đó và dùng `REACT_APP_API_PORT` như trên.

Nếu mỗi máy tự chạy backend riêng, hãy cấu hình cùng MongoDB để dùng chung tài khoản. Nếu triển khai giao diện qua HTTPS, định tuyến `/api` và `/uploads` tới backend hoặc đặt `REACT_APP_API_URL` thành địa chỉ API HTTPS khi build giao diện.

### MongoDB trên máy cá nhân có xác thực

Nếu MongoDB cục bộ bật xác thực, tạo riêng một tài khoản database có quyền `readWrite` trên `Cooker_DB`. Trong `mongosh`, dùng tài khoản có quyền tạo người dùng để chạy các lệnh sau. [Hướng dẫn tạo tài khoản MongoDB](https://www.mongodb.com/docs/manual/tutorial/create-users/)

```javascript
use Cooker_DB
db.createUser({
  user: "cooker_app",
  pwd: passwordPrompt(),
  roles: [{ role: "readWrite", db: "Cooker_DB" }]
})
```

Bỏ dòng `MONGO_URI` trong `.env` và bỏ dấu `#` trước các biến `MONGODB_HOST`, `MONGODB_PORT`, `MONGODB_DATABASE`, `MONGODB_AUTH_SOURCE`, `MONGODB_USERNAME` và `MONGODB_PASSWORD`. Điền tài khoản vừa tạo và mật khẩu đã chọn. `MONGODB_DATABASE` là cơ sở dữ liệu của ứng dụng. `MONGODB_AUTH_SOURCE` là cơ sở dữ liệu nơi tạo tài khoản.

### MongoDB dùng chung

Để cả nhóm dùng cùng dữ liệu, mỗi thành viên đặt URI của cùng một cụm MongoDB trong `MONGO_URI` và dùng cùng tên database trong URI, ví dụ `Cooker_DB`. Với Atlas, tạo tài khoản database có quyền trên `Cooker_DB`, thêm IP kết nối của từng thành viên vào IP Access List và lấy URI từ **Connect → Drivers**. [Hướng dẫn kết nối Atlas](https://www.mongodb.com/docs/atlas/driver-connection/)

```dotenv
MONGO_URI=mongodb+srv://USERNAME:PASSWORD@CLUSTER/Cooker_DB
```

Thay các giá trị mẫu bằng thông tin kết nối của thành viên. Mã hóa các ký tự đặc biệt trong mật khẩu khi đưa vào URI, ví dụ `@` thành `%40`. Backend dùng `MONGO_URI` trước, sau đó đến `MONGODB_URI`, rồi mới dùng các biến cấu hình riêng lẻ. [Định dạng URI MongoDB](https://www.mongodb.com/docs/manual/reference/connection-string-formats/)

Ảnh tải lên được lưu trên máy chạy backend. Để cả nhóm xem cùng ảnh tải lên, truy cập cùng một backend hoặc dùng URL ảnh mà các máy đều có thể mở.

## Kết nối bằng MongoDB Compass

Nếu dùng URI, dán URI từ `.env` vào **New Connection**. Nếu dùng các biến cấu hình riêng lẻ, mở **Advanced Connection Options**, điền host và cổng ở tab **General**, rồi nhập tài khoản, mật khẩu và **Authentication Database** ở tab **Authentication**. Bấm **Connect** và mở đúng database backend in khi khởi động, mặc định là `Cooker_DB`. Sau khi nạp demo hoặc ghi dữ liệu, làm mới danh sách database và chọn collection cần xem. [Hướng dẫn xác thực trong Compass](https://www.mongodb.com/docs/compass/connect/advanced-connection-options/authentication-connection/)

## Dữ liệu mẫu

Từ thư mục `server`, `npm run seed` tạo tài khoản website, loại món, công thức, đánh giá và thực đơn mẫu trong database demo trống. Giữ `authSource` trong URI hoặc `MONGODB_AUTH_SOURCE` trỏ tới nơi tạo tài khoản database nếu cần.

| Vai trò | Cách truy cập | Mật khẩu demo |
| --- | --- | --- |
| Khách | Mở trang chủ | — |
| Thành viên | `member1@gmail.com` hoặc `member2@gmail.com` | `123456` |
| Admin | `admin@gmail.com` | `123456` |

## Kiểm tra

Chạy từ thư mục `client`.

```bash
npm test -- --watchAll=false --runInBand
npm run build
```

### Kiểm tra dữ liệu đã lưu

1. Đăng ký một tài khoản mới. Tải lại trang hoặc đăng nhập từ một trình duyệt khác, rồi đối chiếu email trong collection `users`.
2. Dùng tài khoản thành viên để đăng công thức. Kiểm tra trạng thái **Chờ duyệt** trong **Sổ Tay Cá Nhân** và collection `recipes`.
3. Dùng tài khoản admin, mở **Quản trị**, duyệt công thức vừa đăng và kiểm tra trang chủ. Có thể tạo danh mục riêng để kiểm tra collection `categories`.
4. Với công thức đã duyệt, lưu yêu thích, gửi một đánh giá và thêm món vào thực đơn. Làm mới trang hoặc khởi động lại backend rồi kiểm tra lại theo tài khoản đã dùng. Các dữ liệu tương ứng nằm trong `users.favorites`, `reviews` và `mealPlans`.

Nếu đã lập thực đơn bằng bản demo cũ dùng dữ liệu trong trình duyệt, hãy chọn lại món từ danh sách công thức trong database mới. Mã công thức của bản demo cũ khác với mã trong MongoDB.
