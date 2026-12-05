# Sổ Tay Công Thức Nấu Ăn

Đề 3 của bài tập lớn Lập trình Web, dùng React, Express và MongoDB Atlas.

## Kết nối MongoDB Atlas

Cần Node.js 20.19 trở lên và một cụm MongoDB Atlas.

1. Trong Atlas, tạo cụm và tạo **Database User** với quyền `readWrite` trên `Cooker_DB` ở mục **Specific Privileges**. [Quản lý tài khoản cơ sở dữ liệu](https://www.mongodb.com/docs/atlas/security-add-mongodb-users/)
2. Thêm IP công cộng của máy chạy backend vào **IP Access List**. Nếu chạy backend trên máy của bạn, chọn **Add Current IP Address**. [Kết nối ứng dụng với Atlas](https://www.mongodb.com/docs/atlas/driver-connection/)
3. Từ thư mục gốc, cài đặt backend và tạo cấu hình môi trường.

   ```bash
   cd server
   npm ci
   npm run setup
   ```

   `setup` tạo `server/.env` với `MONGO_URI` để trống, một dòng ví dụ URI Atlas và `JWT_SECRET` ngẫu nhiên. Nếu đã có `server/.env`, lệnh sẽ giữ tệp hiện có.

4. Trong Atlas, chọn **Connect → Drivers → Node.js** và sao chép URI `mongodb+srv://` có tên máy chủ kết thúc bằng `.mongodb.net` vào `MONGO_URI` trong `server/.env`. Thay thông tin đăng nhập bằng tài khoản cơ sở dữ liệu vừa tạo. Đặt `/Cooker_DB` sau tên máy chủ và trước dấu `?`, đồng thời giữ các tham số kết nối do Atlas cung cấp. Mã hóa ký tự đặc biệt trong tên người dùng và mật khẩu, ví dụ `@` thành `%40`. Giữ riêng `server/.env` và tránh đưa tệp lên Git. [Cú pháp URI MongoDB](https://www.mongodb.com/docs/manual/reference/connection-string-formats/)

   ```dotenv
   MONGO_URI=mongodb+srv://USERNAME:PASSWORD@CLUSTER_HOST.mongodb.net/Cooker_DB?retryWrites=true&w=majority
   ```

## Chạy ứng dụng

Chạy `npm start` trong thư mục `server`. Nếu cần dữ liệu để trình diễn, chạy `npm run seed` một lần trên database trống trước khi khởi động. Lệnh này tạo tài khoản demo với mật khẩu công khai, chỉ nên dùng trong môi trường trình diễn riêng.

Với database demo đã có dữ liệu, `npm run seed -- --extend` bổ sung món, bước nấu và đánh giá mẫu, đồng thời giữ các thực đơn đã lưu.

Mở terminal khác tại thư mục gốc để chạy **giao diện**.

```bash
cd client
npm ci
npm start
```

Mở [localhost:3000](http://localhost:3000). Nếu cổng `5000` đã được dùng, đặt `PORT=5001` trong `server/.env` và `REACT_APP_API_PORT=5001` trong `client/.env.local`, rồi khởi động lại hai tiến trình.

## Tài khoản demo

| Vai trò | Email | Mật khẩu |
| --- | --- | --- |
| Khách | Mở trang chủ | — |
| Thành viên | `member1@gmail.com` hoặc `member2@gmail.com` | `123456` |
| Thành viên thứ ba | `member3@example.com` | `123456` |
| Admin | `admin@gmail.com` | `123456` |

## Kiểm tra nhanh

- **Khách** xem, lọc và tìm công thức theo tên hoặc nhiều nguyên liệu.
- **Thành viên** gửi công thức để duyệt, đánh giá, lưu yêu thích và lập thực đơn tuần có danh sách đi chợ.
- **Admin** duyệt công thức, ẩn bình luận, quản lý loại món và xem bảng xếp hạng. Sau khi duyệt, tải lại trang chủ để kiểm tra công thức đã hiển thị.

Từ thư mục `client`, có thể chạy `npm test -- --watchAll=false --runInBand` và `npm run build`.
