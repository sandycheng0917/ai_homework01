# 功能清單

## 完成狀態總覽

| 功能模組 | 狀態 | 說明 |
|----------|------|------|
| 用戶認證 | ✅ 完成 | 註冊、登入、JWT 管理 |
| 商品瀏覽 | ✅ 完成 | 分頁列表、詳情頁 |
| 購物車（訪客） | ✅ 完成 | Session ID 模式 |
| 購物車（登入用戶） | ✅ 完成 | JWT 模式 |
| 訂單管理 | ✅ 完成 | 建立、列表、詳情 |
| ECPay 金流 | ✅ 完成 | AIO 信用卡、主動查詢狀態 |
| 後台商品管理 | ✅ 完成 | CRUD + 庫存防護 |
| 後台訂單管理 | ✅ 完成 | 列表 + 狀態篩選 |
| 前端 SSR 頁面 | ✅ 完成 | EJS + Vue 3 |
| API 文件 | ✅ 完成 | OpenAPI 3.0.3 |

---

## 用戶認證

### 行為

- **註冊**：email 唯一性檢查、bcrypt 密碼雜湊、立即簽發 JWT（7 天）
- **登入**：email 與密碼驗證、簽發 JWT
- **個人資料**：需 JWT，回傳 `id`, `email`, `name`, `role`, `created_at`

### 錯誤

| 情景 | HTTP | message |
|------|------|---------|
| email 已存在 | 409 | Email 已被使用 |
| 帳號或密碼錯誤 | 401 | Email 或密碼錯誤 |
| token 過期 | 401 | 登入已過期 |

---

## 商品瀏覽

### 行為

- **列表**（GET `/api/products`）：分頁查詢（`page`, `limit`），按 `created_at` 降序
- **詳情**（GET `/api/products/:id`）：完整商品資訊

---

## 購物車

採**雙模式認證**：
- **訪客**：`X-Session-Id` header（localStorage 存储的 UUID）
- **登入用戶**：JWT（`Authorization` header）

### 行為

- **加入**（POST `/api/cart`）：自動累加相同商品數量、驗證庫存
- **更新**（PATCH `/api/cart/:itemId`）：修改數量、驗證庫存
- **取得**（GET `/api/cart`）：回傳購物車項目 + 購物車總金額
- **刪除**（DELETE `/api/cart/:itemId`）

### 錯誤

| 情景 | HTTP | message |
|------|------|---------|
| 庫存不足 | 400 | 商品庫存不足 |
| 項目不存在 | 404 | 購物車項目不存在 |

---

## 訂單管理

### 行為

- **建立**（POST `/api/orders`）：需 JWT、收件人資訊、購物車驗證、transaction 扣庫存 + 清購物車
- **列表**（GET `/api/orders`）：僅回傳登入用戶的訂單
- **詳情**（GET `/api/orders/:id`）：含 `order_items` 陣列、驗證所有權
- **模擬付款**（PATCH `/api/orders/:id/pay`）：轉換 `pending` → `paid`/`failed`

### 訂單狀態機

```
pending → paid    (付款成功)
pending → failed  (付款失敗)
paid    → [終態]
failed  → [終態]
```

### 錯誤

| 情景 | HTTP | message |
|------|------|---------|
| 購物車為空 | 400 | 購物車是空的 |
| 庫存不足 | 400 | 商品「玫瑰花束」庫存不足 |
| 非本人訂單 | 404 | 訂單不存在 |
| 訂單非 pending | 400 | 此訂單無法進行付款操作 |

---

## 後台管理

### 商品管理

- **新增**（POST `/api/admin/products`）：name、price（正整數）必填
- **更新**（PUT `/api/admin/products/:id`）：所有欄位選填、自動更新 `updated_at`
- **刪除**（DELETE `/api/admin/products/:id`）：檢查是否有 pending 訂單含此商品

### 訂單管理

- **列表**（GET `/api/admin/orders`）：可依 `status` 篩選
- **詳情**（GET `/api/admin/orders/:id`）：含客戶資料

---

## ECPay 金流

### 本地開發架構

本專案運行於本地，無法接收 ECPay Server Notify。改用**前端主動查詢** ECPay QueryTradeInfo API 確認支付狀態。

### 流程

1. **發起付款**（POST `/api/ecpay/checkout/:orderId`，需 JWT）
   - 驗證訂單 `status === 'pending'`
   - 產生 ECPay 結帳參數（MerchantTradeNo、MerchantTradeDate、CheckMacValue）
   - 儲存 `merchantTradeNo` 至 `orders.ecpay_trade_no`
   - 回傳結帳 URL 與表單參數

2. **瀏覽器回導**（POST `/api/ecpay/return`）
   - ECPay 支付後自動重導至此端點
   - 驗證 CheckMacValue
   - 重導向到 `/orders/:id?payment=verifying`（**不更新訂單狀態**）

3. **主動查詢**（POST `/api/ecpay/query/:orderId`，需 JWT）
   - 向 ECPay QueryTradeInfo API 查詢實際狀態
   - 根據 `TradeStatus` 更新訂單：
     - `'1'` → `status = 'paid'`
     - `'0'` / `'10200095'` → `status = 'pending'`
     - 其他 → `status = 'failed'`
   - 回傳更新後的訂單

4. **前端自動驗證**
   - 訂單詳情頁偵測 `paymentResult === 'verifying'`
   - 自動調用 Query API
   - UI 自動更新為 `success`/`failed`

### 錯誤

| 情景 | HTTP | message |
|------|------|---------|
| 訂單不存在 | 404 | 訂單不存在 |
| 訂單非 pending | 400 | 此訂單無法進行付款 |
| CMV 驗證失敗 | 400 | 付款資料驗證失敗 |
| 綠界 API 錯誤 | 502 | 查詢綠界付款狀態失敗 |

---

## 前端頁面

| 頁面 | 路由 | 功能 |
|------|------|------|
| 首頁 | `/` | 商品分頁列表、加入購物車 |
| 商品詳情 | `/products/:id` | 詳情展示、加入購物車 |
| 購物車 | `/cart` | 數量調整、刪除、合計 |
| 結帳 | `/checkout` | 收件資訊、送出訂單 |
| 登入 | `/login` | 登入/註冊表單 |
| 我的訂單 | `/orders` | 訂單列表 |
| 訂單詳情 | `/orders/:id` | 詳情、付款、查詢狀態 |
| 後台商品 | `/admin/products` | CRUD 管理 |
| 後台訂單 | `/admin/orders` | 列表、狀態篩選 |
