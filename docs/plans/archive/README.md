# 花卉電商平台

台灣花卉電商教學示範專案，實作完整購物流程：商品瀏覽、購物車（含訪客模式）、訂單建立、模擬金流，以及後台管理界面。

## 技術棧

| 層次 | 技術 |
|------|------|
| 後端框架 | Node.js + Express 4.16 |
| 資料庫 | SQLite (better-sqlite3 12.8，同步 API) |
| 認證 | JWT (jsonwebtoken 9.0，HS256，7 天有效期) |
| 密碼加密 | bcrypt 6.0 (saltRounds=10) |
| 模板引擎 | EJS 5.0 (伺服器端渲染) |
| 前端框架 | Vue 3 (CDN 載入，Composition API) |
| CSS | Tailwind CSS 4 (CLI 編譯) |
| API 文件 | OpenAPI 3.0.3 (swagger-jsdoc) |
| 測試 | Vitest + Supertest |
| ID 生成 | uuid v4 |

## 快速開始

```bash
# 1. 安裝依賴
npm install

# 2. 設定環境變數
cp .env.example .env
# 編輯 .env，至少設定 JWT_SECRET

# 3. 啟動伺服器（自動初始化資料庫與種子資料）
npm start
# 伺服器啟動於 http://localhost:3001
```

伺服器啟動時會自動：
- 建立所有資料表（若不存在）
- 建立預設管理員帳號（email/password 依 .env 設定）
- 若商品表為空，插入 8 筆範例花卉商品

## 環境變數

完整說明請見 [DEVELOPMENT.md](./DEVELOPMENT.md#環境變數)。最低必要設定：

```bash
JWT_SECRET=your-secret-key-here
BASE_URL=http://localhost:3001
FRONTEND_URL=http://localhost:5173
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=admin123
```

## 常用指令

| 指令 | 說明 |
|------|------|
| `npm start` | 編譯 CSS 並啟動伺服器 |
| `npm run dev:server` | 僅啟動後端（不編譯 CSS） |
| `npm run dev:css` | 監視並自動編譯 Tailwind CSS |
| `npm run css:build` | 建置生產用最小化 CSS |
| `npm run openapi` | 產生 `openapi.json` 規格檔 |
| `npm test` | 執行完整測試套件 |

## 預設帳號

| 角色 | Email | 密碼 |
|------|-------|------|
| 管理員 | 依 ADMIN_EMAIL 環境變數 | 依 ADMIN_PASSWORD 環境變數 |

## 文件索引

| 文件 | 說明 |
|------|------|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | 系統架構、目錄結構、API 路由總覽、資料庫 schema |
| [DEVELOPMENT.md](./DEVELOPMENT.md) | 開發規範、命名慣例、新增模組步驟、環境變數表 |
| [FEATURES.md](./FEATURES.md) | 功能清單、行為描述、業務邏輯說明 |
| [TESTING.md](./TESTING.md) | 測試規範、執行順序、輔助函式說明 |
| [CHANGELOG.md](./CHANGELOG.md) | 版本更新記錄 |
| [plans/](./plans/) | 進行中的功能開發計畫 |
| [plans/archive/](./plans/archive/) | 已完成計畫歸檔 |
