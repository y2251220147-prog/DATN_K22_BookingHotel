# Backend — DAU HOTEL

API và xử lý nghiệp vụ phía máy chủ của hệ thống đặt phòng. Ứng dụng dùng Node.js, Express, Prisma và MySQL; một số tính năng kết nối dịch vụ ngoài.

## Yêu cầu

- Node.js `24` trở lên và npm tương thích với `package-lock.json`.
- MySQL có thể truy cập từ backend.
- Redis và khóa dịch vụ tương ứng nếu sử dụng tính năng phụ thuộc.

## Cài đặt và chạy

Từ thư mục `booking_Backend`, chạy:

```powershell
npm ci
```

Tạo `booking_Backend/.env` và cấu hình các biến cần thiết. Tối thiểu cần kết nối cơ sở dữ liệu `DATABASE_URL`, các khóa ký/xác thực và thông tin các tích hợp đang sử dụng. Không đưa file này lên Git.

Sinh Prisma Client:

```powershell
npm run build
```

Chạy máy chủ phát triển:

```powershell
npm run dev
```

Máy chủ mặc định dùng cổng `5000`. Mở `http://localhost:5000` để xem phản hồi kiểm tra trạng thái.

## Cấu hình môi trường

Tạo file `.env` tại thư mục backend. Các tên biến được ứng dụng đọc:

| Biến | Mục đích |
| --- | --- |
| `PORT` | Cổng lắng nghe; mặc định `5000`. |
| `DATABASE_URL` | Chuỗi kết nối MySQL dùng bởi Prisma. |
| `FRONTEND_URL` | Địa chỉ frontend dùng cho CORS và một số liên kết/callback. |
| `BACKEND_URL` | Địa chỉ backend dùng trong cấu hình Google OAuth. |
| `JWT_SECRET`, `REFRESH_TOKEN_SECRET`, `SESSION_SECRET` | Bí mật dùng cho JWT, refresh token và session. |
| `COOKIE_SECURE` | Đặt `true` khi cookie cần cờ Secure qua HTTPS; với HTTP chỉ dùng `false` trong môi trường phù hợp. |
| `EMAIL_USER`, `EMAIL_PASS` | Tài khoản gửi email. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Đăng nhập Google OAuth. |
| `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY` | Thanh toán PayOS. |
| `PUSHER_APP_ID`, `PUSHER_KEY`, `PUSHER_SECRET` | Thông báo thời gian thực từ máy chủ. |
| `API_KEY_AI`, `AI_MODEL`, `AI_BASE_URL` | Bộ chính cho chatbot AI và các chức năng dùng model chung. |
| `AI_FALLBACK_API_KEY`, `AI_FALLBACK_MODEL`, `AI_FALLBACK_BASE_URL` | Bộ dự phòng 1 cho chatbot khách hàng. Điền đủ ba biến để sử dụng. |
| `AI_FALLBACK_2_API_KEY`, `AI_FALLBACK_2_MODEL`, `AI_FALLBACK_2_BASE_URL` | Bộ dự phòng 2 cho chatbot khách hàng, thử sau bộ dự phòng 1. Có thể để trống. |
| `OPENAI_API_KEY` | Khóa OpenAI cho các luồng thử nghiệm/tích hợp đọc biến này. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Địa chỉ HTTPS và token có quyền đọc, ghi của cùng một cơ sở dữ liệu Upstash. Dùng cho lịch sử chatbot và bộ nhớ đệm loại phòng. |
| `GOOGLEMAP_API_KEY`, `UNSPLASH_ACCESS_KEY` | Tích hợp bản đồ và hình ảnh ở các chức năng liên quan. |

Không ghi giá trị bí mật vào README, mã nguồn, ảnh chụp hoặc Git. Chỉ cấu hình khóa của dịch vụ mà bạn thực sự sử dụng. Thay đổi biến môi trường thường yêu cầu khởi động lại backend/container.

Model AI soạn câu trả lời cho khách và dùng dữ liệu phòng, bảng giá, tiện ích hoặc cẩm nang du lịch làm căn cứ tư vấn. Chatbot thử lần lượt bộ chính, dự phòng 1 và dự phòng 2 khi kết nối quá thời gian, câu trả lời bị cắt hoặc nhà cung cấp báo lỗi xác thực, model, hạn mức hay máy chủ. Các lượt gọi model cho một tin nhắn dùng chung giới hạn 48 giây. Khung chat chờ tối đa 55 giây để dành thêm thời gian tra dữ liệu và lưu lịch sử. Bộ vừa gặp lỗi kết nối hoặc cấu hình được bỏ qua tạm thời. Nếu các bộ đều gặp lỗi, chatbot thông báo khách có thể thử lại. Sau khi đổi biến trên VPS, tạo lại container backend để Docker nạp cấu hình mới.

## Lệnh có sẵn

| Lệnh | Công dụng |
| --- | --- |
| `npm start` | Chạy máy chủ. |
| `npm run dev` | Chạy máy chủ phát triển bằng nodemon. |
| `npm run build` | Sinh Prisma Client. |
| `npm run lint` | Kiểm tra ESLint. |
| `npm run check` | Chạy lint và build. |

## Cơ sở dữ liệu

Schema Prisma nằm tại `prisma/schema.prisma`; provider hiện tại là MySQL. Lệnh `npm run build` sinh Prisma Client.

Với cơ sở dữ liệu phát triển mới và rỗng, có thể đồng bộ schema bằng:

```powershell
npx prisma db push
```

Lệnh này thay đổi cấu trúc cơ sở dữ liệu. Trước khi chạy với dữ liệu quan trọng, hãy xem xét schema và sao lưu. Không chạy lệnh này tùy tiện trên cơ sở dữ liệu production.

## Nhóm API

Các nhóm route được đăng ký trong `server.js`:

| Đường dẫn | Chức năng |
| --- | --- |
| `/api/auth` | Đăng nhập, đăng ký và xác thực. |
| `/api/amenity`, `/api/roomtype`, `/api/room` | Tiện nghi và quản lý phòng. |
| `/api/booking`, `/api/payment` | Đặt phòng và thanh toán. |
| `/api/discount`, `/api/seasonal`, `/api/maintenance` | Khuyến mãi, giá theo mùa và bảo trì. |
| `/api/review`, `/api/blog` | Đánh giá và bài viết. |
| `/api/role`, `/api/dashboard` | Phân quyền và thống kê. |
| `/api/chatai` | Trợ lý AI. |

## Docker

`Dockerfile` dùng Node.js 24 trên Debian slim, cài dependencies theo lockfile, sinh Prisma Client và chạy `npm start` ở cổng `5000`. Cần cung cấp biến môi trường cho container và bảo đảm MySQL/Redis có thể truy cập. Cấu hình Compose và reverse proxy phụ thuộc hạ tầng triển khai; không có Compose tổng ở thư mục backend.

## Khắc phục nhanh

- **Không kết nối được MySQL:** kiểm tra `DATABASE_URL`, quyền truy cập máy chủ và tên database.
- **Không kết nối được Redis:** sao chép hai biến từ mục **Connect → REST** của cùng một cơ sở dữ liệu Upstash. Địa chỉ phải bắt đầu bằng `https://`, không có dấu gạch chéo ngược. Dùng token có quyền ghi vì ứng dụng lưu lịch sử chat. Khởi động lại backend sau khi thay đổi. Khi Upstash lỗi, trang phòng đọc từ MySQL và chatbot giữ tối đa 16 tin nhắn trong bộ nhớ của tiến trình trong 10 phút. Lịch sử tạm có thể mất khi khởi động lại backend.
- **Đăng nhập Google không quay về ứng dụng:** kiểm tra `FRONTEND_URL`, `BACKEND_URL` và callback URL trong cấu hình OAuth.
- **Chatbot báo model hoặc key không hợp lệ:** kiểm tra `AI_BASE_URL`, `AI_MODEL` và `API_KEY_AI` theo thông tin nhà cung cấp; khởi động lại backend sau khi đổi.
- **Frontend không gọi được API:** kiểm tra địa chỉ frontend trong `FRONTEND_URL`, cấu hình CORS và cổng backend.
