# Deployly

一个「上传即部署」的静态站点托管平台：登录用户上传 ZIP 或 HTML 文件，系统自动解包并生成可直接访问的网址；访客可以在首页浏览所有人发布的项目。

**语言 / Language：** [简体中文](README.md) · [繁體中文](README.zh-TW.md) · [English](README.en.md)

## 功能

- **上传即部署**：上传 `.zip` 压缩包或单个 `.html` 文件，自动生成站点链接 `/sites/<站点ID>/`
- **公开浏览**：首页 `/` 与 `/explore` 无需登录，可查看所有人上传的项目并点进去访问
- **登录拦截**：上传和后台管理必须登录；**不提供注册**，账号只能由管理员创建
- **管理员管理**：创建/删除用户、分配角色、查看所有站点
- **权限隔离**：普通用户只能看到并删除自己的站点
- **项目简介**：上传时填写简介，展示在公开浏览页；未填写则自动生成默认描述
- **账户设置**：任何登录用户都可修改自己的密码
- **多语言界面**：浏览页、后台和登录页均支持简体中文 / English 切换，选择会保存在浏览器本地

## 快速开始

```bash
# 安装依赖
pip install -r requirements.txt

# 启动服务（默认 3000 端口，可用 PORT 环境变量覆盖）
python app.py
```

打开 <http://localhost:3000> 即可看到公开浏览页。

首次启动会自动创建管理员账号：

| 用户名 | 密码 |
| --- | --- |
| `admin` | `admin123` |

也可以通过环境变量指定初始管理员：

```bash
ADMIN_USERNAME=myadmin ADMIN_PASSWORD=mysecret python app.py
```

> 登录后请尽快在「账户设置」中修改默认密码。

## 页面路由

| 路径 | 说明 | 是否需要登录 |
| --- | --- | --- |
| `/`、`/explore` | 公开项目浏览页 | 否 |
| `/sites/<站点ID>/` | 已部署的网站 | 否 |
| `/login` | 登录 | 否 |
| `/dashboard` | 上传与管理后台 | 是 |

## 目录结构

```
.
├── app.py                  # FastAPI 后端：认证、用户管理、上传部署、站点托管
├── requirements.txt        # 依赖清单
├── README.md / README.zh-TW.md / README.en.md
├── static/
│   ├── index.html          # 管理后台页面
│   ├── app.js / style.css  # 后台逻辑与样式
│   ├── login.html / login.js
│   ├── gallery.html / gallery.css / gallery.js   # 公开浏览页
│   └── i18n.js / i18n.css  # 多语言切换
├── data/                   # 运行时数据（用户、会话），已加入 .gitignore
└── deployments/            # 上传后部署的站点文件，已加入 .gitignore
```

## 技术实现

- 后端：Python + FastAPI + Uvicorn
- 前端：原生 HTML / CSS / JavaScript，无构建步骤
- 多语言：前端字典 + `localStorage` 持久化，无后端依赖
- 密码：PBKDF2-HMAC-SHA256 加盐哈希
- 会话：服务端随机 Token + HttpOnly Cookie，7 天有效
- 存储：本地 JSON 文件与目录，无外部数据库依赖

## 部署到 Cloudflare Workers？

**结论：当前版本无法直接部署到 Cloudflare Workers。**

原因是两者运行模型不同，不是改一条命令就能解决：

| 本项目依赖 | Cloudflare Workers 的限制 |
| --- | --- |
| Python + FastAPI + Uvicorn 常驻进程 | Workers 是 V8 Isolate 上的短生命周期请求模型，不运行 Uvicorn 这类 Python ASGI 服务器 |
| 写入本地目录 `deployments/` 保存上传文件 | Workers 没有可写本地文件系统，必须用 R2 / KV 等绑定存储 |
| 本地 JSON 文件保存用户与会话 | 同上，需迁移到 KV / D1 |
| `FileResponse` 直接从磁盘读取站点文件 | 需改为从 R2 读取并通过 Response 返回 |
| PBKDF2 在请求中同步计算 | Workers 有 CPU 时间限制，高迭代哈希可能超时，建议改用 Web Crypto |

### 可行的替代方案

**方案 A：Cloudflare Containers（改动较小）**

Cloudflare Containers 可以运行 Docker 容器，能保留 Python/FastAPI 代码。但本地文件仍然不能持久化，需要把 `data/` 和 `deployments/` 换成 R2 或持久化卷，并确认容器实例的生命週期符合需求。适合想留在 Cloudflare 生态、又不想重写后端的场景。

**方案 B：普通 VPS / 云主机（最省事）**

直接在本项目目录运行：

```bash
pip install -r requirements.txt
python app.py
```

用 Nginx 反代 3000 端口并配置 HTTPS 即可。本地 JSON 与目录存储可直接使用，无需改动代码。这是目前最推荐的方式。

**方案 C：改写成 Workers 原生版本（工作量最大）**

若一定要跑在 Workers 上，需要另起一个相容实现：

- 用 Hono 等路由框架替代 FastAPI
- 上传文件写入 R2，站点元数据写入 KV 或 D1
- 会话改用签名的 Cookie 或 Durable Objects
- 密码哈希改用 Web Crypto API（PBKDF2 / Argon2 需注意 CPU 限额）

本项目目前不包含这套实现。

## 限制

- 仅支持静态站点（HTML / CSS / JS），不执行 `npm run build` 等构建流程
- 压缩包上限 50MB，解压后上限 150MB，文件数上限 800
- 单实例本地存储，不适合多副本横向扩展
- Cloudflare Workers 无法直接部署，见上一节
