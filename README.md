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

先開 Docker，分別在兩個終端機執行以下指令。若 App 已在使用本機後端，直接沿用，只需啟動官網。

| 專案 | 指令 |
| --- | --- |
| UM-All-Backend | `sh dev.sh` |
| ARK-ALL-Web | `pnpm dev:admin` |

開啟[本機管理後台](http://127.0.0.1:3080/admin)，選「超級管理員」→「以測試身份繼續」→「組織管理」。修改後端程式後要重啟後端。若之前用普通開發模式啟動官網，請改用上面的管理沙盒指令。

#### 組織註冊與換屆

1. **邀請組織**。用虛構名稱建立邀請，複製邀請文字中的完整網址（保留 `#invite=` 及其後的內容），在私人視窗開啟。設定帳號及至少 15 個字元的測試密碼，上傳[測試 Logo](http://127.0.0.1:3080/img/logo.png)，同意協議並完成註冊。
2. **登入組織**。按「返回組織登入」，用剛設定的密碼登入。看到「本機沙盒登入成功」就完成了，沙盒不會進入正式工作台。回到管理後台按「重新整理」，查看「已註冊組織」的最近登入時間和「邀請紀錄」的註冊狀態。
3. **模擬換屆**。展開測試組織，按「重設密碼」，關閉視窗前先複製登入資料。在[本機組織登入頁](http://127.0.0.1:3080/clubsignin)試舊密碼，應無法登入。用臨時密碼設定新密碼，再用新密碼登入。回到後台重新整理，可在「操作紀錄」看到重設和改密碼的紀錄。

也可以按「直接建立」，填寫資料、上傳 Logo 並複製登入資料，直接從第 3 步的臨時密碼登入開始。臨時密碼只顯示一次，遺失可重新產生。若忘記複製，在「邀請紀錄」找到待註冊的組織，按「更新邀請連結」再複製。舊連結立即失效，新連結有效 7 天。

只使用虛構資料，無須 Microsoft 密鑰或 Harbor。管理 API 和三個政策閱讀頁經 3080 轉往本機 8019，組織和政策與 App 共用 `ark_campus_sandbox`。公開組織快照不會轉成管理台帳號。其他官網功能仍用日常環境設定。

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
