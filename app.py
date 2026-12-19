"""Deployly — 上传即部署的静态站点托管服务（含登录、管理员、协作编辑）。"""

import hashlib
import hmac
import io
import json
import os
import re
import secrets
import shutil
import time
import uuid
import zipfile
from datetime import datetime
from html import escape as html_escape
from pathlib import Path

from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles

ROOT = Path(__file__).resolve().parent
DEPLOY_DIR = ROOT / "deployments"
STATIC_DIR = ROOT / "static"
DATA_DIR = ROOT / "data"
REGISTRY = DEPLOY_DIR / "registry.json"
USERS_FILE = DATA_DIR / "users.json"
SESSIONS_FILE = DATA_DIR / "sessions.json"
INVITES_FILE = DATA_DIR / "invites.json"
BRAND_FILE = DATA_DIR / "brand.json"
BRAND_DIR = DATA_DIR / "brand"
TOPICS_FILE = DATA_DIR / "topics.json"
SETTINGS_FILE = DATA_DIR / "settings.json"
DEFAULT_SITE_TITLE = "Deployly"

for directory in (DEPLOY_DIR, STATIC_DIR, DATA_DIR, BRAND_DIR):
    directory.mkdir(exist_ok=True)

MAX_UPLOAD_BYTES = 50 * 1024 * 1024
MAX_UNPACK_BYTES = 150 * 1024 * 1024
MAX_FILE_COUNT = 800
COOKIE_NAME = "deployly_session"

# 站点主题分类：内置主题 + 管理员自定义主题
BUILTIN_TOPICS = ("game", "tool", "blog", "portfolio", "education", "business", "other")
DEFAULT_TOPIC = "other"
TOPIC_KEY_RE = re.compile(r"^[a-z][a-z0-9_-]{0,23}$")


def load_custom_topics():
    """返回管理员自定义主题列表：[{key, label}, ...]。"""
    items = load_json(TOPICS_FILE, [])
    result = []
    seen = set()
    for item in items if isinstance(items, list) else []:
        if not isinstance(item, dict):
            continue
        key = str(item.get("key") or "").strip()
        label = str(item.get("label") or "").strip()[:20]
        if key in BUILTIN_TOPICS or key in seen or not label:
            continue
        result.append({"key": key, "label": label})
        seen.add(key)
    return result


def save_custom_topics(topics):
    save_json(TOPICS_FILE, topics)


def all_topic_keys():
    return list(BUILTIN_TOPICS) + [t["key"] for t in load_custom_topics()]


def normalize_topic(value):
    """把主题值规范到白名单，非法值回退到默认值。"""
    value = (value or "").strip()
    return value if value in all_topic_keys() else DEFAULT_TOPIC
SESSION_TTL = 7 * 24 * 3600

# 初始管理员账号：可用环境变量覆盖，首次启动时自动创建
ADMIN_USERNAME = os.environ.get("ADMIN_USERNAME", "admin")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "admin123")

app = FastAPI(title="Deployly", docs_url=None, redoc_url=None)


# ---------------------------------------------------------------------------
# JSON 存储
# ---------------------------------------------------------------------------
def load_json(path, default):
    if not path.exists():
        return default
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        return data if isinstance(data, (list, dict)) else default
    except Exception:
        return default


def save_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def load_registry():
    return load_json(REGISTRY, [])


def save_registry(entries):
    save_json(REGISTRY, entries)


def load_invites():
    return load_json(INVITES_FILE, [])


def save_invites(invites):
    save_json(INVITES_FILE, invites)


def load_brand():
    """网站品牌设定：标题与 Logo。"""
    cfg = load_json(BRAND_FILE, {}) or {}
    return {
        "site_title": str(cfg.get("site_title") or DEFAULT_SITE_TITLE).strip()[:40] or DEFAULT_SITE_TITLE,
        "logo": str(cfg.get("logo") or "").strip(),
    }


def save_brand(cfg):
    save_json(BRAND_FILE, cfg)


def brand_public():
    """返回给前端的公开品牌信息（含带版本号的 Logo URL）。"""
    cfg = load_brand()
    logo_name = cfg["logo"]
    logo_url = ""
    if logo_name and (BRAND_DIR / logo_name).is_file():
        version = hashlib.md5((BRAND_DIR / logo_name).read_bytes()).hexdigest()[:10]
        logo_url = f"/api/brand/logo?v={version}"
    return {"site_title": cfg["site_title"], "logo_url": logo_url, "has_logo": bool(logo_url)}


def load_settings():
    """站点设置：allow_registration 默认为关闭。"""
    cfg = load_json(SETTINGS_FILE, {}) or {}
    return {"allow_registration": bool(cfg.get("allow_registration", False))}


def save_settings(cfg):
    save_json(SETTINGS_FILE, cfg)


# ---------------------------------------------------------------------------
# 密码与会话
# ---------------------------------------------------------------------------
def hash_password(password, salt=None):
    salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), bytes.fromhex(salt), 120000
    ).hex()
    return salt, digest


def verify_password(password, salt, digest):
    _, candidate = hash_password(password, salt)
    return hmac.compare_digest(candidate, digest)


def init_auth():
    """首次启动时创建管理员，并给历史站点补上归属。"""
    users = load_json(USERS_FILE, [])
    if not any(u["username"] == ADMIN_USERNAME for u in users):
        salt, digest = hash_password(ADMIN_PASSWORD)
        users.append(
            {
                "username": ADMIN_USERNAME,
                "role": "admin",
                "salt": salt,
                "password_hash": digest,
                "created_at": datetime.now().isoformat(timespec="seconds"),
                "banned": False,
            }
        )
        save_json(USERS_FILE, users)

    # 向后兼容：历史用户补上 banned 字段
    if any("banned" not in u for u in users):
        for u in users:
            u.setdefault("banned", False)
        save_json(USERS_FILE, users)

    entries = load_registry()
    changed = False
    for entry in entries:
        if not entry.get("owner"):
            entry["owner"] = ADMIN_USERNAME
            changed = True
        if "collaborators" not in entry:
            entry["collaborators"] = []
            changed = True
    if changed:
        save_registry(entries)


def get_current_user(request: Request):
    token = request.cookies.get(COOKIE_NAME)
    if not token:
        return None
    sessions = load_json(SESSIONS_FILE, {})
    info = sessions.get(token)
    if not info:
        return None
    if time.time() - info.get("ts", 0) > SESSION_TTL:
        sessions.pop(token, None)
        save_json(SESSIONS_FILE, sessions)
        return None
    users = load_json(USERS_FILE, [])
    user = next((u for u in users if u["username"] == info.get("username")), None)
    if not user:
        return None
    if user.get("banned"):
        # 账号被封，立即让会话失效
        sessions.pop(token, None)
        save_json(SESSIONS_FILE, sessions)
        return None
    return {"username": user["username"], "role": user["role"]}


def require_user(request: Request):
    user = get_current_user(request)
    if not user:
        raise HTTPException(401, "请先登录")
    return user


def require_admin(request: Request):
    user = require_user(request)
    if user["role"] != "admin":
        raise HTTPException(403, "需要管理员权限")
    return user


def site_permission(entry, user):
    """返回用户对站点的权限：admin / owner / edit / None。"""
    if user["role"] == "admin":
        return "admin"
    if entry.get("owner") == user["username"]:
        return "owner"
    if user["username"] in (entry.get("collaborators") or []):
        return "edit"
    return None


def personal_permission(entry, user):
    """个人工作台视角：只有所有者 / 协作者可见，管理员不特判。"""
    if entry.get("owner") == user["username"]:
        return "owner"
    if user["username"] in (entry.get("collaborators") or []):
        return "edit"
    return None


def get_editable_site(site_id, user):
    entry = next((e for e in load_registry() if e.get("id") == site_id), None)
    if not entry:
        raise HTTPException(404, "站点不存在")
    if not site_permission(entry, user):
        raise HTTPException(403, "无权操作此站点")
    return entry


def get_owned_site(site_id, user):
    entry = next((e for e in load_registry() if e.get("id") == site_id), None)
    if not entry:
        raise HTTPException(404, "站点不存在")
    if user["role"] != "admin" and entry.get("owner") != user["username"]:
        raise HTTPException(403, "只有站点所有者可以管理协作者")
    return entry


init_auth()


# ---------------------------------------------------------------------------
# 登录 / 账户
# ---------------------------------------------------------------------------
@app.post("/api/login")
def login(username: str = Form(...), password: str = Form(...)):
    users = load_json(USERS_FILE, [])
    user = next((u for u in users if u["username"] == username.strip()), None)
    if not user or not verify_password(password, user["salt"], user["password_hash"]):
        raise HTTPException(401, "用户名或密码错误")
    if user.get("banned"):
        # 403 + 特定标记，便于前端显示「已被封号」提示
        raise HTTPException(403, "账号已被封号，请联系管理员")

    token = secrets.token_urlsafe(32)
    sessions = load_json(SESSIONS_FILE, {})
    sessions[token] = {"username": user["username"], "ts": time.time()}
    save_json(SESSIONS_FILE, sessions)

    response = JSONResponse({"username": user["username"], "role": user["role"]})
    response.set_cookie(
        COOKIE_NAME,
        token,
        httponly=True,
        samesite="lax",
        max_age=SESSION_TTL,
        path="/",
    )
    return response


@app.post("/api/logout")
def logout(request: Request):
    token = request.cookies.get(COOKIE_NAME)
    sessions = load_json(SESSIONS_FILE, {})
    if token:
        sessions.pop(token, None)
    save_json(SESSIONS_FILE, sessions)
    response = JSONResponse({"ok": True})
    response.delete_cookie(COOKIE_NAME, path="/")
    return response


@app.get("/api/me")
def me(request: Request):
    user = get_current_user(request)
    if not user:
        raise HTTPException(401, "未登录")
    return user


@app.post("/api/change-password")
def change_password(
    old_password: str = Form(...),
    new_password: str = Form(...),
    user=Depends(require_user),
):
    if len(new_password) < 6:
        raise HTTPException(400, "新密码至少 6 位")
    users = load_json(USERS_FILE, [])
    target = next((u for u in users if u["username"] == user["username"]), None)
    if not target or not verify_password(
        old_password, target["salt"], target["password_hash"]
    ):
        raise HTTPException(400, "当前密码错误")
    salt, digest = hash_password(new_password)
    target["salt"] = salt
    target["password_hash"] = digest
    save_json(USERS_FILE, users)
    return {"ok": True}


# ---------------------------------------------------------------------------
# 管理员：用户管理
# ---------------------------------------------------------------------------
# 网站品牌设定
# ---------------------------------------------------------------------------
ALLOWED_LOGO_EXTS = {"png", "jpg", "jpeg", "gif", "webp", "svg"}
MAX_LOGO_BYTES = 2 * 1024 * 1024


@app.get("/api/brand")
def get_brand():
    return brand_public()


@app.put("/api/brand")
def update_brand_title(site_title: str = Form(""), admin=Depends(require_admin)):
    cfg = load_brand()
    title = (site_title or "").strip()[:40]
    if not title:
        raise HTTPException(400, "站点标题不能为空")
    cfg["site_title"] = title
    save_brand(cfg)
    return brand_public()


@app.post("/api/brand/logo")
async def upload_brand_logo(logo: UploadFile = File(...), admin=Depends(require_admin)):
    filename = logo.filename or ""
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext not in ALLOWED_LOGO_EXTS:
        raise HTTPException(400, "仅支持 png / jpg / jpeg / gif / webp / svg 图片")
    content = await logo.read(MAX_LOGO_BYTES + 1)
    if len(content) > MAX_LOGO_BYTES:
        raise HTTPException(400, "Logo 图片不能超过 2MB")
    if not content:
        raise HTTPException(400, "图片内容为空")
    # 删除旧 Logo（任意扩展名），保留单一当前 Logo
    for old in BRAND_DIR.glob("logo.*"):
        old.unlink(missing_ok=True)
    target = BRAND_DIR / f"logo.{ext}"
    target.write_bytes(content)
    cfg = load_brand()
    cfg["logo"] = target.name
    save_brand(cfg)
    return brand_public()


@app.delete("/api/brand/logo")
def remove_brand_logo(admin=Depends(require_admin)):
    for old in BRAND_DIR.glob("logo.*"):
        old.unlink(missing_ok=True)
    cfg = load_brand()
    cfg["logo"] = ""
    save_brand(cfg)
    return brand_public()


@app.get("/api/brand/logo")
def serve_brand_logo():
    cfg = load_brand()
    name = cfg["logo"]
    if not name or not re.fullmatch(r"logo\.[A-Za-z0-9]+", name):
        raise HTTPException(404, "未设置 Logo")
    target = BRAND_DIR / name
    if not target.is_file():
        raise HTTPException(404, "Logo 不存在")
    media = {
        "png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg",
        "gif": "image/gif", "webp": "image/webp", "svg": "image/svg+xml",
    }.get(name.rsplit(".", 1)[-1].lower(), "application/octet-stream")
    return FileResponse(target, media_type=media)


# ---------------------------------------------------------------------------
# 站点主题分类管理
# ---------------------------------------------------------------------------
def topics_public():
    """返回全部主题：内置（由前端 i18n 翻译）+ 管理员自定义（带 label）。"""
    result = [
        {"key": key, "label": "", "builtin": True}
        for key in BUILTIN_TOPICS
    ]
    result.extend({"key": t["key"], "label": t["label"], "builtin": False}
                  for t in load_custom_topics())
    counts = {}
    for entry in load_registry():
        key = normalize_topic(entry.get("topic"))
        counts[key] = counts.get(key, 0) + 1
    for item in result:
        item["count"] = counts.get(item["key"], 0)
    return result


@app.get("/api/topics")
def list_topics():
    return topics_public()


@app.post("/api/topics")
def add_topic(key: str = Form(""), label: str = Form(""), admin=Depends(require_admin)):
    key = (key or "").strip().lower()
    label = (label or "").strip()[:20]
    if not TOPIC_KEY_RE.fullmatch(key):
        raise HTTPException(400, "主题标识只能包含小写字母、数字、下划线或连字符，且以字母开头（最长 24 位）")
    if key in BUILTIN_TOPICS:
        raise HTTPException(400, "该主题已存在（内置主题）")
    if not label:
        raise HTTPException(400, "主题名称不能为空")
    topics = load_custom_topics()
    if any(t["key"] == key for t in topics):
        raise HTTPException(400, "该主题已存在")
    if any(t["label"] == label for t in topics):
        raise HTTPException(400, "主题名称已存在")
    topics.append({"key": key, "label": label})
    save_custom_topics(topics)
    return topics_public()


@app.delete("/api/topics/{key}")
def delete_topic(key: str, admin=Depends(require_admin)):
    if key in BUILTIN_TOPICS or key == DEFAULT_TOPIC:
        raise HTTPException(400, "内置主题不可删除")
    topics = load_custom_topics()
    if not any(t["key"] == key for t in topics):
        raise HTTPException(404, "主题不存在")
    save_custom_topics([t for t in topics if t["key"] != key])
    # 使用该主题的站点回退到默认主题
    entries = load_registry()
    changed = False
    for entry in entries:
        if entry.get("topic") == key:
            entry["topic"] = DEFAULT_TOPIC
            changed = True
    if changed:
        save_registry(entries)
    return topics_public()


@app.get("/api/users")
def list_users(admin=Depends(require_admin)):
    users = load_json(USERS_FILE, [])
    return [
        {
            "username": u["username"],
            "role": u["role"],
            "created_at": u.get("created_at", ""),
            "banned": bool(u.get("banned", False)),
        }
        for u in users
    ]


@app.get("/api/invitable-users")
def invitable_users(user=Depends(require_user)):
    """所有登录用户都能看到可邀请的账号列表（不含敏感信息）。"""
    return [
        {"username": u["username"]}
        for u in load_json(USERS_FILE, [])
        if u["username"] != user["username"]
    ]


@app.post("/api/users")
def create_user(
    username: str = Form(...),
    password: str = Form(...),
    role: str = Form("user"),
    admin=Depends(require_admin),
):
    username = username.strip()
    if not 1 <= len(username) <= 32:
        raise HTTPException(400, "用户名长度需在 1-32 位之间")
    if len(password) < 6:
        raise HTTPException(400, "密码至少 6 位")
    if role not in ("user", "admin"):
        raise HTTPException(400, "角色无效")

    users = load_json(USERS_FILE, [])
    if any(u["username"] == username for u in users):
        raise HTTPException(400, "用户名已存在")

    salt, digest = hash_password(password)
    users.append(
        {
            "username": username,
            "role": role,
            "salt": salt,
            "password_hash": digest,
            "created_at": datetime.now().isoformat(timespec="seconds"),
            "banned": False,
        }
    )
    save_json(USERS_FILE, users)
    return {"username": username, "role": role}


# ---------------------------------------------------------------------------
# 自行注册（开关由管理员控制）
# ---------------------------------------------------------------------------
@app.get("/api/settings")
def get_settings():
    """公开设置：登录页据此判断是否显示注册入口。"""
    return load_settings()


@app.put("/api/settings/registration")
def set_registration(
    allow_registration: bool = Form(...),
    admin=Depends(require_admin),
):
    """管理员开启/关闭自行注册。"""
    cfg = load_settings()
    cfg["allow_registration"] = bool(allow_registration)
    save_settings(cfg)
    return cfg


@app.post("/api/register")
def register(username: str = Form(...), password: str = Form(...)):
    """自行注册：仅在开关打开时可用，新账号固定为普通用户。"""
    if not load_settings()["allow_registration"]:
        raise HTTPException(403, "当前未开放自行注册")

    username = username.strip()
    if not 1 <= len(username) <= 32:
        raise HTTPException(400, "用户名长度需在 1-32 位之间")
    if len(password) < 6:
        raise HTTPException(400, "密码至少 6 位")

    users = load_json(USERS_FILE, [])
    if any(u["username"] == username for u in users):
        raise HTTPException(400, "用户名已存在")

    salt, digest = hash_password(password)
    users.append(
        {
            "username": username,
            "role": "user",
            "salt": salt,
            "password_hash": digest,
            "created_at": datetime.now().isoformat(timespec="seconds"),
            "banned": False,
        }
    )
    save_json(USERS_FILE, users)
    return {"username": username, "role": "user"}


@app.put("/api/users/{username}")
def rename_user(
    username: str,
    new_username: str = Form(...),
    admin=Depends(require_admin),
):
    """管理员修改用户名，并同步会话、站点归属/协作与邀请中的引用。"""
    new_username = new_username.strip()
    if not 1 <= len(new_username) <= 32:
        raise HTTPException(400, "用户名长度需在 1-32 位之间")
    if new_username == username:
        return {"ok": True, "username": username, "unchanged": True}

    users = load_json(USERS_FILE, [])
    target = next((u for u in users if u["username"] == username), None)
    if not target:
        raise HTTPException(404, "用户不存在")
    if any(u["username"] == new_username for u in users):
        raise HTTPException(400, "用户名已存在")

    # 1) 用户表改名（保留原密码哈希与角色）
    target["username"] = new_username
    save_json(USERS_FILE, users)

    # 2) 同步所有该用户的会话，避免改名后自己或他人被登出
    sessions = load_json(SESSIONS_FILE, {})
    for info in sessions.values():
        if info.get("username") == username:
            info["username"] = new_username
    save_json(SESSIONS_FILE, sessions)

    # 3) 同步站点的拥有者与协作者引用
    entries = load_registry()
    changed = False
    for entry in entries:
        if entry.get("owner") == username:
            entry["owner"] = new_username
            changed = True
        collabs = entry.get("collaborators") or []
        if username in collabs:
            entry["collaborators"] = [new_username if c == username else c for c in collabs]
            changed = True
    if changed:
        save_registry(entries)

    # 4) 同步邀请的发出者 / 接收者引用
    invites = load_invites()
    invite_changed = False
    for invite in invites:
        if invite.get("to") == username:
            invite["to"] = new_username
            invite_changed = True
        if invite.get("from") == username:
            invite["from"] = new_username
            invite_changed = True
    if invite_changed:
        save_invites(invites)

    return {"ok": True, "username": new_username}


@app.put("/api/users/{username}/role")
def update_user_role(
    username: str,
    role: str = Form(...),
    admin=Depends(require_admin),
):
    """管理员修改用户身份（普通用户 / 管理员），保护最后一个管理员不被降级。"""
    if role not in ("user", "admin"):
        raise HTTPException(400, "角色无效")

    users = load_json(USERS_FILE, [])
    target = next((u for u in users if u["username"] == username), None)
    if not target:
        raise HTTPException(404, "用户不存在")

    # 降级管理员时，必须保证至少还剩一个管理员
    if target["role"] == "admin" and role == "user":
        admin_count = sum(1 for u in users if u["role"] == "admin")
        if admin_count <= 1:
            raise HTTPException(400, "不能降级最后一个管理员")

    if target["role"] == role:
        return {"ok": True, "username": username, "role": role, "unchanged": True}

    target["role"] = role
    save_json(USERS_FILE, users)
    return {"ok": True, "username": username, "role": role}


@app.put("/api/users/{username}/ban")
def ban_user(
    username: str,
    banned: bool = Form(...),
    admin=Depends(require_admin),
):
    """管理员封号/解封。封号时清除该用户所有会话，立即下线。"""
    if username == admin["username"]:
        raise HTTPException(400, "不能封号当前登录的账号")

    users = load_json(USERS_FILE, [])
    target = next((u for u in users if u["username"] == username), None)
    if not target:
        raise HTTPException(404, "用户不存在")

    # 封号管理员时，必须保证至少还剩一个可用管理员
    if banned and target["role"] == "admin":
        active_admins = sum(
            1 for u in users
            if u["role"] == "admin" and not u.get("banned", False)
        )
        if active_admins <= 1:
            raise HTTPException(400, "不能封号最后一个可用的管理员")

    if bool(target.get("banned", False)) == banned:
        return {"ok": True, "username": username, "banned": banned, "unchanged": True}

    target["banned"] = banned
    save_json(USERS_FILE, users)

    # 封号时清除该用户的所有会话，使其立即下线
    if banned:
        sessions = load_json(SESSIONS_FILE, {})
        for token, info in list(sessions.items()):
            if info.get("username") == username:
                sessions.pop(token, None)
        save_json(SESSIONS_FILE, sessions)

    return {"ok": True, "username": username, "banned": banned}


@app.delete("/api/users/{username}")
def delete_user(username: str, admin=Depends(require_admin)):
    if username == admin["username"]:
        raise HTTPException(400, "不能删除当前登录的账号")
    users = load_json(USERS_FILE, [])
    target = next((u for u in users if u["username"] == username), None)
    if not target:
        raise HTTPException(404, "用户不存在")
    if target["role"] == "admin" and sum(
        1 for u in users if u["role"] == "admin"
    ) <= 1:
        raise HTTPException(400, "不能删除最后一个管理员")

    save_json(USERS_FILE, [u for u in users if u["username"] != username])
    sessions = load_json(SESSIONS_FILE, {})
    for token, info in list(sessions.items()):
        if info.get("username") == username:
            sessions.pop(token, None)
    save_json(SESSIONS_FILE, sessions)

    # 清理该用户的邀请与协作关系
    entries = load_registry()
    changed = False
    for entry in entries:
        collabs = entry.get("collaborators") or []
        if username in collabs:
            entry["collaborators"] = [c for c in collabs if c != username]
            changed = True
    if changed:
        save_registry(entries)
    invites = [i for i in load_invites() if i["to"] != username and i["from"] != username]
    save_invites(invites)
    return {"ok": True}


# ---------------------------------------------------------------------------
# 工具函数
# ---------------------------------------------------------------------------
def safe_rel(name: str) -> str:
    name = (name or "").replace("\\", "/")
    parts = []
    for part in name.split("/"):
        if part in ("", ".", "..") or "\x00" in part:
            continue
        parts.append(part)
    return "/".join(parts)


def is_ignored(rel: str) -> bool:
    low = rel.lower()
    return (
        low.startswith("__macosx/")
        or low.endswith("/.ds_store")
        or low == ".ds_store"
        or "/thumbs.db" in low
    )


def find_site_root(base: Path) -> Path:
    if (base / "index.html").exists():
        return base
    candidates = []
    for child in base.iterdir():
        if child.is_dir() and not child.name.startswith("."):
            if (child / "index.html").exists():
                candidates.append(child)
    return candidates[0] if len(candidates) == 1 else base


def count_files(base: Path):
    files = [p for p in base.rglob("*") if p.is_file()]
    return len(files), sum(p.stat().st_size for p in files)


def write_site_files(payload: bytes, filename: str, target: Path):
    """把上传内容写入 target，返回 (文件数, 总大小, 根目录, 是否有首页)。"""
    target.mkdir(parents=True, exist_ok=True)
    try:
        if filename.lower().endswith(".zip"):
            with zipfile.ZipFile(io.BytesIO(payload)) as zf:
                members = [m for m in zf.infolist() if not m.is_dir()]
                if len(members) > MAX_FILE_COUNT:
                    raise HTTPException(413, f"文件数量过多（上限 {MAX_FILE_COUNT}）")
                if sum(m.file_size for m in members) > MAX_UNPACK_BYTES:
                    raise HTTPException(413, "解压后内容过大（上限 150MB）")
                written = 0
                for member in members:
                    rel = safe_rel(member.filename)
                    if not rel or is_ignored(rel):
                        continue
                    out = target / rel
                    out.parent.mkdir(parents=True, exist_ok=True)
                    with zf.open(member) as src, open(out, "wb") as dst:
                        shutil.copyfileobj(src, dst)
                    written += 1
                if written == 0:
                    raise HTTPException(400, "压缩包内没有可用文件")
        else:
            single = filename.lower().endswith((".html", ".htm"))
            rel = safe_rel(filename) or "index.html"
            if single and "/" not in rel:
                rel = "index.html"
            out = target / rel
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_bytes(payload)
    except zipfile.BadZipFile:
        raise HTTPException(400, "无法识别的 zip 文件")
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(400, f"处理文件失败：{exc}")

    root = find_site_root(target)
    rel_root = str(root.relative_to(target)) if root != target else ""
    file_count, total_size = count_files(target)
    return file_count, total_size, rel_root, (root / "index.html").exists()


# ---------------------------------------------------------------------------
# 站点 API（需登录）
# ---------------------------------------------------------------------------
@app.post("/api/upload")
async def upload(
    request: Request,
    file: UploadFile = File(...),
    name: str = Form(""),
    description: str = Form(""),
    topic: str = Form(""),
    user=Depends(require_user),
):
    payload = await file.read()
    if not payload:
        raise HTTPException(400, "文件为空")
    if len(payload) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, "文件过大，压缩包最大 50MB")

    site_id = uuid.uuid4().hex[:10]
    target = DEPLOY_DIR / site_id
    try:
        file_count, total_size, rel_root, has_index = write_site_files(
            payload, file.filename or "index.html", target
        )
    except HTTPException:
        shutil.rmtree(target, ignore_errors=True)
        raise

    entry = {
        "id": site_id,
        "name": (name or "").strip() or Path(file.filename or "").stem or "未命名站点",
        "description": (description or "").strip(),
        "owner": user["username"],
        "collaborators": [],
        "created_at": datetime.now().isoformat(timespec="seconds"),
        "updated_at": "",
        "file_count": file_count,
        "size": total_size,
        "root": rel_root,
        "has_index": has_index,
        "source": file.filename or "index.html",
        "topic": normalize_topic(topic),
    }
    entries = load_registry()
    entries.insert(0, entry)
    save_registry(entries)
    return entry


@app.get("/api/sites")
def list_sites(user=Depends(require_user)):
    """个人工作台：只看自己拥有或协作的站点（管理员也一样）。"""
    result = []
    for entry in load_registry():
        permission = personal_permission(entry, user)
        if not permission:
            continue
        item = dict(entry)
        item.setdefault("topic", DEFAULT_TOPIC)
        item["topic"] = normalize_topic(item.get("topic"))
        item["permission"] = permission
        item["can_manage"] = permission == "owner"
        result.append(item)
    return result


@app.get("/api/admin/sites")
def admin_list_sites(user=Depends(require_admin)):
    """管理后台：管理员查看全站所有站点。"""
    result = []
    for entry in load_registry():
        item = dict(entry)
        item["topic"] = normalize_topic(item.get("topic"))
        item["permission"] = "admin"
        item["can_manage"] = True
        result.append(item)
    return result


@app.post("/api/admin/sites/{site_id}/pin")
def toggle_pin_site(site_id: str, user=Depends(require_admin)):
    """管理员置顶 / 取消置顶站点（切换状态）。"""
    entries = load_registry()
    entry = next((e for e in entries if e.get("id") == site_id), None)
    if not entry:
        raise HTTPException(404, "站点不存在")
    entry["pinned"] = not bool(entry.get("pinned", False))
    save_registry(entries)
    return {"ok": True, "pinned": entry["pinned"]}


@app.post("/api/sites/{site_id}/update")
async def update_site(
    site_id: str,
    request: Request,
    file: UploadFile = File(None),
    name: str = Form(""),
    description: str = Form(""),
    topic: str = Form("__keep__"),
    user=Depends(require_user),
):
    """所有者或协作者更新站点文件与信息。"""
    entry = get_editable_site(site_id, user)
    entries = load_registry()

    if name.strip():
        entry["name"] = name.strip()[:40]
    if description.strip() or description == "":
        entry["description"] = description.strip()[:120]
    if topic != "__keep__":
        entry["topic"] = normalize_topic(topic)

    if file is not None:
        payload = await file.read()
        if not payload:
            raise HTTPException(400, "文件为空")
        if len(payload) > MAX_UPLOAD_BYTES:
            raise HTTPException(413, "文件过大，压缩包最大 50MB")
        target = DEPLOY_DIR / site_id
        tmp = DEPLOY_DIR / (site_id + "_tmp")
        shutil.rmtree(tmp, ignore_errors=True)
        try:
            file_count, total_size, rel_root, has_index = write_site_files(
                payload, file.filename or "index.html", tmp
            )
            shutil.rmtree(target, ignore_errors=True)
            tmp.rename(target)
            entry.update(
                {
                    "file_count": file_count,
                    "size": total_size,
                    "root": rel_root,
                    "has_index": has_index,
                    "source": file.filename or "index.html",
                }
            )
        except HTTPException:
            shutil.rmtree(tmp, ignore_errors=True)
            raise

    entry["updated_at"] = datetime.now().isoformat(timespec="seconds")
    for i, item in enumerate(entries):
        if item.get("id") == site_id:
            entries[i] = entry
            break
    save_registry(entries)
    return entry


@app.delete("/api/sites/{site_id}")
def delete_site(site_id: str, user=Depends(require_user)):
    entry = get_owned_site(site_id, user)
    shutil.rmtree(DEPLOY_DIR / site_id, ignore_errors=True)
    save_registry([e for e in load_registry() if e.get("id") != site_id])
    save_invites([i for i in load_invites() if i["site_id"] != site_id])
    return {"ok": True}


# ---------------------------------------------------------------------------
# 在线文件管理：列出 / 读取 / 保存 / 新建 / 删除
# ---------------------------------------------------------------------------
TEXT_EXTENSIONS = {
    ".html", ".htm", ".css", ".js", ".mjs", ".json", ".xml", ".svg", ".txt",
    ".md", ".csv", ".yml", ".yaml", ".toml", ".ini", ".py", ".php", ".sh",
    ".bat", ".sql", ".conf", ".env", ".gitignore", ".map", ".jsx", ".ts",
    ".tsx", ".vue", ".svelte", ".coffee",
}
MAX_FILE_EDIT_BYTES = 5 * 1024 * 1024  # 可在线编辑的单文件上限 5MB


def site_file_root(entry):
    """站点文件根目录（含 root 子目录），并做存在性校验。"""
    base = DEPLOY_DIR / entry["id"] / entry.get("root", "")
    if not base.exists():
        raise HTTPException(404, "站点文件已丢失")
    return base


def resolve_member(base: Path, rel: str) -> Path:
    """把相对路径解析为 base 内的绝对路径，阻止路径穿越。"""
    rel = safe_rel(rel)
    if not rel:
        raise HTTPException(400, "无效的文件路径")
    target = (base / rel).resolve()
    base_resolved = base.resolve()
    if target != base_resolved and base_resolved not in target.parents:
        raise HTTPException(400, "路径超出站点范围")
    return target


def refresh_site_stats(site_id: str):
    """文件变动后重算站点统计与首页标记。"""
    entries = load_registry()
    entry = next((e for e in entries if e.get("id") == site_id), None)
    if not entry:
        return
    base = DEPLOY_DIR / site_id
    file_count, total_size = count_files(base)
    root = find_site_root(base)
    entry["file_count"] = file_count
    entry["size"] = total_size
    entry["root"] = str(root.relative_to(base)) if root != base else ""
    entry["has_index"] = (root / "index.html").exists()
    entry["updated_at"] = datetime.now().isoformat(timespec="seconds")
    for i, item in enumerate(entries):
        if item.get("id") == site_id:
            entries[i] = entry
            break
    save_registry(entries)


def is_text_file(path: Path) -> bool:
    name = path.name.lower()
    return any(name.endswith(ext) for ext in TEXT_EXTENSIONS) or name in {"dockerfile", "readme", "makefile"}


@app.get("/api/sites/{site_id}/files")
def list_site_files(site_id: str, user=Depends(require_user)):
    """列出站点内的所有文件（相对路径、大小、是否可在线编辑）。"""
    entry = get_editable_site(site_id, user)
    base = site_file_root(entry)
    files = []
    for p in sorted(base.rglob("*"), key=lambda x: str(x.relative_to(base)).lower()):
        if not p.is_file():
            continue
        rel = str(p.relative_to(base)).replace("\\", "/")
        files.append({
            "path": rel,
            "name": p.name,
            "size": p.stat().st_size,
            "editable": is_text_file(p) and p.stat().st_size <= MAX_FILE_EDIT_BYTES,
        })
    return files


@app.get("/api/sites/{site_id}/files/content")
def read_site_file(site_id: str, path: str = "", user=Depends(require_user)):
    """读取单个文本文件内容。"""
    entry = get_editable_site(site_id, user)
    base = site_file_root(entry)
    target = resolve_member(base, path)
    if not target.is_file():
        raise HTTPException(404, "文件不存在")
    if not is_text_file(target):
        raise HTTPException(415, "此文件类型不支持在线编辑，请下载后修改")
    if target.stat().st_size > MAX_FILE_EDIT_BYTES:
        raise HTTPException(413, "文件过大，无法在线编辑（上限 5MB）")
    try:
        content = target.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        raise HTTPException(415, "文件不是有效的 UTF-8 文本，无法在线编辑")
    return {"path": path, "content": content}


@app.put("/api/sites/{site_id}/files/content")
async def write_site_file(
    site_id: str,
    request: Request,
    user=Depends(require_user),
):
    """新建或保存文件内容。body: { path, content }。"""
    entry = get_editable_site(site_id, user)
    base = site_file_root(entry)
    data = await request.json()
    path = data.get("path", "")
    content = data.get("content", "")
    if not isinstance(path, str) or not isinstance(content, str):
        raise HTTPException(400, "参数格式错误")
    target = resolve_member(base, path)
    if not is_text_file(target):
        raise HTTPException(415, "仅支持编辑文本类文件")
    raw = content.encode("utf-8")
    if len(raw) > MAX_FILE_EDIT_BYTES:
        raise HTTPException(413, "文件内容过大（上限 5MB）")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(raw)
    refresh_site_stats(site_id)
    return {"ok": True, "path": path}


@app.delete("/api/sites/{site_id}/files/content")
def delete_site_file(site_id: str, path: str = "", user=Depends(require_user)):
    """删除站点内的单个文件。"""
    entry = get_editable_site(site_id, user)
    base = site_file_root(entry)
    target = resolve_member(base, path)
    if not target.is_file():
        raise HTTPException(404, "文件不存在")
    if target == (base / "index.html").resolve():
        raise HTTPException(400, "不能直接删除首页 index.html，请先上传新的首页")
    target.unlink()
    refresh_site_stats(site_id)
    return {"ok": True}


# ---------------------------------------------------------------------------
# 协作：邀请 / 接受 / 拒绝 / 管理
# ---------------------------------------------------------------------------
@app.post("/api/sites/{site_id}/invite")
def invite_collaborator(
    site_id: str, username: str = Form(...), user=Depends(require_user)
):
    entry = get_owned_site(site_id, user)
    username = username.strip()
    users = load_json(USERS_FILE, [])
    if not any(u["username"] == username for u in users):
        raise HTTPException(404, "用户不存在")
    if username == entry.get("owner"):
        raise HTTPException(400, "站点所有者无需邀请")
    collaborators = entry.get("collaborators") or []
    if username in collaborators:
        raise HTTPException(400, "该用户已经是协作者")
    invites = load_invites()
    if any(i["site_id"] == site_id and i["to"] == username for i in invites):
        raise HTTPException(400, "邀请已发送，等待对方接受")
    invites.append(
        {
            "id": uuid.uuid4().hex[:12],
            "site_id": site_id,
            "site_name": entry.get("name", "未命名站点"),
            "from": user["username"],
            "to": username,
            "created_at": datetime.now().isoformat(timespec="seconds"),
        }
    )
    save_invites(invites)
    return {"ok": True}


@app.get("/api/invites")
def list_invites(user=Depends(require_user)):
    registry = {e["id"]: e for e in load_registry()}
    result = []
    for invite in load_invites():
        if invite["to"] != user["username"]:
            continue
        entry = registry.get(invite["site_id"])
        if not entry:
            continue
        result.append(
            {
                "id": invite["id"],
                "site_id": invite["site_id"],
                "site_name": entry.get("name", "未命名站点"),
                "from": invite.get("from", ""),
                "created_at": invite.get("created_at", ""),
            }
        )
    return result


def _resolve_invite(invite_id, user):
    invite = next((i for i in load_invites() if i["id"] == invite_id), None)
    if not invite:
        raise HTTPException(404, "邀请不存在")
    if invite["to"] != user["username"]:
        raise HTTPException(403, "无权处理此邀请")
    return invite


@app.post("/api/invites/{invite_id}/accept")
def accept_invite(invite_id: str, user=Depends(require_user)):
    invite = _resolve_invite(invite_id, user)
    entries = load_registry()
    for entry in entries:
        if entry.get("id") == invite["site_id"]:
            collaborators = entry.get("collaborators") or []
            if user["username"] not in collaborators:
                collaborators.append(user["username"])
                entry["collaborators"] = collaborators
            break
    save_registry(entries)
    save_invites([i for i in load_invites() if i["id"] != invite_id])
    return {"ok": True, "site_id": invite["site_id"]}


@app.post("/api/invites/{invite_id}/decline")
def decline_invite(invite_id: str, user=Depends(require_user)):
    _resolve_invite(invite_id, user)
    save_invites([i for i in load_invites() if i["id"] != invite_id])
    return {"ok": True}


@app.get("/api/sites/{site_id}/collaborators")
def list_collaborators(site_id: str, user=Depends(require_user)):
    entry = get_editable_site(site_id, user)
    return {
        "owner": entry.get("owner", ""),
        "collaborators": entry.get("collaborators") or [],
    }


@app.delete("/api/sites/{site_id}/collaborators/{username}")
def remove_collaborator(site_id: str, username: str, user=Depends(require_user)):
    entry = get_owned_site(site_id, user)
    collaborators = entry.get("collaborators") or []
    if username not in collaborators:
        raise HTTPException(404, "该用户不是协作者")
    entries = load_registry()
    for item in entries:
        if item.get("id") == site_id:
            item["collaborators"] = [c for c in collaborators if c != username]
            break
    save_registry(entries)
    return {"ok": True}


# ---------------------------------------------------------------------------
# 部署站点公开访问（上传需要登录，网站本身公开可访问）
# ---------------------------------------------------------------------------
@app.get("/sites/{site_id}")
def site_root_redirect(site_id: str):
    return RedirectResponse(f"/sites/{site_id}/", status_code=307)


@app.get("/sites/{site_id}/{path:path}")
def serve_site(site_id: str, path: str = ""):
    entry = next((e for e in load_registry() if e.get("id") == site_id), None)
    if not entry:
        raise HTTPException(404, "站点不存在")

    base = DEPLOY_DIR / site_id / entry.get("root", "")
    if not base.exists():
        raise HTTPException(404, "站点文件已丢失")

    rel = safe_rel(path)
    if not rel or rel.endswith("/"):
        rel = (rel + "index.html") if rel else "index.html"

    target = base / rel
    if not target.is_file():
        if (base / "index.html").exists() and "." not in rel.split("/")[-1]:
            target = base / "index.html"
        else:
            raise HTTPException(404, "文件不存在")

    return FileResponse(target)


# ---------------------------------------------------------------------------
# 公开浏览接口（无需登录）
# ---------------------------------------------------------------------------
@app.get("/api/public/sites")
def public_sites(q: str = "", topic: str = ""):
    result = []
    for entry in load_registry():
        description = (entry.get("description") or "").strip()
        if not description:
            description = (
                f"由 {entry.get('owner', '匿名')} 上传的网页项目 · "
                f"{entry.get('file_count', 0)} 个文件"
            )
        result.append(
            {
                "id": entry.get("id", ""),
                "name": entry.get("name", "未命名项目"),
                "description": description,
                "owner": entry.get("owner", ""),
                "created_at": entry.get("created_at", ""),
                "pinned": bool(entry.get("pinned", False)),
                "has_index": (DEPLOY_DIR / entry.get("id", "") / "index.html").is_file(),
                "topic": normalize_topic(entry.get("topic")),
            }
        )
    # 主题筛选（内置与自定义主题均可筛选）
    topic_key = (topic or "").strip()
    if topic_key in all_topic_keys():
        result = [s for s in result if s["topic"] == topic_key]
    # 搜索：名称 / 简介 / 作者（忽略大小写）
    keyword = (q or "").strip().lower()
    if keyword:
        result = [
            s for s in result
            if keyword in s["name"].lower()
            or keyword in s["description"].lower()
            or keyword in s["owner"].lower()
        ]
    # 置顶优先，其次按创建时间倒序（新的在前）
    result.sort(key=lambda s: (s["pinned"], s["created_at"]), reverse=True)
    return result


# ---------------------------------------------------------------------------
# 页面路由（放在静态挂载之前）
# ---------------------------------------------------------------------------
@app.get("/favicon.ico")
def favicon():
    return HTMLResponse("", status_code=204)


def serve_page(filename: str) -> HTMLResponse:
    """读取静态 HTML，为本地 css/js 注入内容 hash，避免缓存旧版本；并套用网站品牌。"""
    html = (STATIC_DIR / filename).read_text(encoding="utf-8")

    def versioned(match):
        attr, quote, path = match.group(1), match.group(2), match.group(3)
        clean = path.split("?")[0]
        target = STATIC_DIR / clean.lstrip("/")
        if target.is_file():
            digest = hashlib.md5(target.read_bytes()).hexdigest()[:10]
            return f'{attr}={quote}{path}?v={digest}{quote}'
        return match.group(0)

    html = re.sub(
        r'((?:src|href))=("|\')(/[^"\']+\.(?:js|css))\2',
        versioned,
        html,
    )

    # --- 套用全站品牌（标题 + Logo）---
    brand = brand_public()
    title = html_escape(brand["site_title"])
    # 1) 浏览器标签标题：把默认 Deployly / projects 换成自定义标题
    html = html.replace("<title>Deployly", f"<title>{title}")
    html = html.replace("Deployly</title>", f"{title}</title>")
    html = html.replace("<title>projects", f"<title>{title}")
    html = html.replace("projects · 网页项目合集</title>", f"{title} · 网页项目合集</title>")
    # 2) 顶栏品牌名称
    html = html.replace(
        '<span class="brand-name">Deployly</span>',
        f'<span class="brand-name">{title}</span>',
    )
    # 3) Logo：有上传则用图片替换字母 D
    if brand["has_logo"]:
        logo_img = (
            f'<img class="logo brand-logo" src="{brand["logo_url"]}" '
            f'alt="{title}" />'
        )
        html = html.replace('<span class="logo">D</span>', logo_img)
    # 4) 广场页无顶栏品牌，注入一个品牌标识到 nav
    if filename == "gallery.html":
        brand_chip = (
            f'<a class="gallery-brand" href="/">'
            f'{logo_img if brand["has_logo"] else ""}'
            f'<span>{title}</span></a>'
        )
        html = html.replace('<nav class="nav">', f'<nav class="nav">\n    {brand_chip}', 1)

    return HTMLResponse(html)


@app.get("/login")
def login_page():
    return serve_page("login.html")


@app.get("/explore")
def explore_page():
    return serve_page("gallery.html")


@app.get("/dashboard")
def dashboard_page(request: Request):
    if not get_current_user(request):
        return RedirectResponse("/login", status_code=302)
    return serve_page("index.html")


@app.get("/admin")
def admin_page(request: Request):
    user = get_current_user(request)
    if not user:
        return RedirectResponse("/login", status_code=302)
    if user["role"] != "admin":
        return RedirectResponse("/dashboard", status_code=302)
    return serve_page("admin.html")


@app.get("/")
def index_page():
    return serve_page("gallery.html")


app.mount("/", StaticFiles(directory=STATIC_DIR, html=True), name="frontend")


if __name__ == "__main__":
    import uvicorn

    port = int(os.environ.get("PORT", "3000"))
    uvicorn.run(app, host="0.0.0.0", port=port)
