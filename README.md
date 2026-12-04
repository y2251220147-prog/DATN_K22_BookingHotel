# DAU HOTEL — Hệ thống đặt phòng khách sạn

Website đặt phòng khách sạn gồm giao diện khách hàng, trang quản trị và API xử lý nghiệp vụ. Khách có thể tìm phòng, đặt phòng, thanh toán và theo dõi đơn; nhân viên quản lý hoạt động khách sạn theo quyền được cấp.

## Thành phần

- [`booking_Frontend`](booking_Frontend/README.md): website Next.js cho khách hàng và trang quản trị.
- [`booking_Backend`](booking_Backend/README.md): API Express, Prisma và các nghiệp vụ phía máy chủ.
- Cơ sở dữ liệu MySQL được mô tả trong `booking_Backend/prisma/schema.prisma`.

Frontend và backend là hai ứng dụng riêng, cần cấu hình và chạy riêng. Backend cần kết nối MySQL; một số tính năng còn cần dịch vụ ngoài như Redis, Google OAuth, PayOS, Pusher, email hoặc AI.

## Công nghệ chính

- Frontend: Next.js 16, React 19, TypeScript, Tailwind CSS.
- Backend: Node.js 24+, Express 5, Prisma 6.
- Dữ liệu: MySQL; Redis dùng cho một số chức năng.
- Tích hợp tùy chọn: Google OAuth, PayOS, Pusher, UploadThing, email và nhà cung cấp AI.

## Yêu cầu

- Node.js `24` trở lên và npm tương thích với `package-lock.json`.
- MySQL đang chạy và thông tin kết nối hợp lệ.
- Docker chỉ cần nếu muốn chạy ứng dụng trong container.
- Tài khoản/khóa của dịch vụ ngoài chỉ cần cho các tính năng tương ứng.

## Chạy trên máy phát triển

### 1. Khởi động backend

Mở cửa sổ terminal thứ nhất tại thư mục dự án:

```powershell
cd booking_Backend
npm ci
```

Tạo `booking_Backend/.env` với cấu hình môi trường của bạn. Tối thiểu backend cần `DATABASE_URL`, `JWT_SECRET`, `SESSION_SECRET` và thông tin Redis mà mã nguồn đang sử dụng. Sau đó chạy:

```powershell
npm run build
npm run dev
```

Mặc định API lắng nghe ở `http://localhost:5000`. Có thể kiểm tra bằng cách mở URL đó; API trả về thông báo máy chủ đang chạy.

### 2. Khởi động frontend

Mở cửa sổ terminal thứ hai tại thư mục dự án:

```powershell
cd booking_Frontend
npm ci
```

Tạo `booking_Frontend/.env.local`, đặt `NEXT_PUBLIC_URL_API` thành địa chỉ backend, ví dụ `http://localhost:5000`. Sau đó chạy:

```powershell
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000).

## Cấu hình và bảo vệ thông tin

- File môi trường của frontend và backend nằm riêng trong từng thư mục ứng dụng.
- Không đưa `.env`, `.env.local`, mật khẩu, khóa API hoặc thông tin cơ sở dữ liệu lên Git.
- Cấu hình phát triển trên máy và cấu hình trên VPS thường khác nhau; hãy giữ chúng riêng.
- Một số biến chỉ cần thiết khi bật tính năng tương ứng. Xem danh sách và mô tả trong README của frontend/backend.

## Kiểm tra mã nguồn

Trong `booking_Frontend`:

```powershell
npm run typecheck
npm run lint
npm run build
```

Trong `booking_Backend`:

```powershell
npm run lint
npm run build
```

## Cấu hình cơ sở dữ liệu

Prisma schema nằm tại `booking_Backend/prisma/schema.prisma`. Lệnh `npm run build` sinh Prisma Client. Với cơ sở dữ liệu phát triển mới và rỗng, có thể dùng `npx prisma db push` để đồng bộ schema. Trước khi chạy với cơ sở dữ liệu có dữ liệu quan trọng, hãy xem xét thay đổi và sao lưu trước.

## Triển khai

Dự án có Dockerfile riêng cho frontend và backend. Cấu hình triển khai VPS hiện cần được đặt phù hợp với hạ tầng thực tế (Compose, reverse proxy, tên miền và biến môi trường). Không đưa khóa bí mật hoặc file `.env` vào kho mã nguồn.

## Tài liệu thành phần

- [README Frontend](booking_Frontend/README.md)
- [README Backend](booking_Backend/README.md)
