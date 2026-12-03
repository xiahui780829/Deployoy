# Deployly

一個「上傳即部署」的靜態網站託管平台：登入使用者上傳 ZIP 或 HTML 檔案，系統自動解包並產生可直接存取的網址；訪客則可在首頁瀏覽所有人发布的項目。

公開瀏覽頁的樣式參考了 [games.rexwen.cc.cd](https://games.rexwen.cc.cd)。

**語言 / Language：** [简体中文](README.md) · [繁體中文](README.zh-TW.md) · [English](README.en.md)

## 功能

- **上傳即部署**：上傳 `.zip` 壓縮檔或單一 `.html` 檔案，自動產生網站連結 `/sites/<站点ID>/`
- **公開瀏覽**：首頁 `/` 與 `/explore` 無需登入，可查看所有人上傳的項目並點進去造訪
- **登入攔截**：上傳與後台管理必須登入；**不提供註冊**，帳號只能由管理員建立
- **管理員管理**：建立/刪除使用者、分配角色、查看所有網站
- **權限隔離**：一般使用者只能看到並刪除自己的網站
- **項目簡介**：上傳時可填寫簡介，顯示在公開瀏覽頁；未填寫則自動產生預設描述
- **帳號設定**：任何登入使用者都可修改自己的密碼
- **多語言介面**：瀏覽頁、後台與登入頁皆支援簡體中文 / English 切換，選擇會儲存在瀏覽器本機

## 快速開始

```bash
# 安裝依賴
pip install -r requirements.txt

# 啟動服務（預設 3000 連接埠，可用 PORT 環境變數覆蓋）
python app.py
```

開啟 <http://localhost:3000> 即可看到公開瀏覽頁。

首次啟動會自動建立管理員帳號：

| 使用者名稱 | 密碼 |
| --- | --- |
| `admin` | `admin123` |

也可以透過環境變數指定初始管理員：

```bash
ADMIN_USERNAME=myadmin ADMIN_PASSWORD=mysecret python app.py
```

> 登入後請盡快在「帳號設定」修改預設密碼。

## 頁面路由

| 路徑 | 說明 | 是否需要登入 |
| --- | --- | --- |
| `/`、`/explore` | 公開項目瀏覽頁 | 否 |
| `/sites/<站点ID>/` | 已部署的網站 | 否 |
| `/login` | 登入 | 否 |
| `/dashboard` | 上傳與管理後台 | 是 |

## 目錄結構

```
.
├── app.py                  # FastAPI 後端：認證、使用者管理、上傳部署、網站託管
├── requirements.txt        # 依賴清單
├── README.md / README.zh-TW.md / README.en.md
├── static/
│   ├── index.html          # 管理後台頁面
│   ├── app.js / style.css  # 後台邏輯與樣式
│   ├── login.html / login.js
│   ├── gallery.html / gallery.css / gallery.js   # 公開瀏覽頁
│   └── i18n.js / i18n.css  # 多語言切換
├── data/                   # 執行期資料（使用者、工作階段），已加入 .gitignore
└── deployments/            # 上傳後部署的網站檔案，已加入 .gitignore
```

## 技術實作

- 後端：Python + FastAPI + Uvicorn
- 前端：原生 HTML / CSS / JavaScript，無需建置步驟
- 多語言：前端字典 + `localStorage` 保存，不依賴後端
- 密碼：PBKDF2-HMAC-SHA256 加鹽雜湊
- 工作階段：伺服器端隨機 Token + HttpOnly Cookie，有效期 7 天
- 儲存：本機 JSON 檔案與目錄，無外部資料庫依賴

## 部署到 Cloudflare Workers？

**結論：目前版本無法直接部署到 Cloudflare Workers。**

原因是兩者的執行模型不同，不是改一個指令就能解決：

| 本專案依賴 | Cloudflare Workers 的限制 |
| --- | --- |
| Python + FastAPI + Uvicorn 常駐行程 | Workers 是 V8 Isolate 上的短生命週期請求模型，不執行 Uvicorn 這類 Python ASGI 伺服器 |
| 寫入本機目錄 `deployments/` 儲存上傳檔案 | Workers 沒有可寫入的本機檔案系統，必須改用 R2 / KV 等綁定儲存 |
| 本機 JSON 檔案儲存使用者與工作階段 | 同上，需遷移到 KV / D1 |
| `FileResponse` 直接從磁碟讀取網站檔案 | 需改為從 R2 讀取並透過 Response 回傳 |
| PBKDF2 在請求中同步計算 | Workers 有 CPU 時間限制，高迭代雜湊可能逾時，建議改用 Web Crypto |

### 可行的替代方案

**方案 A：Cloudflare Containers（改動較小）**

Cloudflare Containers 可以執行 Docker 容器，能保留 Python/FastAPI 程式碼。但本機檔案仍然無法持久化，需要把 `data/` 與 `deployments/` 換成 R2 或持久化卷，並確認容器實例的生命週期符合需求。適合想留在 Cloudflare 生態系、又不想重寫後端的情境。

**方案 B：一般 VPS / 雲端主機（最省事）**

直接在本專案目錄執行：

```bash
pip install -r requirements.txt
python app.py
```

用 Nginx 反向代理 3000 連接埠並設定 HTTPS 即可。本機 JSON 與目錄儲存可直接使用，無需改动程式碼。這是目前最推薦的方式。

**方案 C：改寫成 Workers 原生版本（工作量最大）**

若一定要跑在 Workers 上，需要另起一個相容實作：

- 用 Hono 等路由框架取代 FastAPI
- 上傳檔案寫入 R2，網站中繼資料寫入 KV 或 D1
- 工作階段改用簽章 Cookie 或 Durable Objects
- 密碼雜湊改用 Web Crypto API（PBKDF2 / Argon2 需注意 CPU 限額）

本專案目前不包含這套實作。

## 限制

- 僅支援靜態網站（HTML / CSS / JS），不執行 `npm run build` 等建置流程
- 壓縮檔上限 50MB，解壓後上限 150MB，檔案數上限 800
- 單實例本機儲存，不適合多副本水平擴充
- 無法直接部署到 Cloudflare Workers，詳見上一節
