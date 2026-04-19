# 開發規範

## 命名規則

### 後端

| 類型 | 規則 | 範例 |
|------|------|------|
| 路由檔案 | camelCase + `Routes.js` | `cartRoutes.js` |
| Middleware | camelCase + `Middleware.js` | `authMiddleware.js` |
| 函式/變數 | camelCase | `getAdminToken`, `recipientName` |
| DB 欄位 | snake_case | `password_hash`, `created_at` |
| UUID 變數 | `id` 結尾 | `userId`, `productId` |
| 環境變數 | UPPER_SNAKE_CASE | `JWT_SECRET`, `ECPAY_MERCHANT_ID` |

### 前端

| 類型 | 規則 | 範例 |
|------|------|------|
| 工具物件 | PascalCase | `Auth`, `Notification` |
| 頁面腳本 | kebab-case | `admin-products.js` |
| localStorage key | `flower_` + snake_case | `flower_token` |
| Vue 變數 | camelCase | `cartItems`, `isLoading` |

## 新增 API 路由步驟

1. 在 `src/routes/` 建立 `<feature>Routes.js`
2. 加 JSDoc `@swagger` 註解（參考現有路由）
3. 在 `app.js` 掛載：`app.use('/api/<feature>', require('./src/routes/<feature>Routes'))`
4. 在 `swagger-config.js` 的 `apis` 陣列添加新路由檔案
5. 執行 `npm run openapi` 更新規格檔
6. 在 `tests/` 建立 `<feature>.test.js` 並加入 `vitest.config.js` 的 `sequence`

## 新增 Middleware 步驟

1. 在 `src/middleware/` 建立 `<name>Middleware.js`
2. 匯出函式：`module.exports = (req, res, next) => { ... }`
3. 在 `app.js` 或路由中 `require` 並使用

## 新增 DB Table 步驟

1. 在 `src/database.js` 的 `initializeDatabase()` 中加 `CREATE TABLE IF NOT EXISTS`
2. 遵循規則：
   - `id` TEXT PRIMARY KEY（UUID v4）
   - 時間欄位 TEXT DEFAULT datetime('now')
   - 加 CHECK constraint（避免無效值）
3. 需種子資料則加 seed 函式

## 環境變數

| 變數 | 必要 | 預設值 | 說明 |
|------|------|--------|------|
| `JWT_SECRET` | ✅ | 無 | JWT 簽名密鑰（缺少時 server 拒絕啟動） |
| `BASE_URL` | | `http://localhost:3001` | 伺服器對外 URL |
| `FRONTEND_URL` | | `http://localhost:5173` | CORS 允許來源 |
| `ADMIN_EMAIL` | | `admin@example.com` | 預設管理員 email |
| `ADMIN_PASSWORD` | | `admin123` | 預設管理員密碼 |
| `PORT` | | `3001` | 監聽 port |
| `NODE_ENV` | | 無 | `test` 時 bcrypt saltRounds=1 |
| `ECPAY_MERCHANT_ID` | | 無 | 綠界商店代號 |
| `ECPAY_HASH_KEY` | | 無 | CheckMacValue 簽名 Key |
| `ECPAY_HASH_IV` | | 無 | CheckMacValue 簽名 IV |
| `ECPAY_ENV` | | `production` | `staging` 或 `production` |

## JSDoc / Swagger 格式

路由檔案中使用 JSDoc `@swagger` 標籤：

```js
/**
 * @swagger
 * /api/products:
 *   get:
 *     summary: 取得商品列表
 *     tags: [Products]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *     responses:
 *       200:
 *         description: 成功
 */
router.get('/', (req, res) => { ... });
```

## 計畫歸檔流程

### 檔案命名

```
docs/plans/YYYY-MM-DD-<feature>.md
```

### 完成後步驟

1. 將計畫檔案移至 `docs/plans/archive/`
2. 更新 `docs/FEATURES.md`（標記功能為完成、補充行為描述）
3. 更新 `docs/CHANGELOG.md`（加入版本記錄）

## 模組系統

本專案使用 **CommonJS**（`require` / `module.exports`），不使用 ESM。
- 後端：所有 `.js` 檔案使用 `require()`
- 前端：全域物件（`Auth`, `apiFetch`, `Notification`）
- `package.json` 未設 `"type": "module"`
