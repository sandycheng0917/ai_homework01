# 系統架構

## 概觀

Express + SQLite (better-sqlite3) 後端，EJS + Vue 3 前端的傳統 MVC 架構。

```
Browser
  ├── Page request (GET /)         → Express → EJS render
  └── API request (fetch /api/...) → Express → Route handler → JSON
```

## 目錄結構

```
src/
├── database.js         # DB 初始化、schema、種子資料
├── middleware/
│   ├── authMiddleware.js      # JWT 驗證
│   ├── adminMiddleware.js     # role='admin' 檢查
│   ├── sessionMiddleware.js   # X-Session-Id 處理
│   └── errorHandler.js        # 全域錯誤捕獲
└── routes/
    ├── authRoutes.js
    ├── productRoutes.js
    ├── cartRoutes.js
    ├── orderRoutes.js
    ├── ecpayRoutes.js
    ├── adminProductRoutes.js
    ├── adminOrderRoutes.js
    └── pageRoutes.js          # EJS 頁面渲染

views/
├── layouts/
│   ├── front.ejs       # 客戶端主版型
│   └── admin.ejs       # 後台版型
└── pages/              # 頁面模板（與前端 JS 一對一）

public/
├── js/
│   ├── auth.js         # localStorage 認證狀態
│   ├── api.js          # fetch 包裝器
│   ├── notification.js # Toast 通知
│   └── pages/          # Vue 3 應用程式

tests/
├── setup.js
├── auth.test.js
├── products.test.js
├── cart.test.js
├── orders.test.js
├── ecpay.test.js
├── adminProducts.test.js
└── adminOrders.test.js
```

## 啟動流程

```
npm start
  ↓
CSS 編譯 + node server.js
  ↓
驗證 JWT_SECRET 存在
  ↓
require('./app.js')
  ├── 掛載 middleware（session、JSON、CORS、auth）
  └── 掛載路由
  ↓
initializeDatabase()
  ├── CREATE TABLE × 5
  ├── seedAdminUser()
  └── seedProducts()
  ↓
app.listen(3001)
```

## API 路由總覽

### 公開路由

| 方法 | 路徑 | 說明 |
|------|------|------|
| POST | `/api/auth/register` | 註冊新帳號 |
| POST | `/api/auth/login` | 登入取得 JWT |
| GET | `/api/products` | 商品列表（分頁） |
| GET | `/api/products/:id` | 商品詳情 |
| POST | `/api/ecpay/return` | ECPay 瀏覽器回導 |
| POST | `/api/ecpay/notify` | ECPay 伺服器回調 |

### 需要 JWT 認證

| 方法 | 路徑 | 說明 |
|------|------|------|
| GET | `/api/auth/profile` | 登入用戶資料 |
| GET\|POST | `/api/cart` | 購物車（JWT 或 Session） |
| PATCH\|DELETE | `/api/cart/:itemId` | 修改/刪除項目 |
| GET\|POST | `/api/orders` | 訂單 CRUD |
| GET | `/api/orders/:id` | 訂單詳情 |
| PATCH | `/api/orders/:id/pay` | 模擬付款 |
| POST | `/api/ecpay/checkout/:orderId` | 產生 ECPay 參數 |
| POST | `/api/ecpay/query/:orderId` | 查詢 ECPay 狀態 |

### Admin 路由（需 JWT + role='admin'）

| 方法 | 路徑 | 說明 |
|------|------|------|
| GET\|POST\|PUT\|DELETE | `/api/admin/products` | 商品 CRUD |
| GET | `/api/admin/orders` | 全站訂單列表 |
| GET | `/api/admin/orders/:id` | 訂單詳情（含客戶資料） |

## 統一回應格式

```json
// 成功
{ "data": {...}, "error": null, "message": "..." }

// 列表
{ "data": { "items": [], "total": 0, "page": 1, "limit": 10, "totalPages": 1 }, ... }

// 失敗
{ "data": null, "error": "ERROR_CODE", "message": "..." }
```

**HTTP Status**: 200 (GET/PATCH/DELETE), 201 (POST), 400, 401, 403, 404, 409, 500

## 認證機制

### JWT

- 演算法：HS256
- 有效期：7 天
- Payload：`{ userId, email, role }`
- 傳遞：`Authorization: Bearer <token>`

### 雙模式認證（購物車）

```
有 JWT → 使用 user_id
無 JWT → 使用 X-Session-Id（訪客 session）
```

## 資料庫 Schema

### users

| 欄位 | 型別 | 說明 |
|------|------|------|
| id | TEXT PK | UUID v4 |
| email | TEXT UNIQUE | 用戶郵箱 |
| password_hash | TEXT | bcrypt 雜湊 |
| name | TEXT | 用戶名稱 |
| role | TEXT | 'user' \| 'admin' |
| created_at | TEXT | 建立時間 |

### products

| 欄位 | 型別 | 說明 |
|------|------|------|
| id | TEXT PK | UUID v4 |
| name | TEXT | 商品名稱 |
| description | TEXT | 商品說明 |
| price | INTEGER | 價格（元） |
| stock | INTEGER | 庫存 |
| image_url | TEXT | 商品圖片 |
| created_at, updated_at | TEXT | 時間戳記 |

### cart_items

| 欄位 | 型別 | 說明 |
|------|------|------|
| id | TEXT PK | UUID v4 |
| session_id | TEXT | 訪客 session (NULL if user) |
| user_id | TEXT FK | 登入用戶 (NULL if guest) |
| product_id | TEXT FK | 商品 ID |
| quantity | INTEGER | 數量 |

### orders

| 欄位 | 型別 | 說明 |
|------|------|------|
| id | TEXT PK | UUID v4 |
| order_no | TEXT UNIQUE | ORD-YYYYMMDD-XXXXX |
| user_id | TEXT FK | 訂單用戶 |
| recipient_name | TEXT | 收件人 |
| recipient_email | TEXT | 收件郵箱 |
| recipient_address | TEXT | 收件地址 |
| total_amount | INTEGER | 訂單金額 |
| status | TEXT | pending\|paid\|failed |
| ecpay_trade_no | TEXT | 綠界交易編號（20 字元） |
| created_at | TEXT | 建立時間 |

### order_items

| 欄位 | 型別 | 說明 |
|------|------|------|
| id | TEXT PK | UUID v4 |
| order_id | TEXT FK | 訂單 ID |
| product_id | TEXT FK | 商品 ID |
| product_name | TEXT | 商品名稱（快照） |
| product_price | INTEGER | 商品價格（快照） |
| quantity | INTEGER | 購買數量 |

## 資料流範例

### 訂單建立（Transaction）

```
POST /api/orders
  ↓
authMiddleware → req.user.userId
  ↓
驗證收件人資訊、購物車
  ↓
db.transaction(() => {
  INSERT INTO orders
  INSERT INTO order_items × N
  UPDATE products SET stock -= quantity
  DELETE FROM cart_items
})
  ↓
回傳完整訂單 + order_items
```

### 購物車加入商品

```
POST /api/cart
  ↓
dualAuth → req.user.userId || req.sessionId
  ↓
驗證商品、數量、庫存
  ↓
IF 商品已在購物車
  UPDATE quantity += newQuantity
ELSE
  INSERT INTO cart_items
  ↓
200 OK
```

### ECPay 支付流程

```
1. POST /api/ecpay/checkout/:orderId
   ↓
   buildCheckoutParams() → CMV 簽名
   UPDATE orders SET ecpay_trade_no = ?
   ↓
   回傳 { url, params }
   
2. 前端提交表單到 ECPay
   
3. 用戶支付後，ECPay 重導到
   POST /api/ecpay/return
   ↓
   驗 CMV → redirect /orders/:id?payment=verifying
   
4. 訂單頁 onMounted 自動調用
   POST /api/ecpay/query/:orderId
   ↓
   queryTradeInfo() + CMV 驗 → 更新訂單
   ↓
   前端 UI 自動更新
```
