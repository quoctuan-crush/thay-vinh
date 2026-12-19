[Thư mục cha](../README.MD)

# src/backend/src/modules/session/

Báo trạng thái MongoDB và Deep RL, theo dõi cửa sổ và yêu cầu tắt máy chủ.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`session.controller.ts`](session.controller.ts) | Khởi tạo phiên, nhận nhịp hoạt động, ghi nhận đóng cửa sổ và yêu cầu dừng. |
| [`session.module.ts`](session.module.ts) | Đăng ký controller, service và các phụ thuộc của nhóm session. |
| [`session.service.ts`](session.service.ts) | Trả tên kho, trạng thái MongoDB và RL. Theo dõi heartbeat, đóng cửa sổ và xử lý yêu cầu dừng. |
