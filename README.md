# WEBSITE ĐẶT PHÒNG KHÁCH SẠN TÍCH HỢP AI HỖ TRỢ CHĂM SÓC KHÁCH HÀNG

Dự án gồm website dành cho khách lưu trú và trang quản trị khách sạn. Khách có thể tìm phòng, đặt phòng và theo dõi giao dịch; nhân viên có thể quản lý phòng, đơn đặt, khách hàng và các hoạt động vận hành.

## Mục lục

- [Tính năng](#tính-năng)
- [Công nghệ và kiến trúc](#công-nghệ-và-kiến-trúc)
- [Cấu trúc dự án](#cấu-trúc-dự-án)
- [Yêu cầu trước khi chạy](#yêu-cầu-trước-khi-chạy)
- [Cài đặt và chạy trên máy](#cài-đặt-và-chạy-trên-máy)
- [Cấu hình môi trường](#cấu-hình-môi-trường)
- [Hướng dẫn sử dụng](#hướng-dẫn-sử-dụng)
- [Kiểm tra mã nguồn](#kiểm-tra-mã-nguồn)
- [Chạy bằng Docker](#chạy-bằng-docker)
- [Xử lý một số lỗi thường gặp](#xử-lý-một-số-lỗi-thường-gặp)
- [Tài liệu chi tiết](#tài-liệu-chi-tiết)

## Tính năng

### Website khách hàng

- Xem thông tin khách sạn, danh sách phòng, loại phòng, hình ảnh và tiện nghi.
- Tìm phòng theo ngày lưu trú và xem thông tin chi tiết.
- Đăng ký, đăng nhập, quản lý hồ sơ và xem lịch sử đặt phòng.
- Tạo đơn đặt phòng, theo dõi trạng thái và thực hiện thanh toán được hệ thống hỗ trợ.
- Xem bài viết, gửi đánh giá sau khi lưu trú và trao đổi với bộ phận hỗ trợ.
- Một số chức năng tích hợp gồm đăng nhập Google, trợ lý AI, bản đồ và thông báo thời gian thực; cần cấu hình dịch vụ tương ứng.

### Trang quản trị

- Theo dõi số liệu tổng quan và hoạt động đặt phòng.
- Quản lý đơn đặt phòng, khách hàng, nhân viên và vai trò/quyền hạn.
- Quản lý phòng, loại phòng, tiện nghi, lịch bảo trì và giá theo mùa.
- Quản lý thanh toán, mã giảm giá, bài viết, đánh giá và nhật ký hoạt động.
- Nhận thông báo theo thời gian thực khi cấu hình Pusher.

Các màn hình quản trị được bảo vệ theo đăng nhập và vai trò. Hệ thống có các vai trò `ADMIN`, `MANAGER`, `FRONT_DESK`, `MAINTENANCE` và `MARKETING`.

## Công nghệ và kiến trúc

| Phần | Công nghệ chính |
| --- | --- |
| Giao diện | Next.js App Router, React, TypeScript, Tailwind CSS |
| Gọi API và trạng thái giao diện | Axios, SWR, Zustand |
| Máy chủ API | Node.js, Express |
| Cơ sở dữ liệu | MySQL, truy cập qua Prisma ORM |
| Đăng nhập và quyền | JWT, Passport Google OAuth, kiểm tra quyền theo vai trò |
| Dịch vụ tích hợp | PayOS, Redis, Pusher, email, UploadThing và dịch vụ AI tùy chức năng |

Luồng dữ liệu chính: trình duyệt gọi API của backend; backend kiểm tra đăng nhập và quyền, xử lý nghiệp vụ, rồi đọc/ghi MySQL qua Prisma. Một số chức năng gọi thêm dịch vụ bên ngoài.

## Cấu trúc dự án

```text
.
├── booking_Frontend/       # Website khách hàng và trang quản trị
│   ├── src/app/(client)/   # Các trang dành cho khách
│   ├── src/app/(dashboard)/# Các trang quản trị
│   ├── src/components/     # Thành phần giao diện dùng chung
│   ├── src/hook/           # Hook và trạng thái giao diện
│   └── src/lib/            # Gọi API, xác thực và tiện ích
├── booking_Backend/        # API và nghiệp vụ máy chủ
│   ├── api/                # Khai báo nhóm đường dẫn API
│   ├── controller/         # Nhận yêu cầu và trả phản hồi
│   ├── services/           # Xử lý nghiệp vụ
│   ├── repositories/       # Truy cập dữ liệu và bộ nhớ đệm
│   ├── middleware/         # Xác thực và kiểm tra quyền
│   └── prisma/schema.prisma # Mô hình cơ sở dữ liệu
└── README.md               # Hướng dẫn tổng quan và chạy dự án
```

## Yêu cầu trước khi chạy

- Node.js phiên bản `24` trở lên và npm phiên bản `11` trở lên.
- MySQL có thể kết nối từ backend.
- Các tài khoản hoặc khóa dịch vụ bên ngoài mà chức năng bạn muốn dùng yêu cầu, ví dụ Google OAuth, PayOS, Pusher, email, AI hoặc UploadThing.
- Backend hiện khởi tạo Redis Cloud khi nạp một số module. Muốn chạy đầy đủ các chức năng phụ thuộc Redis, cần quyền truy cập Redis và cấu hình `PasswordRedis` trong môi trường backend.

Frontend và backend là hai ứng dụng riêng, mỗi ứng dụng có `package.json` và cần chạy ở một cửa sổ terminal riêng.

## Cài đặt và chạy trên máy

### 1. Cấu hình backend

Mở PowerShell tại thư mục dự án và cài các gói:

```powershell
cd booking_Backend
npm ci
```

Tạo file `booking_Backend/.env` theo mục [Cấu hình môi trường](#cấu-hình-môi-trường). Ít nhất cần cấu hình kết nối MySQL trong `DATABASE_URL` và bí mật JWT trong `JWT_SECRET`. Dùng các tài khoản dịch vụ của môi trường phát triển của bạn; không chép khóa bí mật vào README hoặc Git.

Sinh Prisma Client:

```powershell
npm run build
```

Nếu đang dùng **cơ sở dữ liệu phát triển mới, rỗng**, có thể tạo các bảng theo Prisma schema bằng:

```powershell
npx prisma db push
```

Không chạy lệnh này với cơ sở dữ liệu đang có dữ liệu quan trọng nếu chưa kiểm tra thay đổi schema và có bản sao lưu. Trong mã nguồn hiện tại chưa có thư mục migration Prisma; `db push` đồng bộ schema trực tiếp với cơ sở dữ liệu.

Khởi động API ở chế độ phát triển:

```powershell
npm run dev
```

Mặc định backend lắng nghe tại `http://localhost:5000`. Mở địa chỉ này để kiểm tra phản hồi trạng thái của máy chủ.

### 2. Cấu hình frontend

Mở cửa sổ PowerShell thứ hai tại thư mục dự án:

```powershell
cd booking_Frontend
npm ci
```

Tạo file `booking_Frontend/.env.local` và đặt địa chỉ backend:

```env
NEXT_PUBLIC_URL_API=http://localhost:5000
```

Khởi động website:

```powershell
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000) trên trình duyệt. Nếu thay đổi file môi trường khi máy chủ đang chạy, hãy dừng rồi chạy lại `npm run dev`.

## Cấu hình môi trường

Không có file `.env.example` trong dự án. Hãy tự tạo các file môi trường cục bộ theo tên biến cần dùng bên dưới. Không gửi giá trị bí mật lên Git.

### Backend: `booking_Backend/.env`

| Biến | Mục đích |
| --- | --- |
| `PORT` | Cổng API; mặc định `5000` |
| `FRONTEND_URL` | Địa chỉ frontend được phép gọi API và dùng trong một số liên kết |
| `BACKEND_URL` | Địa chỉ backend, dùng trong callback Google OAuth |
| `DATABASE_URL` | Chuỗi kết nối MySQL mà Prisma sử dụng |
| `JWT_SECRET` | Ký access token |
| `REFRESH_TOKEN_SECRET` | Ký refresh token |
| `SESSION_SECRET` | Bảo vệ session Passport |
| `PasswordRedis` | Mật khẩu kết nối Redis Cloud đang được backend cấu hình |
| `EMAIL_USER`, `EMAIL_PASS` | Tài khoản gửi email |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Đăng nhập Google OAuth |
| `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY` | Tích hợp thanh toán PayOS |
| `PUSHER_APP_ID`, `PUSHER_KEY`, `PUSHER_SECRET` | Thông báo thời gian thực từ backend |
| `API_KEY_AI` | Khóa dịch vụ AI được backend sử dụng |
| `OPENAI_API_KEY` | Khóa OpenAI cho các luồng có sử dụng biến này |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Upstash cho chức năng có sử dụng Redis REST |
| `GOOGLEMAP_API_KEY`, `UNSPLASH_ACCESS_KEY` | Tích hợp bản đồ hoặc hình ảnh ở các chức năng liên quan |

### Frontend: `booking_Frontend/.env.local`

| Biến | Mục đích |
| --- | --- |
| `NEXT_PUBLIC_URL_API` | Địa chỉ gốc của backend, ví dụ `http://localhost:5000` |
| `NEXT_PUBLIC_PUSHER_KEY` | Kết nối Pusher từ trình duyệt |
| `UPLOADTHING_TOKEN` | Tải ảnh/tệp lên qua UploadThing |
| `NEXT_PUBLIC_GGSHEETID`, `NEXT_PUBLIC_API_GGSHEET` | Chức năng tích hợp Google Sheets nếu được sử dụng |

Các tính năng tích hợp chỉ hoạt động khi cả cấu hình frontend, backend và tài khoản dịch vụ tương ứng hợp lệ. Không cần cấu hình các dịch vụ không sử dụng.

## Hướng dẫn sử dụng

### Dành cho khách hàng

1. Mở website và tìm loại phòng phù hợp với ngày nhận/trả phòng.
2. Xem chi tiết phòng, giá và tiện nghi.
3. Đăng nhập hoặc đăng ký, sau đó tạo đơn đặt phòng và cung cấp thông tin khách lưu trú.
4. Theo dõi trạng thái đơn và hoàn tất phương thức thanh toán được hiển thị.
5. Sau chuyến đi, xem lịch sử đặt phòng và gửi đánh giá nếu đơn đủ điều kiện.

Tên và trạng thái nút có thể khác tùy trạng thái đơn hoặc cấu hình thanh toán.

### Dành cho nhân viên/quản trị viên

1. Đăng nhập bằng tài khoản nhân viên đã được cấp.
2. Mở khu vực quản trị tại `/admin`.
3. Dùng thanh điều hướng để vào nghiệp vụ được phép: đặt phòng, phòng, khách hàng/nhân viên, vai trò, bảo trì, khuyến mãi, bài viết, đánh giá hoặc thống kê.
4. Nếu không thấy một mục hoặc bị từ chối truy cập, hãy nhờ quản trị viên kiểm tra vai trò và quyền đã gán cho tài khoản.

Tài liệu này không cung cấp tài khoản mẫu; tài khoản cần được tạo hoặc cấp bởi quy trình quản trị của hệ thống.

## Kiểm tra mã nguồn

Các lệnh hiện có:

```powershell
# Trong booking_Frontend
npm run typecheck
npm run lint
npm run build
```

```powershell
# Trong booking_Backend
npm run lint
npm run build
```

Frontend có lệnh gộp `npm run check` để chạy kiểm tra kiểu, lint và build. Backend có `npm run check` để chạy lint và sinh Prisma Client. Một số lệnh cần phụ thuộc đã cài đặt; quá trình build hoặc chạy ứng dụng có thể cần biến môi trường và dịch vụ bên ngoài.

## Chạy bằng Docker

Frontend có `Dockerfile` và `docker-compose.yml`. Compose cần các biến môi trường frontend được khai báo trước. Từ thư mục `booking_Frontend`, tạo file `.env` cho Docker Compose rồi chạy:

```powershell
docker compose up --build
```

Website được mở tại `http://localhost:3000`. Backend có `Dockerfile` riêng nhưng hiện không có Compose chung để tự khởi tạo backend, MySQL và Redis; cần cấu hình các dịch vụ này riêng trước khi chạy backend.

## Nhóm API chính

Backend đăng ký các nhóm đường dẫn sau:

| Đường dẫn gốc | Nghiệp vụ |
| --- | --- |
| `/api/auth` | Đăng nhập, đăng ký và xác thực |
| `/api/room`, `/api/roomtype`, `/api/amenity` | Phòng, loại phòng và tiện nghi |
| `/api/booking`, `/api/payment` | Đặt phòng và thanh toán |
| `/api/employee`, `/api/role` | Nhân viên, vai trò và phân quyền |
| `/api/discount`, `/api/seasonal`, `/api/maintenance` | Giảm giá, giá theo mùa và bảo trì |
| `/api/review`, `/api/blog` | Đánh giá và bài viết |
| `/api/dashboard` | Thống kê quản trị |
| `/api/chatai` | Các chức năng trợ lý AI |

## Xử lý một số lỗi thường gặp

- **Frontend không gọi được API:** kiểm tra backend đang chạy, `NEXT_PUBLIC_URL_API` đúng cổng và `FRONTEND_URL` phù hợp cấu hình CORS; sau khi sửa `.env.local`, khởi động lại frontend.
- **Prisma báo lỗi kết nối:** kiểm tra MySQL có thể truy cập và `DATABASE_URL` có đúng tên cơ sở dữ liệu, tài khoản và mật khẩu.
- **Ứng dụng báo thiếu biến môi trường:** kiểm tra file `.env` đặt đúng thư mục của ứng dụng đang chạy. Không đặt `.env` backend trong thư mục frontend hoặc ngược lại.
- **Không dùng được một dịch vụ tích hợp:** kiểm tra các biến khóa dịch vụ tương ứng và cấu hình callback/URL trên nhà cung cấp dịch vụ.
- **Lỗi Redis khi khởi động backend:** kiểm tra quyền truy cập Redis Cloud và `PasswordRedis`; một số chức năng backend kết nối Redis ngay khi được nạp.

## Tài liệu chi tiết

- [README Frontend](booking_Frontend/README.md)
- [README Backend](booking_Backend/README.md)
- [Tài liệu dự án](docs/TAI_LIEU_DU_AN_BOOKING.md)
- [Prisma schema](booking_Backend/prisma/schema.prisma)
