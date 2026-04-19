# CLAUDE.md

## 專案概述

花卉電商平台 — Node.js (Express 4) + better-sqlite3 + EJS 後端，搭配 Vue 3 (CDN) + Tailwind CSS 前端。提供完整電商流程：商品瀏覽、購物車（含訪客 session 模式）、訂單管理、金流模擬、以及後台管理界面。

## 常用指令

```bash
# 啟動伺服器（同時編譯 CSS）
npm start

# 開發模式（僅啟動後端，不編譯 CSS）
npm run dev:server

# 監視模式 CSS 編譯（另開終端執行）
npm run dev:css

# 建置生產用 CSS
npm run css:build

# 產生 OpenAPI 規格檔 (openapi.json)
npm run openapi

# 執行測試（順序執行，不可並行）
npm test
```

## 關鍵規則

- **雙模式認證**：購物車路由同時支援 JWT Bearer token 與 `X-Session-Id` header 的訪客模式，`dualAuth` middleware 先嘗試 JWT，失敗時退回 session。
- **統一回應格式**：所有 API 回傳 `{ data, error, message }`，成功時 `error: null`，失敗時 `data: null`。勿在任何路由中破壞此格式。
- **Transaction 保護**：訂單建立（扣庫存 + 清購物車）必須在 SQLite transaction 內完成，絕不拆分為多個獨立查詢。
- **測試順序固定**：`vitest.config.js` 定義執行順序，測試間有狀態依賴，不可使用 `--parallel` 旗標。
- **bcrypt saltRounds**：正式環境使用 10 輪，測試環境使用 1 輪（NODE_ENV=test），勿在測試外改動此值。
- 功能開發使用 `docs/plans/` 記錄計畫；完成後移至 `docs/plans/archive/`。

## 詳細文件

- [./docs/README.md](./docs/README.md) — 項目介紹與快速開始
- [./docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — 架構、目錄結構、資料流
- [./docs/DEVELOPMENT.md](./docs/DEVELOPMENT.md) — 開發規範、命名規則
- [./docs/FEATURES.md](./docs/FEATURES.md) — 功能列表與完成狀態
- [./docs/TESTING.md](./docs/TESTING.md) — 測試規範與指南
- [./docs/CHANGELOG.md](./docs/CHANGELOG.md) — 更新日誌
