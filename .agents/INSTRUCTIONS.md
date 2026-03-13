# Hướng Dẫn Sử Dụng (Instructions)

Tài liệu này cung cấp overview về các tính năng đã được xây dựng và cách thao tác với MongoDB GUI để bạn có thể mang source code lưới này sang các máy tính khác làm việc mà không bị quên context.

## 1. Màn hình Kết nối (Connection Manager)
- Lần đầu vào App, bạn sẽ ở màn hình Connection.
- Hãy điền **Connection Name** (để dễ nhớ, ví dụ: *Local Ticket DB*) và chuỗi **URI** (ví dụ: `mongodb://localhost:27017`).
- Bấm **Connect**. Các thông tin lưu này được hệ thống cất vào `localStorage` của trình duyệt. Dù bạn tắt máy mở lại, list Database đã lưu vẫn còn đó.
- Bạn có thể thao tác với list này: ấn `Edit` (sửa URI), `Clone` (nhân bản), `Delete` (xóa).

## 2. Quản lý Đa Tab (Collection Tabs)
Sau khi kết nối, góc trái (Sidebar) sẽ hiện danh sách Databases và Collections.
- Bấm vào một Collection bất kỳ để mở nó lên bên phải.
- Mỗi lần bấm vào Collection khác nhau, ứng dụng sẽ mở ra một **Tab mới**. Bạn có thể đối chiếu nhiều Collection cùng lúc.
- **Thao tác Tab (như Robo3T)**:
  - **Chuột trái**: Bấm để chuyển đổi giữa các Tab. Bấm nút `X` để đóng Tab.
  - **Chuột phải (Context Menu)**: Nhấp chuột phải vào Tab sẽ hiện menu:
    - *Refresh Tab*: Tải lại dữ liệu ở frame này.
    - *Duplicate Tab*: Nhân bản Tab đang xem rẽ nhánh ra 1 hướng khác.
    - *Close Tab*: Đóng Tab này.
    - *Close All Tabs*: Đóng toàn bộ.
  - **Phím Tắt (Keyboard Shortcuts)**:
    - `Tab`: Tự động cycle qua lại giữa các tab nếu bạn đang không trỏ chuột (focus) vào ô text nào.
    - `F5` hoặc `Ctrl + R`: Server sẽ chặn hành động reload page của Chrome và tự hiểu là bạn muốn Refresh lại danh sách records của Tab hiện tại.
    - `Ctrl + W`: Server sẽ chặn việc tắt Browser, và chỉ close đi cái Tab bạn đang xem.

## 3. Xem và Thao tác Dữ liệu (View Modes)
Data load lên sẽ mặc định ở dạng **Tree Table View** lấy cảm hứng trực tiếp từ Robo3T.
- **Tree View**: Có 3 cột: Key, Value, và Type. Data mặc định chỉ hiện thị Level 0. Để xả Object/Array ra xem chi tiết, hãy nhấp thẳng chuột vào Key đó.
  - *Tip*: Để sửa/Xóa nhan một dòng, hãy di chuột vào dòng chứa Document Root (dòng có ghi độ dài File hoặc ObjectId), các nút `Edit | Copy | Delete` màu nhỏ ở góc phải cột Type sẽ tự phát sáng.
- **Table View**: Hiển thị dạng bảng (Excel). Dữ liệu dạng Nested Object sẽ tự động được làm phẳng bằng prefix bằng dấu chấm (VD: `businessProfile.taxCode`).
- **Text View**: Hiện mã JSON thuần, dễ dàng copy/paste cả cục.

## 4. Query & Filter Nâng Cao
Có 2 cách để lọc dữ liệu cực mạnh trong app này:

### Cách 1: Smart Filter Bar (Ô tìm kiếm nhỏ)
- Vị trí: Chỗ có hình chiếc phễu bên trên danh sách record.
- **Autocomplete**: Nếu bạn gõ dấu `{`, app sẽ duyệt qua 20 kết quả hiện tại, rút trích các Field có sẵn và thả menu xuống. Ví dụ nó tự gợi ý: `{ "_id": ObjectId("68be...") }`. Chỉ việc dùng phím mũi tên và ấn Enter để chọn.
- **Inline Query**: Bạn không chỉ gõ JSON, bạn có thể gõ cả Script JS vào đây!
  - VD: `db.tickets.find({"status": "ACTIVE"}).sort({"createdAt": -1}).skip(20).limit(10)`
  - Ấn `Enter` hoặc bấm `Find`, App sẽ tự động bóc tách Sort/Skip/Limit này để truy vấn.

### Cách 2: MongoDB Shell (Query Editor mở rộng)
- Vị trí: Ở góc trên cùng bên phải màn hình (Icon con terminal chạy).
- Khi bấm vào nó sẽ xả xuống một ô gõ code JSON rộng hơn, cho phép viết nhiều dòng.
- Đặc biệt hỗ trợ các câu lệnh:
  - `.aggregate([ ... ])`
  - `.count({ ... })`
  - `.distinct("fieldName", { ... })`
  - `.find().explain("executionStats")` (sẽ không trả về data mà trả về bảng thông số Query Planner).
- Phím tắt: Gõ lệnh xong ấn `Ctrl + Enter` để Run Code.

## 5. Export / Import Dữ liệu
- Click đúp vào nút **Export** (hoặc Import) màu xám ở Toolbar tab.
- **Export**: Hỗ trợ xuất JSON/CSV. App dùng tính năng `File System Access API` (nếu xài Chrome/Edge). Khi ấn Export, sẽ có hộp popup Native của máy tính thả xuống (như Save-As ở Word/Excel) để tự chọn đường dẫn Folder và đổi tên tệp lưu.
- **Import**: Cung cấp tệp JSON hoặc CSV vào. Hệ thống sẽ insert tuần tự và show Toast kết quả (thành công/lỗi).
