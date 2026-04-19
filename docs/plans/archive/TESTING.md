# 測試規範

## 技術棧

| 工具 | 用途 |
|------|------|
| Vitest | 測試框架 |
| Supertest | HTTP 層測試 |
| better-sqlite3 | 同一 SQLite 實例 |

## 測試檔案

| 檔案 | 說明 | 順序 |
|------|------|------|
| `setup.js` | 共用工具 | — |
| `auth.test.js` | 認證 | 1 |
| `products.test.js` | 商品 | 2 |
| `cart.test.js` | 購物車 | 3 |
| `orders.test.js` | 訂單 | 4 |
| `ecpay.test.js` | ECPay | 5 |
| `adminProducts.test.js` | 後台商品 | 6 |
| `adminOrders.test.js` | 後台訂單 | 7 |

## 執行順序

測試共用**同一個 SQLite 資料庫**，測試間有資料依賴，`vitest.config.js` 強制順序執行。

**關鍵依賴**：
- `orders.test.js` 需要購物車有商品
- `adminOrders.test.js` 需要已建立訂單
- `ecpay.test.js` 測試 CheckMacValue（無資料依賴）

**重要**：絕不使用 `vitest --parallel` 或 `--reporter=concurrent`。

## setup.js 輔助函式

```js
async function getAdminToken()
  // 使用 .env 的 ADMIN_EMAIL/PASSWORD 登入

async function registerUser(overrides = {})
  // 建立測試用戶，回傳 { token, user }
  // 自動產生唯一 email（時間戳記）

const request = require('supertest')(app)
  // Supertest 實例
```

## 撰寫測試範例

```js
const { request, getAdminToken, registerUser } = require('./setup');

describe('Feature', () => {
  let userToken, adminToken;

  beforeAll(async () => {
    const { token } = await registerUser();
    userToken = token;
    adminToken = await getAdminToken();
  });

  it('should return 200 for authenticated user', async () => {
    const res = await request
      .get('/api/feature')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);

    expect(res.body.error).toBeNull();
    expect(res.body.data).toBeDefined();
  });

  it('should return 401 without token', async () => {
    await request.get('/api/feature').expect(401);
  });
});
```

## 訪客購物車測試

```js
const sessionId = `test-session-${Date.now()}`;
const res = await request
  .post('/api/cart')
  .set('X-Session-Id', sessionId)
  .send({ productId: 'uuid', quantity: 1 })
  .expect(200);
```

## 常見陷阱

| 陷阱 | 說明 | 解法 |
|------|------|------|
| Email 衝突 | 固定 email 第二次執行失敗 | 用 `registerUser()` 或時間戳記 |
| 購物車殘留 | 測試資料保留到下一個 case | 確認依賴順序 |
| 庫存耗盡 | 重複扣減種子資料商品 | 新增測試用商品 |
| bcrypt 速度 | saltRounds=10 每次 ~100ms | 設 `NODE_ENV=test` |
| order_items 快照 | 修改商品後歷史訂單不變 | 比較下單時的資料 |

## 執行測試

```bash
npm test              # 執行全部
NODE_ENV=test npx vitest run tests/auth.test.js  # 單一檔案
NODE_ENV=test npx vitest              # 監視模式
```
