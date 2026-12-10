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

- **本機開發**：照常執行 `npm run dev`（或 `yarn dev`）。
- **本機試跑正式產物**：

```bash
npm run build
HOSTNAME=127.0.0.1 PORT=3000 npm run start:standalone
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
npm run build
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
git pull
# 若 package-lock.json 有變動先執行 npm ci
./deploy/deploy.sh
```

`deploy/deploy.sh` 會依序執行建置、同步 `standalone` 靜態檔、掛回 `/var/cache/umall-web` 快取軟連結、重啟 `umall-web.service`，並對 `127.0.0.1:3000` 做基本 smoke check。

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

```bash
sudo systemctl disable --now umall-web.service
screen -dmS web bash -lic 'cd /data/umall/ARK-ALL-Web && npm run start'
```
