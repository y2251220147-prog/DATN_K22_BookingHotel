# DAU HOTEL — Hệ thống đặt phòng khách sạn

DAU HOTEL là ứng dụng web quản lý hoạt động đặt phòng khách sạn. Hệ thống gồm website dành cho khách hàng, trang quản trị dành cho nhân viên và quản trị viên, cùng API xử lý dữ liệu và nghiệp vụ.

README này giới thiệu toàn bộ dự án, cấu trúc mã nguồn và cách sử dụng. Hướng dẫn cấu hình chi tiết hơn nằm trong [README Frontend](booking_Frontend/README.md) và [README Backend](booking_Backend/README.md).

## Mục lục

- [Tổng quan chức năng](#tổng-quan-chức-năng)
- [Công nghệ và cách các phần kết nối](#công-nghệ-và-cách-các-phần-kết-nối)
- [Cấu trúc dự án](#cấu-trúc-dự-án)
- [Yêu cầu để chạy](#yêu-cầu-để-chạy)
- [Cài đặt và chạy trên máy](#cài-đặt-và-chạy-trên-máy)
- [Hướng dẫn sử dụng website](#hướng-dẫn-sử-dụng-website)
- [Tài khoản và phân quyền](#tài-khoản-và-phân-quyền)
- [Cơ sở dữ liệu](#cơ-sở-dữ-liệu)
- [Kiểm tra dự án](#kiểm-tra-dự-án)
- [Đưa mã nguồn lên Git](#đưa-mã-nguồn-lên-git)
- [Triển khai trên máy chủ](#triển-khai-trên-máy-chủ)
- [Xử lý lỗi thường gặp](#xử-lý-lỗi-thường-gặp)
- [Tài liệu liên quan](#tài-liệu-liên-quan)

## Tổng quan chức năng

### Khách hàng

- Xem trang chủ, thông tin khách sạn, bài viết và thư viện ảnh.
- Tìm hiểu loại phòng, tiện nghi, hình ảnh, giá và tình trạng phòng.
- Đăng ký, đăng nhập, cập nhật hồ sơ và đổi mật khẩu.
- Tạo đặt phòng, theo dõi lịch sử và trạng thái đặt phòng.
- Thanh toán theo phương thức được hệ thống cung cấp.
- Gửi đánh giá sau khi lưu trú nếu đơn đặt phòng đáp ứng điều kiện.
- Sử dụng một số tích hợp tùy cấu hình như đăng nhập Google, trợ lý AI và hỗ trợ trực tuyến.

### Nhân viên và quản trị viên

- Xem bảng điều khiển và số liệu hoạt động.
- Quản lý đặt phòng, phòng, loại phòng, tiện nghi và lịch bảo trì.
- Quản lý khách hàng, nhân viên, vai trò và quyền truy cập.
- Quản lý thanh toán, mã giảm giá, giá theo mùa, bài viết và đánh giá.
- Xem nhật ký hoạt động và thông báo nếu các tích hợp tương ứng được cấu hình.

## Công nghệ và cách các phần kết nối

| Phần | Công nghệ | Nhiệm vụ |
| --- | --- | --- |
| Giao diện | Next.js 16, React 19, TypeScript, Tailwind CSS | Hiển thị website khách hàng và khu vực quản trị. |
| API | Node.js 24+, Express 5 | Nhận yêu cầu từ trình duyệt, xác thực và xử lý nghiệp vụ. |
| Truy cập dữ liệu | Prisma 6 | Chuyển các thao tác backend thành truy vấn cơ sở dữ liệu. |
| Cơ sở dữ liệu | MySQL | Lưu tài khoản, phòng, đơn đặt, thanh toán và dữ liệu nghiệp vụ. |
| Dịch vụ phụ trợ | Redis và các tích hợp ngoài | Hỗ trợ bộ nhớ đệm, xác thực ngoài, thanh toán, email, realtime và AI. |

Luồng xử lý tổng quát:

1. Người dùng thao tác trên website frontend.
2. Frontend gọi endpoint trong backend thông qua `NEXT_PUBLIC_URL_API`.
3. Backend kiểm tra dữ liệu, đăng nhập và quyền truy cập.
4. Backend đọc hoặc cập nhật MySQL qua Prisma rồi trả kết quả cho frontend.
5. Một số chức năng gọi thêm dịch vụ ngoài như Google OAuth, PayOS, Pusher, Redis, email hoặc nhà cung cấp AI.

Frontend và backend chạy như hai ứng dụng độc lập, do đó cần mở hai cửa sổ terminal khi chạy trên máy phát triển.

## Cấu trúc dự án

```text
DATN_K22_BookingHotel/
├── booking_Frontend/                 # Website khách hàng và giao diện quản trị
│   ├── public/                       # Hình ảnh, biểu tượng và tài nguyên tĩnh
│   ├── src/
│   │   ├── app/
│   │   │   ├── (client)/             # Các trang khách hàng
│   │   │   └── (dashboard)/          # Khu vực quản trị
│   │   ├── components/               # Thành phần giao diện dùng chung
│   │   ├── hook/                     # Hooks và trạng thái giao diện
│   │   └── lib/                      # Gọi API, xác thực và tiện ích
│   ├── Dockerfile                    # Đóng gói frontend thành Docker image
│   ├── docker-compose.yml            # Compose riêng của frontend
│   ├── next.config.ts                # Cấu hình Next.js
│   ├── package.json                  # Lệnh và thư viện frontend
│   └── README.md                     # Hướng dẫn riêng frontend
├── booking_Backend/                  # API và nghiệp vụ máy chủ
│   ├── api/                          # Khai báo và ghép các nhóm Express route
│   ├── controller/                   # Nhận yêu cầu và tạo phản hồi HTTP
│   ├── services/                     # Quy tắc nghiệp vụ và tích hợp dịch vụ
│   ├── repositories/                 # Truy cập dữ liệu và một số kho dịch vụ
│   ├── middleware/                   # Xác thực, phân quyền và xử lý request
│   ├── schemas/                      # Kiểm tra dữ liệu đầu vào
│   ├── lib/                          # Prisma, AI, xác thực và tiện ích dùng chung
│   ├── helper/                       # Hàm hỗ trợ nghiệp vụ
│   ├── errors/                       # Các loại lỗi của ứng dụng
│   ├── enum/                         # Các giá trị trạng thái dùng chung
│   ├── prisma/
│   │   └── schema.prisma              # Mô hình và cấu hình MySQL của Prisma
│   ├── server.js                     # Điểm khởi động Express và nơi đăng ký API
│   ├── Dockerfile                    # Đóng gói backend thành Docker image
│   ├── package.json                  # Lệnh và thư viện backend
│   └── README.md                     # Hướng dẫn riêng backend
├── docs/                             # Tài liệu và báo cáo dự án
└── README.md                         # Hướng dẫn tổng quan này
```

### Các trang frontend chính

Thư mục `booking_Frontend/src/app/(client)` chứa các trang và tính năng cho khách:

| Thư mục | Nội dung |
| --- | --- |
| `about` | Thông tin giới thiệu khách sạn. |
| `auth` | Các trang/luồng xác thực và callback. |
| `blog` | Danh sách và nội dung bài viết. |
| `forgot-password` | Yêu cầu đặt lại và đặt lại mật khẩu. |
| `gallery` | Thư viện ảnh. |
| `payment` | Kết quả và trạng thái thanh toán. |
| `profile` | Hồ sơ, đặt phòng và thông tin tài khoản. |
| `rooms` | Danh sách và chi tiết phòng. |
| `signIn`, `signUp` | Đăng nhập và đăng ký. |

Thư mục `booking_Frontend/src/app/(dashboard)/admin` là các màn hình quản trị. Các phần dùng chung của dashboard và trạng thái quản trị nằm trong `components` và `context` cùng cấp của nhóm dashboard.

### Các nhóm API backend

Các endpoint được đăng ký từ `booking_Backend/server.js`. Những nhóm chính gồm:

| Đường dẫn gốc | Chức năng |
| --- | --- |
| `/api/auth` | Đăng nhập, đăng ký và các luồng OAuth. |
| `/api/room`, `/api/roomtype`, `/api/amenity` | Phòng, loại phòng và tiện nghi. |
| `/api/booking`, `/api/payment` | Đặt phòng và thanh toán. |
| `/api/discount`, `/api/seasonal`, `/api/maintenance` | Khuyến mãi, giá theo mùa và bảo trì. |
| `/api/review`, `/api/blog` | Đánh giá và bài viết. |
| `/api/role`, `/api/dashboard` | Phân quyền và dữ liệu thống kê. |
| `/api/chatai` | Chatbot và một số chức năng AI. |

Các route chi tiết có thể xem trong thư mục `booking_Backend/api`; logic xử lý nằm chủ yếu trong `controller` và `services`.

## Yêu cầu để chạy

- Node.js phiên bản `24` trở lên và npm phù hợp với lockfile của từng ứng dụng.
- MySQL đang chạy, có database và tài khoản mà backend được phép sử dụng.
- Thông tin cấu hình riêng của backend và frontend.
- Redis hoặc thông tin dịch vụ bên ngoài nếu dùng chức năng phụ thuộc.

Các tích hợp Google OAuth, PayOS, Pusher, email, UploadThing, bản đồ, Google Sheets và AI chỉ hoạt động khi đã có thông tin hợp lệ của dịch vụ đó. Có thể bỏ qua các tích hợp không dùng.

## Cài đặt và chạy trên máy

> Các lệnh dưới đây được chạy trong PowerShell từ thư mục gốc của dự án. Hãy giữ terminal backend mở, sau đó mở terminal thứ hai cho frontend.

### Bước 1: cài và cấu hình backend

```powershell
cd booking_Backend
npm ci
```

Tạo file `booking_Backend/.env` trên máy của bạn. Cấu hình kết nối MySQL trong `DATABASE_URL` và các biến xác thực/dịch vụ cần thiết. Danh sách tên biến nằm trong [README Backend](booking_Backend/README.md). Không sao chép file `.env` lên Git.

Sinh Prisma Client:

```powershell
npm run build
```

Chạy backend ở chế độ phát triển:

```powershell
npm run dev
```

Mặc định backend lắng nghe ở `http://localhost:5000`. Để dừng máy chủ, nhấn `Ctrl+C` trong terminal đó.

### Bước 2: cài và cấu hình frontend

Mở terminal PowerShell thứ hai, trở về thư mục gốc nếu cần rồi chạy:

```powershell
cd booking_Frontend
npm ci
```

Tạo file `booking_Frontend/.env.local` và đặt địa chỉ backend đang chạy:

```env
NEXT_PUBLIC_URL_API=http://localhost:5000
```

Khởi động frontend:

```powershell
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000). Để dừng frontend, nhấn `Ctrl+C` trong terminal frontend.

### Bước 3: xác nhận hai phần đã kết nối

- Mở `http://localhost:5000`; backend cần trả phản hồi máy chủ đang chạy.
- Mở `http://localhost:3000`; trang DAU HOTEL cần hiển thị.
- Nếu giao diện tải được nhưng dữ liệu/API lỗi, kiểm tra `NEXT_PUBLIC_URL_API`, sau đó kiểm tra backend và kết nối MySQL.
- Sau khi thay đổi file môi trường, khởi động lại ứng dụng tương ứng. Với biến `NEXT_PUBLIC_*`, cần build lại frontend trong môi trường production/Docker.

## Hướng dẫn sử dụng website

### Luồng khách hàng

1. Mở website và xem trang chủ, thông tin khách sạn hoặc thư viện ảnh.
2. Vào mục phòng để xem phòng, chi tiết, giá và tiện nghi.
3. Chọn ngày nhận phòng/trả phòng và cung cấp thông tin theo biểu mẫu đặt phòng.
4. Đăng nhập hoặc đăng ký khi hệ thống yêu cầu, rồi gửi yêu cầu đặt phòng.
5. Theo dõi kết quả và trạng thái trong hồ sơ/lịch sử đặt phòng.
6. Nếu đơn yêu cầu thanh toán, làm theo phương thức được hiển thị; không tải lại hoặc gửi lặp thanh toán khi chưa kiểm tra trạng thái.
7. Sau khi lưu trú, có thể gửi đánh giá nếu chức năng cho phép.

Tên menu hoặc đường dẫn có thể thay đổi theo giao diện đang triển khai. Các tính năng thanh toán, đăng nhập Google và AI phụ thuộc cấu hình dịch vụ tương ứng.

### Luồng nhân viên/quản trị viên

1. Đăng nhập bằng tài khoản nhân viên/quản trị đã được cấp.
2. Mở khu vực quản trị từ menu tài khoản hoặc đường dẫn quản trị mà ứng dụng cung cấp.
3. Chọn nghiệp vụ cần làm: đặt phòng, phòng, loại phòng, tiện nghi, khách hàng/nhân viên, vai trò, bảo trì, khuyến mãi, bài viết, đánh giá hoặc thống kê.
4. Tạo hoặc sửa dữ liệu bằng biểu mẫu trong màn hình tương ứng; đọc lại thông tin trước khi lưu.
5. Nếu không thấy chức năng hoặc bị từ chối, nhờ người có quyền quản trị kiểm tra loại tài khoản, vai trò và quyền đã gán.

Tài khoản nhân viên không tự có quyền quản trị chỉ vì đăng nhập thành công. Quyền truy cập được backend kiểm tra; không dùng tài khoản khách để truy cập màn hình quản trị.

### Chatbot và tính năng tích hợp

- Chatbot cần API key, model và địa chỉ API phù hợp với nhà cung cấp trong cấu hình backend (`API_KEY_AI`, `AI_MODEL`, `AI_BASE_URL`).
- Thông báo realtime cần Pusher được cấu hình ở phía frontend/backend.
- Đăng nhập Google cần OAuth client và callback URL được cấu hình đồng bộ.
- PayOS cần cấu hình thông tin thanh toán và URL callback/webhook theo môi trường.
- Nếu dịch vụ ngoài không sẵn sàng, các phần còn lại của website có thể vẫn hoạt động, nhưng tính năng phụ thuộc dịch vụ đó sẽ báo lỗi hoặc không trả kết quả.

## Tài khoản và phân quyền

Không có tài khoản/mật khẩu mặc định được công bố trong README. Tài khoản phải được tạo theo luồng đăng ký hoặc cấp bởi người quản trị. Không chia sẻ mật khẩu, cookie đăng nhập hay token.

Hệ thống có phân biệt khách hàng, nhân viên và quản trị viên; middleware backend giới hạn quyền theo loại tài khoản/vai trò. Khi tài khoản đăng nhập được nhưng không vào được dashboard, hãy xác nhận tài khoản đúng loại và đã được gán vai trò/quyền cần thiết.

## Cơ sở dữ liệu

Schema MySQL được khai báo tại `booking_Backend/prisma/schema.prisma`. Prisma Client được sinh bằng:

```powershell
cd booking_Backend
npm run build
```

Nếu cần tạo cấu trúc cho **database phát triển mới, rỗng**, có thể đồng bộ schema bằng:

```powershell
npx prisma db push
```

Lệnh trên thay đổi cấu trúc database. Không chạy trên database có dữ liệu quan trọng trước khi kiểm tra thay đổi và sao lưu. Không xóa/reset database production để khắc phục lỗi đăng nhập hoặc chạy ứng dụng.

## Kiểm tra dự án

Trong terminal, vào thư mục ứng dụng cần kiểm tra.

Frontend:

```powershell
cd booking_Frontend
npm run typecheck
npm run lint
npm run build
```

Backend:

```powershell
cd booking_Backend
npm run lint
npm run build
```

`npm run build` ở backend sinh Prisma Client; đây không phải bước kiểm tra toàn bộ API với database production.

## Đưa mã nguồn lên Git

Trước khi commit, xem những file nào thay đổi:

```powershell
git status
```

Chỉ thêm file mã nguồn/tài liệu cần cập nhật. Không thêm `.env`, `.env.local`, mật khẩu, khóa API, log, bản build hoặc ZIP ngoài ý muốn. Sau khi commit, đẩy nhánh đang làm lên remote theo quy trình Git của dự án.

## Triển khai trên máy chủ

Dự án có Dockerfile riêng cho frontend và backend. Môi trường VPS cần cấu hình riêng các biến production, database, mạng container, reverse proxy, tên miền và HTTPS. Các cấu hình triển khai có thể khác cấu hình máy tính cá nhân; không chép `.env` local lên VPS hoặc Git một cách máy móc.

Với cài đặt đang chạy tại `dauhotel.ap.vn`, hãy kiểm tra cấu hình hiện tại của VPS trước khi thay đổi Compose, Nginx hoặc chứng chỉ. README này không chứa thông tin xác thực và không thay thế bản sao lưu/cấu hình thực tế trên máy chủ.

## Xử lý lỗi thường gặp

| Hiện tượng | Cần kiểm tra |
| --- | --- |
| Trang không mở ở `localhost:3000` | Frontend đã chạy chưa, terminal có lỗi build không, cổng có bị ứng dụng khác sử dụng không. |
| Backend không phản hồi ở `localhost:5000` | Backend có chạy không; kiểm tra log terminal và biến `PORT`. |
| Website mở nhưng không tải dữ liệu | `NEXT_PUBLIC_URL_API` có đúng địa chỉ backend không; backend có kết nối được MySQL không. |
| Không đăng nhập được | Kiểm tra email/mật khẩu với đúng database môi trường; local và VPS có thể chứa dữ liệu/tài khoản khác nhau. Xem log backend để phân biệt lỗi xác thực và lỗi kết nối. |
| Khách đăng nhập được nhưng admin không vào được | Kiểm tra `userType`, hồ sơ nhân viên, vai trò và quyền; không tự sửa role trực tiếp nếu chưa xác định đúng tài khoản. |
| Chatbot không trả lời | Kiểm tra log backend và `API_KEY_AI`, `AI_MODEL`, `AI_BASE_URL`; model phải được nhà cung cấp/key hiện tại hỗ trợ. |
| Google OAuth quay về lỗi | Kiểm tra `FRONTEND_URL`, `BACKEND_URL` và callback URL đã đăng ký với Google. |
| Thay đổi `.env` nhưng ứng dụng chưa nhận | Khởi động lại tiến trình/container; với biến frontend `NEXT_PUBLIC_*` trong production cần build lại frontend. |

Khi cần nhờ hỗ trợ, gửi thông báo lỗi và phần log liên quan đã che email cá nhân, mật khẩu, token, URL có thông tin xác thực và khóa API.

## Tài liệu liên quan

- [README Frontend](booking_Frontend/README.md)
- [README Backend](booking_Backend/README.md)
- [Prisma schema](booking_Backend/prisma/schema.prisma)
- [Tài liệu dự án](docs/TAI_LIEU_DU_AN_BOOKING.md)
