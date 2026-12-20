# 🎊ARK ALL Web Version🎊

🎊🎊🎊Thanks to [@tom-choi](https://github.com/tom-choi) for his wonderful work in opening up this repo!!!

# 運行與設定

## Setup

```
pnpm install
```

## Launch

```
pnpm dev
```

### 管理後台本機沙盒

在 UM-All-Backend 執行 `sh dev.sh admin`，在本倉庫執行 `pnpm dev:admin`，然後進入 [本機管理後台](http://127.0.0.1:3080/admin)。只使用虛構負責人和受邀成員，不用填 Microsoft 密鑰。管理 API 經 3080 轉往 18021，資料在本機 MongoDB 的 `ark_admin_sandbox`。此模式專供管理後台，其他官網功能仍用日常環境設定。

## Start

```
pnpm build
pnpm start:standalone
```

## 壓縮首頁廣告圖

首頁廣告圖（`public/img/home_page/advertisements/`）體積較大時，可在專案根目錄執行：

```bash
cd public/img/home_page/advertisements

for f in *.png; do
  sips -Z 1200 "$f"
  pngquant --quality=65-80 --force --ext .png "$f"
done

ls -lh
```

需已安裝 [`pngquant`](https://pngquant.org/)（例如 `brew install pngquant`）。`sips` 為 macOS 內建。命令會覆寫原檔，建議先備份。

## 開發指引

- **社團請求**。頁面負責互動，請求、表單編碼及錯誤處理集中在 [lib/serverActions.tsx](lib/serverActions.tsx)。依 [IClubRequestResult](types/index.d.tsx) 的 `ok` 和 `status` 處理結果，區分空資料、登入過期和網絡錯誤。
- **登入與權限**。[登入流程](lib/authentication.tsx)使用後端設定的 `ARK_TOKEN` Cookie。[本機工作階段](lib/clubSession.ts)只在 localStorage 保存社團編號標記 `club_session`，不要複製 JWT。前端檢查角色、到期時間與頁面社團編號，寫入權限由後端判定。
- **主題色**。優先用 `text-themeColor`、`bg-themeColor` 等 Tailwind 類別。新增共用色時，在 [uiMap.js](utils/uiMap.js) 定義並在 [Tailwind 設定](tailwind.config.js) 註冊，避免在元件重複色碼。

[正式部署與 systemd 維運](deploy/README.md)
