# Frontend — DAU HOTEL

Ứng dụng giao diện khách hàng và trang quản trị, xây dựng bằng Next.js App Router, React và TypeScript. Giao diện trao đổi dữ liệu với backend qua API.

## Yêu cầu

- Node.js `24` trở lên.
- npm tương thích với `package-lock.json`.
- Backend đang chạy và có thể truy cập từ trình duyệt.

## Cài đặt và chạy

Từ thư mục này, cài các gói cần thiết:

```powershell
npm ci
```

Tạo file `booking_Frontend/.env.local` và đặt địa chỉ API backend:

```env
NEXT_PUBLIC_URL_API=http://localhost:5000
```

Khởi động môi trường phát triển:

```powershell
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000). Frontend cần backend chạy riêng ở địa chỉ đã khai báo.

## Cấu hình môi trường

| Biến | Mục đích |
| --- | --- |
| `NEXT_PUBLIC_URL_API` | Địa chỉ gốc của backend; được dùng trong lúc build và chạy giao diện. |
| `NEXT_PUBLIC_PUSHER_KEY` | Khóa công khai để kết nối Pusher từ trình duyệt, nếu bật tính năng realtime. |
| `NEXT_PUBLIC_GGSHEETID` | Mã Google Sheet nếu dùng các màn hình có tích hợp Google Sheets. |
| `NEXT_PUBLIC_API_GGSHEET` | URL API Google Sheets nếu dùng các màn hình có tích hợp Google Sheets. |

Các biến có tiền tố `NEXT_PUBLIC_` có thể được đưa vào mã trình duyệt. Không đặt mật khẩu hoặc khóa bí mật trong các biến này. Không commit `.env.local` hay `.env`.

Khi đổi `NEXT_PUBLIC_URL_API` cho Docker hoặc môi trường production, cần build lại frontend để giá trị mới được nhúng vào ứng dụng.

## Lệnh có sẵn

| Lệnh | Công dụng |
| --- | --- |
| `npm run dev` | Chạy máy chủ phát triển. |
| `npm run build` | Tạo bản build production. |
| `npm run start` | Chạy bản production đã build. |
| `npm run typecheck` | Kiểm tra kiểu TypeScript. |
| `npm run lint` | Kiểm tra quy tắc ESLint. |
| `npm run check` | Chạy kiểm tra kiểu, lint và build. |

## Cấu trúc chính

```text
src/
├── app/(client)/       # Trang và chức năng cho khách hàng
├── app/(dashboard)/    # Trang quản trị
├── components/         # Thành phần giao diện dùng chung
├── hook/               # Hooks và trạng thái giao diện
└── lib/                # Kết nối API và tiện ích
public/                 # Hình ảnh, font và tài nguyên tĩnh
```

## Docker

`Dockerfile` dùng Node.js 24 Alpine và tạo bản build Next.js standalone, ứng dụng lắng nghe cổng `3000`. Docker Compose trong thư mục frontend phù hợp cho cấu hình của frontend; backend, cơ sở dữ liệu và reverse proxy cần được cấu hình riêng theo môi trường triển khai.

```powershell
docker compose up --build
```

## Khắc phục nhanh

- Nếu trang không gọi được API, kiểm tra backend đang chạy và `NEXT_PUBLIC_URL_API` trỏ đúng địa chỉ/cổng.
- Nếu vừa sửa file môi trường khi chạy `npm run dev`, hãy dừng và chạy lại frontend.
- Nếu đổi biến `NEXT_PUBLIC_*` trong Docker, hãy build lại image frontend rồi khởi động lại container.
- Không gửi nội dung file môi trường hoặc khóa dịch vụ lên Git hay trong ảnh chụp màn hình công khai.
