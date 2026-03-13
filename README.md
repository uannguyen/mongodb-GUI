# MongoDB GUI (Next.js)

Một ứng dụng web quản lý database MongoDB nhẹ, nhanh và giả lập lại giao diện trực quan của Robo3T (trước đây là Robomongo) và MongoDB Compass, được xây dựng hoàn toàn bằng **Next.js (App Router)** và **Tailwind CSS**. Ứng dụng tích hợp cả Frontend và Backend trong cùng một mã nguồn để dễ dàng khởi chạy cá nhân.

![App Screenshot](./public/screenshot.png) *(Hình ảnh minh họa UI)*

## 🚀 Tính năng nổi bật

Ứng dụng được thiết kế nhằm mang lại trải nghiệm tương đồng với Robo3T phiên bản Desktop, bao gồm:

- 🌙 **Dark mode UI**: Giao diện tối màu chuyên nghiệp tương tự Robo3T.
- 🔌 **Connection Manager**: Quản lý nhiều kết nối MongoDB (Thêm, Sửa, Nhân bản, Xóa) và lưu trữ cục bộ vào trình duyệt (`localStorage`), không cần gõ lại URI mỗi lần vào.
- 🗂️ **Hệ thống Multi-Tab**: Cho phép mở cùng lúc nhiều Collection trên các Tab riêng biệt để dễ dàng đối chiếu dữ liệu.
- 🌳 **Robo3T-style Tree Table**: Chế độ xem mặc định dạng Tree-Table trực quan có 3 cột (Key, Value, Type). Các Documents chỉ hiện ở Level 0 (giống Robo3T) và có thể bấm bung ra để xem chi tiết bên trong.
- 👁️ **3 Chế độ View**: Hỗ trợ chuyển đổi nhanh giữa Tree View, Table View (Bảng phẳng), và Text View (JSON thô).
- 🔍 **Tìm kiếm Collection**: Thanh Search ở Sidebar giúp lọc nhanh các Collection trong Database.
- 📝 **Smart Query Editor**: Khả năng filter inline và Query Editor nâng cao, hỗ trợ chạy các script MongoDB thực thụ như `db.collection.find({}).sort({_id: -1}).skip(10).limit(50).explain()`.
- 📋 **Field Autocomplete**: Gợi ý tự động tên biến (fields) và giá trị mẫu ngay khi gõ `{` ở ô Filter.
- ⌨️ **Keyboard Shortcuts (Phím tắt)**:
  - `F5` / `Ctrl + R`: Chỉ Refresh dữ liệu trong Collection Tab hiện tại (chặn reload trình duyệt).
  - `Ctrl + W`: Đóng Collection Tab hiện tại.
  - `Tab`: Chuyển đổi qua lại giữa các Tab linh hoạt.
- 🖱️ **Context Menu**: Click chuột phải vào Tab để mở Menu (Tải lại, Nhân bản, Đóng, Đóng tất cả Tab).
- ⚡ **Thao tác Document Nhanh**: Tích hợp các nút Add Document, Edit JSON, Duplicate, và Delete trực tiếp.
- 📦 **Export / Import**: 
  - Tích hợp *File System Access API* cho phép chọn thư mục lưu file trực tiếp trên màn hình máy tính (áp dụng Chrome/Edge). Hỗ trợ định dạng JSON và CSV.

## 🛠️ Yêu cầu môi trường (Prerequisites)

- Node.js (Phiên bản v18 trở lên).
- Cài sẵn npm, yarn hoặc pnpm.

## ⚙️ Cài đặt và Khởi chạy (Getting Started)

1. **Clone mã nguồn (hoặc copy project)** về máy:
   ```bash
   git clone <repo_url>
   cd mongodb-gui
   ```

2. **Cài đặt các thư viện cần thiết**:
   ```bash
   npm install
   ```
   *(Các dependencies chính: `next`, `react`, `mongodb`, `lucide-react`, `tailwindcss/postcss`)*

3. **Chạy ứng dụng ở chế độ Development**:
   ```bash
   npm run dev
   ```

4. **Trải nghiệm**:
   Mở trình duyệt (khuyến nghị Chrome/Edge để tận dụng tối đa API tải file) và truy cập vào:
   [http://localhost:3000](http://localhost:3000)

## 🏗️ Build cho Production

Nếu bạn muốn ứng dụng chạy nhanh nhất có thể hoặc muốn host lên server:

```bash
npm run build
npm run start
```

## 📖 Hướng dẫn sử dụng chi tiết
Xin vui lòng tham khảo file [INSTRUCTIONS.md](./INSTRUCTIONS.md) để biết chi tiết cách dùng các tính năng nâng cao (như Query nâng cao, các phím tắt, v.v).

---
*Built with ❤️ using Next.js & Tailwind CSS.*
