# MongoDB GUI Application

## Tasks
- [x] Lên kế hoạch và thiết kế kiến trúc ứng dụng
- [x] Khởi tạo project với Next.js + Tailwind CSS
- [x] Xây dựng backend API Routes + MongoDB driver
- [x] Xây dựng giao diện chính (Connection Manager, Database Explorer)
- [x] Tính năng CRUD documents (Add/Edit/Delete) - ưu điểm Robo3T
- [x] Tính năng Search/Filter collections - ưu điểm Compass
- [x] Tính năng Export/Import data - ưu điểm Compass
- [x] Query editor với syntax highlighting
- [x] Build + dev server verified successfully

## Enhancements (v1.1)
- [x] Xây dựng Connection Manager tab giống Robo3T (thêm/sửa/xóa/clone/connect)
- [x] Hỗ trợ mở nhiều collection trên nhiều tabs riêng biệt
- [x] Fix lỗi parse filter cho cú pháp `ObjectId(...)` và MongoDB shell queries
- [x] Fix lag khi gõ filter (tối ưu render / uncontrolled input)
- [x] Thêm 3 chế độ xem documents: Tree, Table, và Text

## Enhancements (v1.2)
- [x] Tính năng Export lưu file dùng `File System Access API` (nếu có thể)
- [x] Nâng cấp Query Editor (hỗ trợ .sort(), .explain() và gợi ý autocomplete fields)
- [x] Chuyển TabBar vào bên trong khu vực nội dung chính (mặc định bên phải, giống Robo3T)
- [x] Override các phím tắt trình duyệt (F5, Ctrl+R, Ctrl+W, Tab) để thao tác trên Collection Tabs
- [x] Thêm Context Menu (Click chuột phải) cho các Tabs (Close, Duplicate, Close All)

## Enhancements (v1.3)
- [x] Nâng cấp giao diện Tree View chuẩn Robo3T (Gồm 3 cột Key, Value, Type)
- [x] Tree View mặc định gập lại (không expand), chỉ show list các document root để dễ nhìn
