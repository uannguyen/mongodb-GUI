# MongoDB GUI - Walkthrough

## What Was Built

A full-stack MongoDB GUI web application running on **Next.js** (single process) with **Tailwind CSS** dark theme.

![MongoDB GUI Landing Page](/home/uan-nguyen/.gemini/antigravity/brain/462169e1-1899-4513-9f40-41f6d5d1b164/mongodb_gui_landing_page_1773384871052.png)

## Features

| Feature | Status |
|---------|--------|
| 🌙 Dark theme (Robo3T-style) | ✅ |
| 🔌 **Connection Manager Tab** (Robo3T-style, Luu LS) | ✅ |
| 🗂️ **Multiple Collection Tabs** (Positioned right, like Robo3T) | ✅ |
| 🌳 Database/Collection tree view | ✅ |
| 🔍 Collection search (realtime filter in sidebar) | ✅ |
| ⚡ Add / Edit / Delete documents | ✅ |
| 🎨 JSON syntax highlighting | ✅ |
| 👁️ **3 View Modes (Tree, Table, Text)** | ✅ |
| 🌳 **Robo3T-style Tree Table** (Key, Value, Type columns, collapsed by default) | ✅ |
| 📋 **Smart Filter Bar** (Autocomplete + Inline `.sort().skip().limit()`) | ✅ |
| 📝 **Smart Query Editor** (JS eval: `.find().sort().explain()`) | ✅ |
| 📦 Export (JSON/CSV) with **File System Access API** | ✅ |
| 📥 Import (JSON/CSV) | ✅ |
| ⌨️ **Keyboard Shortcuts** (Ctrl+R, Ctrl+W, Tab override) | ✅ |
| 🖱️ **Tab Context Menu** (Right click to close/duplicate) | ✅ |
| 🔔 Toast notifications | ✅ |

## File Structure

```
mongodb-GUI/
├── app/
│   ├── api/
│   │   ├── connect/route.js           # Connect/disconnect/status
│   │   └── databases/
│   │       ├── route.js               # List databases
│   │       └── [db]/collections/
│   │           ├── route.js           # List collections
│   │           └── [col]/
│   │               ├── documents/
│   │               │   ├── route.js   # GET (query) + POST (insert)
│   │               │   └── [id]/route.js  # PUT (update) + DELETE
│   │               ├── query/route.js # Raw query execution
│   │               ├── export/route.js
│   │               └── import/route.js
│   ├── globals.css                    # Dark theme + animations
│   ├── layout.js
│   └── page.js                        # Main page
├── components/
│   ├── TopBar.jsx        # Connection info + status
│   ├── Sidebar.jsx       # 🔍 Search + database tree
│   ├── ConnectionForm.jsx # URI input + saved connections
│   ├── DocumentList.jsx   # Documents + CRUD + filter + pagination
│   ├── DocumentEditor.jsx # JSON editor modal
│   ├── QueryEditor.jsx    # Raw query panel
│   ├── ExportImport.jsx   # Export/Import modal
│   └── Toast.jsx          # Notifications
├── lib/
│   └── mongodb.js         # MongoDB connection singleton
└── .nvmrc                 # Node v20
```

## How to Run

```bash
# Use Node v20
nvm use 20

# Install dependencies (already done)
npm install

# Start dev server (FE + BE in 1 process)
npm run dev
# → http://localhost:3000
```

## Verification

| Check | Result |
|-------|--------|
| `next build` compiles | ✅ 0 errors |
| All 8 API routes registered | ✅ |
| Dev server starts | ✅ http://localhost:3000 |
| UI renders with dark theme | ✅ Verified in browser |
| Connection form displays | ✅ |

> [!IMPORTANT]
> To fully test CRUD/Search/Export, connect to a running MongoDB instance (e.g., `mongodb://localhost:27017`).
