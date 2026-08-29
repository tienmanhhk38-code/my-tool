# FC Event Ops

MVP local để theo dõi tiến độ sự kiện FC Online trên nhiều tài khoản và thử cấu hình automation bằng chế độ **dry-run**.

## Ranh giới an toàn

- Không tự vào trận, chơi trận hoặc thao tác gameplay.
- Không vượt CAPTCHA/OTP.
- Bản MVP không gọi trang FC Online và không thực hiện click thật.
- Tài khoản luôn dùng username + password; không yêu cầu người dùng nhập cookie.
- Password và browser session đều được mã hóa AES-256-GCM trước khi lưu.
- Nếu không cấu hình `ENCRYPTION_KEY`, ứng dụng tự tạo khóa local ở `apps/api/data/.encryption-key`.

## Chạy dự án

```bash
npm install
npm run dev
```

- Dashboard: `http://localhost:5173`
- API: `http://localhost:4000/api/health`

Dữ liệu demo được tạo lần đầu ở `apps/api/data/store.json`. Xóa file này để khởi tạo lại dữ liệu mẫu.

Khi thêm tài khoản, hệ thống tự dùng Chrome/Edge đã cài trên máy để đăng nhập Garena bằng username và password. Nếu gặp CAPTCHA/OTP, vào trang **Tài khoản** và chọn **Mở xác minh** để hoàn tất trong cửa sổ trình duyệt; không cần sao chép cookie.

## Kiểm tra

```bash
npm run typecheck
npm test
npm run build
```

## Cấu trúc

- `apps/web`: dashboard React + Vite.
- `apps/api`: Express API, password login worker, mã hóa password/session và DSL dry-run engine.
- `packages/shared`: type, schema Zod và dữ liệu dùng chung.
- `infra/postgres/schema.sql`: schema đích cho giai đoạn dùng PostgreSQL.

## Bước tiếp theo

1. Thay file repository bằng PostgreSQL repository.
2. Chuyển login refresh worker sang Redis/BullMQ để vận hành nhiều instance.
3. Xây adapter API-first cho từng event sau khi xác nhận endpoint hợp lệ.
4. Chỉ sau khi review config mới thêm Playwright executor cho thao tác nhận thưởng ngoài gameplay.
