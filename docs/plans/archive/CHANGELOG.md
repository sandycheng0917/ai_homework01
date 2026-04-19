# 更新日誌

所有重要版本變更均記錄於此，格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-TW/1.0.0/)。

---

## [Unreleased]

### 修改

- **ECPay 金流架構改動**：付款結果確認改為主動查詢
  - `POST /api/ecpay/return` 不再直接以 ECPay 回傳的 `RtnCode` 更新訂單狀態，改為重導向到 `?payment=verifying`
  - 訂單詳情頁自動調用 `POST /api/ecpay/query/:orderId` 向綠界 QueryTradeInfo API 查詢並驗證實際支付狀態
  - 適應本地開發無法接收 Server Notify（ReturnURL）的限制
- **ECPay CheckMacValue 函式簽名**：`generateCheckMacValue(params, hashKey, hashIv)` 現可接受外部傳入的密鑰參數，向下相容環境變數

### 修復

- **MerchantTradeDate 時區修正**：改用 `toLocaleString('sv-SE', { timeZone: 'Asia/Taipei' })` 確保在任何系統時區下都使用台灣時間

### 新增

- **ECPay 單元測試**：`tests/ecpay.test.js` 含 2 個官方 test vectors（SHA256 + 單引號特殊字元），驗證 CheckMacValue 計算正確性

---

## [1.0.0] - 2026-04-19

### 新增

- **用戶認證系統**：JWT 登入/註冊，bcrypt 密碼雜湊，7 天 token 有效期
- **商品目錄**：分頁商品列表（`page`/`limit` 查詢參數）與詳情頁
- **購物車**：雙模式認證支援（JWT 登入用戶 + `X-Session-Id` 訪客 session）
  - 加入商品時自動累加數量
  - 加入/更新前驗證庫存
- **訂單管理**：含 SQLite transaction 的原子性訂單建立（扣庫存 + 清購物車）
  - 訂單編號格式：`ORD-YYYYMMDD-XXXXX`
  - 模擬付款端點（success/fail）
  - 訂單狀態機：pending → paid | failed
- **後台商品管理**：Admin CRUD，刪除前防護（不可刪除有 pending 訂單的商品）
- **後台訂單管理**：全站訂單列表（可依 status 篩選）+ 詳情（含客戶資料）
- **前端 SSR 頁面**：EJS + Vue 3 Composition API，共 9 個頁面
- **OpenAPI 3.0.3 文件**：可透過 `npm run openapi` 產生 `openapi.json`
- **測試套件**：Vitest + Supertest，6 個測試檔，覆蓋所有 API 端點
- **初始種子資料**：8 種花卉商品（粉玫瑰、白百合、向日葵、鬱金香等）
- **環境變數配置**：`.env.example` 含所有必要/選用變數說明

### 技術決策

- 選用 `better-sqlite3`（同步 API）而非 `sqlite3`（非同步），簡化 route handler 邏輯
- 購物車雙模式認證（`dualAuth`）允許訪客體驗完整購物流程，降低轉換門檻
- `order_items` 快照欄位（`product_name`, `product_price`）保障歷史訂單資料不受商品修改影響
- 測試強制順序執行（非並行）以避免 SQLite 資料競態條件

---

<!-- 新版本記錄於此處，格式：

## [版本號] - YYYY-MM-DD

### 新增
- 功能描述

### 修改
- 變更描述

### 修復
- Bug 修復描述

### 移除
- 移除項目描述

-->
