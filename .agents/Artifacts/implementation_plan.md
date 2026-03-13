# MongoDB GUI Application - Implementation Plan

Xây dựng MongoDB GUI web app kết hợp ưu điểm Robo3T (UI dễ nhìn, CRUD nhanh) và Compass (search, export/import). Dùng **Next.js** → 1 process cho cả FE và BE.

## UI Mockup

![UI Mockup tham khảo](/home/uan-nguyen/.gemini/antigravity/brain/462169e1-1899-4513-9f40-41f6d5d1b164/mongodb_gui_mockup_1773383729976.png)

## Technology Stack

| Layer | Technology | Lý do |
|-------|-----------|-------|
| **Framework** | Next.js (App Router) | FE + BE trong 1 process |
| **Styling** | **Tailwind CSS v4** | Nhanh, consistent, responsive |
| **DB Driver** | MongoDB Node.js Driver | Trực tiếp, linh hoạt |
| **Code Editor** | CodeMirror 6 | Syntax highlighting |
| **Icons** | Lucide React | Modern, lightweight |

## UI Layout (giống Robo3T + Compass)

```
┌─── Top Bar ──────────────────────────────────────────┐
│ 🍃 MongoDB GUI    localhost:27017    🟢 Connected    │
├──────────┬───────────────────────────────────────────┤
│ Sidebar  │  Main Content                             │
│          │  ┌─── Query/Filter Bar ────────────────┐  │
│ 🔍Search │  │ { field: "value" }          [Run]   │  │
│ ─────── │  └─────────────────────────────────────┘  │
│ ▸ mydb   │  ┌─── Toolbar ────────────────────────┐  │
│   ▸users │  │ [Add] [Export] [Import] View: 📋 📊│  │
│   ▸orders│  └─────────────────────────────────────┘  │
│   ▸logs  │  ┌─── Documents ──────────────────────┐  │
│ ▸ admin  │  │ { _id: ..., name: "John", ... }    │  │
│ ▸ test   │  │ { _id: ..., name: "Jane", ... }    │  │
│          │  │ [Edit] [Copy] [Delete]              │  │
│          │  └─────────────────────────────────────┘  │
│          │  ┌─── Pagination ─────────────────────┐  │
│          │  │ ◀ Page 1 of 10 ▶   Total: 245 docs │  │
│          │  └─────────────────────────────────────┘  │
└──────────┴───────────────────────────────────────────┘
```

> [!IMPORTANT]
> **Collection Search**: Ô search ở đầu sidebar filter realtime theo tên collection khi user gõ.

## Proposed Changes

### API Routes (Backend)

| File | Endpoints |
|------|-----------|
| `app/api/connect/route.js` | `POST` connect, `DELETE` disconnect, `GET` status |
| `app/api/databases/route.js` | `GET` list databases |
| `app/api/databases/[db]/collections/route.js` | `GET` list collections |
| `app/api/databases/[db]/collections/[col]/documents/route.js` | `GET` query (pagination, filter), `POST` add |
| `app/api/databases/[db]/collections/[col]/documents/[id]/route.js` | `PUT` update, `DELETE` remove |
| `app/api/databases/[db]/collections/[col]/query/route.js` | `POST` raw query |
| `app/api/databases/[db]/collections/[col]/export/route.js` | `GET` export JSON/CSV |
| `app/api/databases/[db]/collections/[col]/import/route.js` | `POST` import JSON/CSV |

#### [NEW] `lib/mongodb.js`
- Singleton MongoDB connection manager

---

### Enhancements (v1.1)

#### 1. Connection Manager Tab (Robo3T Style)
- Thay đổi `ConnectionForm.jsx` thành `ConnectionManager.jsx`.
- Hiển thị danh sách kết nối dưới dạng table (Name, Address, Actions).
- Các chức năng: Create (thêm mới), Edit (sửa thông tin), Remove (xóa), Clone (tạo bản sao), Connect.
- Lưu trữ trong localStorage với cấu trúc: `{ id, defaultName, uri }`.

#### 2. Multiple Collection Tabs
- Sửa `app/page.js` để quản lý `tabs` state array: `[{ id, type='collection', db, col }]` thay vì một collection duy nhất.
- Thêm `components/TabBar.jsx` ngay dưới thanh TopBar để chuyển đổi nhanh giữa các tabs hoặc đóng tab.
- Giữ trạng thái của từng tab (filter, page, view mode) riêng biệt.

#### 3. Hỗ trợ ObjectId trong Filter
- Ở `DocumentList.jsx`, thay thế `JSON.parse` bằng một safe helper parser có khả năng xử lý các cú pháp MongoDB Shell như `ObjectId("...")` và `ISODate("...")`.
- Ví dụ: dùng `new Function` cục bộ để inject các constructor giả: `const ObjectId = (id) => ({ $oid: id });` rồi return stringified object.

#### 4. Fix tối ưu Filter Lag (Debounce / Uncontrolled Input)
- Tách ô search input trong `DocumentList.jsx` thành uncontrolled components sử dụng `defaultValue` và `useRef` hoặc tách thanh filter thành một component con `FilterBar.jsx` độc lập để không kích hoạt re-render toàn bộ danh sách 20 tài liệu JSON phức tạp khi đang gõ.

#### 5. 3 View Modes (Tree, Table, Text)
- Thêm toggle hiển thị chế độ xem trong thanh công cụ của collection: `[Tree] [Table] [Text]`.
- Mặc định là `Tree` view.
- **Tree Mode**: Các node object/array có thể thu gọn (collapse/expand), render theo cấp bậc.
- **Table Mode**: Flatten cấu trúc object để show dữ liệu cột dạng bảng giống Compass/Robo3T.
- **Text Mode**: Là chế độ hiện tại `JsonView` raw string.

---

### Enhancements (v1.2)

#### 1. Export File Picker
- Sử dụng `window.showSaveFilePicker()` (File System Access API) nếu trình duyệt hỗ trợ để người dùng có thể chọn thư mục lưu file và đặt tên file khi Export. Fallback về cách download truyền thống nếu không hỗ trợ.

#### 2. Advanced Queries & Autocomplete
- Xử lý các query chain như `find({}).sort({}).explain("executionStats")` ở backend (`query/route.js`).
- Helper ở frontend để lấy ds schema fields (`Object.keys()`) từ 1 kết quả document để làm datasource gợi ý autocomplete khi click vào ô input.
- Giải thích cho user hiểu là Mongo Driver trả về dạng `$oid` cho ObjectId (Extended JSON) nên backend trả về như vậy, ta đã format lại hiển thị ở frontend.

#### 3. Tab Positioning
- Đưa `TabBar` component vào bên trong `main` container, ngay phía trên thanh công cụ của Collection, thay vì nằm trải dài bên dưới TopBar, để nó chỉ áp dụng ở vùng làm việc bên phải y hệt Robo3T.

#### 4. Browser Shortcuts Override
- Thêm event listener `keydown` ở mức độ app (`app/page.js`):
  - `F5` hoặc `Ctrl+R`: `e.preventDefault()`, gọi `onRefresh()` của tab đang active.
  - `Ctrl+W`: `e.preventDefault()`, gọi `onCloseTab(activeTabId)`.
  - `Tab`: `e.preventDefault()`, tự switch activeTabId sang tab kế tiếp (chỉ can thiệp khi không focus vào input/textarea nếu cần thiết).

#### 5. Tab Context Menu
- Gắn `onContextMenu` vào các thẻ tab trong `TabBar.jsx`.
- Hiển thị absolute menu gồm các options: "Close Tab", "Duplicate Tab", "Close All Tabs".

---

### Frontend Components

| File | Mô tả |
|------|--------|
| `app/page.jsx` | Layout chính: TopBar + Sidebar + Main |
| `app/globals.css` | Tailwind config + dark theme tokens |
| `components/TopBar.jsx` | Connection info, status indicator |
| `components/Sidebar.jsx` | **🔍 Search box** + Database/Collection tree |
| `components/ConnectionForm.jsx` | Modal kết nối MongoDB |
| `components/DatabaseTree.jsx` | Tree view với expand/collapse |
| `components/DocumentList.jsx` | Documents dạng cards, nút Edit/Delete |
| `components/DocumentEditor.jsx` | Modal edit JSON (CodeMirror) |
| `components/QueryBar.jsx` | Filter/query input + nút Run |
| `components/Toolbar.jsx` | Add, Export, Import, View toggle |
| `components/ExportImport.jsx` | Export/Import dialog |
| `components/Pagination.jsx` | Phân trang documents |

## Key Features

| # | Feature | Mô tả |
|---|---------|--------|
| 1 | 🌙 Dark theme | Tối, dễ nhìn giống Robo3T |
| 2 | 🔍 Collection search | **Ô search đầu sidebar**, filter realtime |
| 3 | ⚡ Quick CRUD | Add/Edit/Delete document trực quan |
| 4 | 📝 Query editor | Viết raw query + syntax highlight |
| 5 | 📦 Export/Import | JSON/CSV support |
| 6 | 🌳 Tree navigation | Databases → Collections expandable |
| 7 | 📄 Pagination | Phân trang documents |

## Verification Plan

1. `npm run dev` → app chạy trên 1 process
2. Kiểm tra UI dark theme, sidebar search hoạt động
3. Test CRUD, search, export/import (cần MongoDB instance)
