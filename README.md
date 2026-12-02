# Deployly

一个「上传即部署」的静态站点托管平台：登录用户上传 ZIP 或 HTML 文件，系统自动解包并生成可直接访问的网址；访客可以在首页浏览所有人发布的项目。

公开浏览页的样式参考了 [games.rexwen.cc.cd](https://games.rexwen.cc.cd)。

## 功能

- **上传即部署**：上传 `.zip` 压缩包或单个 `.html` 文件，自动生成站点链接 `/sites/<站点ID>/`
- **公开浏览**：首页 `/` 与 `/explore` 无需登录，可查看所有人上传的项目并点进去访问
- **登录拦截**：上传和后台管理必须登录；**不提供注册**，账号只能由管理员创建
- **管理员管理**：创建/删除用户、分配角色、查看所有站点
- **权限隔离**：普通用户只能看到并删除自己的站点
- **项目简介**：上传时填写简介，展示在公开浏览页；未填写则自动生成默认描述
- **账户设置**：任何登录用户都可修改自己的密码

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
├── static/
│   ├── index.html          # 管理后台页面
│   ├── app.js / style.css  # 后台逻辑与样式
│   ├── login.html / login.js
│   └── gallery.html / gallery.css / gallery.js   # 公开浏览页
├── data/                   # 运行时数据（用户、会话），已加入 .gitignore
└── deployments/            # 上传后部署的站点文件，已加入 .gitignore
```

## 技术实现

- 后端：Python + FastAPI + Uvicorn
- 前端：原生 HTML / CSS / JavaScript，无构建步骤
- 密码：PBKDF2-HMAC-SHA256 加盐哈希
- 会话：服务端随机 Token + HttpOnly Cookie，7 天有效
- 存储：本地 JSON 文件与目录，无外部数据库依赖

## 限制

- 仅支持静态站点（HTML / CSS / JS），不执行 `npm run build` 等构建流程
- 压缩包上限 50MB，解压后上限 150MB，文件数上限 800
- 单实例本地存储，不适合多副本横向扩展
