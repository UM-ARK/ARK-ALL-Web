# 官網前端（`ARK-ALL-Web`）systemd 部署指南

本目錄管理 `ARK-ALL-Web`（Next.js `standalone` 模式）在生產伺服器上的 `systemd` 服務與日常發版流程，與後端倉庫 `UM-All-Backend` 解耦管理。

對應線上基準：

- 專案目錄：`/data/umall/ARK-ALL-Web`
- 服務帳號：`umall:umall`
- 監聽位址：`127.0.0.1:3000`
- 反向代理：Nginx `location / -> proxy_pass http://localhost:3000`（`/etc/nginx/sites-available/umall.one.conf`）

---

## 一、部署模式說明

`next.config.js` 已啟用 `output: "standalone"`，而 `package.json` 的 `build` 腳本會在 `next build && next-sitemap` 完成後自動執行 `scripts/prepare-standalone.js`，把 `public/`（含最新生成的 `robots.txt` / `sitemap*.xml`）與 `.next/static/` 同步到 `.next/standalone/`。

- **本機開發**：照常執行 `pnpm dev`。
- **本機試跑正式產物**：

```bash
pnpm build
HOSTNAME=127.0.0.1 PORT=3000 pnpm start:standalone
```

- **線上執行**：由 `umall-web.service` 直接執行 `/usr/bin/node /data/umall/ARK-ALL-Web/.next/standalone/server.js`，不經過 `screen`、`bash -lic`、`npm` 或 `cross-env`，支援開機自啟、崩潰自動重啟、`SIGTERM` 優雅停機與 `journalctl` 日誌。

---

## 二、首次切換前的前置條件（一次性）

### 1. 提供系統級 Node.js 路徑 `/usr/bin/node`

目前線上機器的 Node 僅裝在 `/home/ubuntu/.nvm/...`，而 `/home/ubuntu` 權限為 `0750`，`User=umall` 搭配 `ProtectHome=true` 無法存取。切換前需先安裝系統級 Node.js（例如 NodeSource 24 LTS 到 `/usr/bin/node`，或將官方二進位放到 `/opt/node` 並建立軟連結 `/usr/bin/node`），確認 `umall` 可執行：

```bash
sudo -u umall /usr/bin/node -v
```

### 2. 安裝並驗證 `systemd` unit

使用軟連結指向本倉庫內的 unit 檔，日後拉取更新可直接生效：

```bash
sudo ln -sf /data/umall/ARK-ALL-Web/deploy/umall-web.service /etc/systemd/system/umall-web.service
sudo systemctl daemon-reload
sudo systemd-analyze verify /etc/systemd/system/umall-web.service
```

---

## 三、首次切換（由 `screen web` 切到 `systemd`）

建議於低峰期執行（3000 端口切換約 1–3 秒短暫中斷）：

```bash
cd /data/umall/ARK-ALL-Web

# 1. 先建置 standalone 產物並連結快取目錄
pnpm build
rm -rf .next/standalone/.next/cache
ln -s /var/cache/umall-web .next/standalone/.next/cache

# 2. 停止原本在 ubuntu 使用者下的 screen web
screen -S web -X quit
ss -tlnp | grep 3000 || true

# 3. 啟用並啟動 systemd 服務（systemd 會自動建立 /var/cache/umall-web）
sudo systemctl enable --now umall-web.service
sudo systemctl status umall-web.service --no-pager
```

### 切流後驗收

```bash
ss -tlnp | grep 3000
curl -fsS -o /dev/null -w "home:%{http_code}\n" https://umall.one/
curl -fsS -o /dev/null -w "app-ssr:%{http_code}\n" https://umall.one/app/team
curl -fsS -o /dev/null -w "stats-api:%{http_code}\n" https://umall.one/public-data/app-public-stats
journalctl -u umall-web.service -n 50 --no-pager
```

---

## 四、日常更新前端（只改 Web 界面時）

不需要動後端倉庫，也不需要動 `umall-backend.service` 或 `screen`：

```bash
cd /data/umall/ARK-ALL-Web
git pull --ff-only
./deploy/deploy.sh
```

日常部署需要已有的 `.next/standalone` 及 `.next/static`。首次安裝請依第三節操作。使用有權限執行 `sudo -n systemctl restart umall-web.service` 的部署帳號，並確保可使用 `pnpm` 或 `corepack pnpm`。

- **獨立建置**。腳本透過 `flock` 防止並行部署，將當前 Git `HEAD` 匯出到 `.next/.deploy-build`，沿用主機上的正式環境設定，按鎖檔安裝依賴並執行 `pnpm run build`。未提交的程式碼不會發佈。正式主機請勿在倉庫根目錄直接執行 `next build`，以免覆蓋運行中的版本及備份。
- **切換版本**。建置完成才替換 `standalone` 和 `static`。重啟服務後沿用原有的本機首頁、App 連結頁及統計 API 檢查。若切換、重啟或檢查失敗，腳本會嘗試還原原版本並重啟服務。
- **清理與保留**。建置目錄在腳本退出時清除，若程序被強制終止，下次取得鎖後會先清理殘留。在部署成功後才淘汰更舊的備份，保留一份 `.next/previous-web.*`。首次輪替也涵蓋舊格式 `previous-<commit>.<隨機碼>`。
- **快取**。保留 `.next/cache` 供增量建置，執行期快取繼續使用 `/var/cache/umall-web`。首次成功部署及其後距上一次清理滿 30 天的首次成功部署會執行 `pnpm store prune`。它作用於部署帳號的共用套件儲存區，日後可能需要重新下載未引用的依賴。清理失敗會在下次部署重試。

---

## 五、選配的 Nginx 強化建議

可在 `/etc/nginx/sites-available/umall.one.conf` 補上 `/_next/static/` 靜態直出與轉發標頭（改完先跑 `sudo nginx -t` 再 `sudo systemctl reload nginx`）：

```nginx
location /_next/static/ {
    alias /data/umall/ARK-ALL-Web/.next/static/;
    add_header Cache-Control "public, max-age=31536000, immutable";
}

location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_cache_bypass $http_upgrade;
}
```

---

## 六、回滾方式

只有一份上一版備份時，可以直接從備份重新發佈，無須重新建置或切換 Git 分支。

```bash
cd /data/umall/ARK-ALL-Web
./deploy/deploy.sh --rollback
```

回滾成功後，剛換下來的版本會成為新的上一版。下次一般部署仍以倉庫當時的 `HEAD` 為準。
