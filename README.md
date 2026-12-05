# Sổ Tay Công Thức Nấu Ăn

Đề 3 của bài tập lớn Lập trình Web, dùng React, Express và MongoDB.

## Chạy demo

Cần Node.js 20.19 trở lên và MongoDB Community Server đang chạy tại `127.0.0.1:27017`. [Hướng dẫn cài MongoDB](https://www.mongodb.com/docs/manual/administration/install-community/)

Từ thư mục gốc, cài đặt và chạy **backend**.

```bash
cd server
npm ci
npm run setup
npm run seed
npm start
```

`setup` tự tạo `server/.env` với cấu hình MongoDB cục bộ. Chạy `seed` một lần trên cơ sở dữ liệu trống để tạo dữ liệu và tài khoản demo.

Nếu đã có database demo, chạy `npm run seed -- --extend` trong `server` để bổ sung món, bước nấu và đánh giá mẫu mà vẫn giữ các thực đơn đã lưu.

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
