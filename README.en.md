# Deployly

An "upload and deploy" static site hosting platform: signed-in users upload a ZIP or HTML file, the system unpacks it and generates a publicly accessible URL, while visitors browse everyone's projects from the homepage.

**Language:** [简体中文](README.md) · [繁體中文](README.zh-TW.md) · [English](README.en.md)

## Features

- **Upload to deploy**: upload a `.zip` archive or a single `.html` file and get a site at `/sites/<site-id>/`
- **Public gallery**: `/` and `/explore` are open to everyone — browse all projects and click through to visit them
- **Login required to upload**: uploading and the dashboard require sign-in; **no public registration**, accounts are created by an administrator
- **Admin management**: create/delete users, assign roles, view all sites
- **Access control**: regular users only see and delete their own sites
- **Descriptions**: optionally add a short description shown on the public gallery; a default one is generated otherwise
- **Account settings**: any signed-in user can change their own password
- **Multilingual UI**: gallery, dashboard and login page support Simplified Chinese / English switching, persisted in the browser

## Quick start

```bash
pip install -r requirements.txt
python app.py
```

Open <http://localhost:3000> to see the public gallery.

An admin account is created on first run:

| Username | Password |
| --- | --- |
| `admin` | `admin123` |

You can override it with environment variables:

```bash
ADMIN_USERNAME=myadmin ADMIN_PASSWORD=mysecret python app.py
```

> Change the default password in "Account settings" as soon as you log in.

## Routes

| Path | Description | Login required |
| --- | --- | --- |
| `/`, `/explore` | Public project gallery | No |
| `/sites/<site-id>/` | Deployed site | No |
| `/login` | Sign in | No |
| `/dashboard` | Upload & management dashboard | Yes |

## Project structure

```
.
├── app.py                  # FastAPI backend: auth, users, deploy, static hosting
├── requirements.txt
├── README.md / README.zh-TW.md / README.en.md
├── static/
│   ├── index.html          # Dashboard
│   ├── app.js / style.css
│   ├── login.html / login.js
│   ├── gallery.html / gallery.css / gallery.js
│   └── i18n.js / i18n.css  # Language switching
├── data/                   # Runtime data (users, sessions), gitignored
└── deployments/            # Deployed site files, gitignored
```

## Tech stack

- Backend: Python + FastAPI + Uvicorn
- Frontend: plain HTML / CSS / JavaScript, no build step
- i18n: client-side dictionary + `localStorage`, no backend dependency
- Password: PBKDF2-HMAC-SHA256 with salt
- Session: server-side random token + HttpOnly cookie, 7 days
- Storage: local JSON files and directories, no external database

## Docker deployment (including Feiniu NAS)

The repository uses branches to separate deployment flavors: `main` is the pure web edition, and **all Docker / NAS files live only on the `docker` branch**. Switch to that branch before deploying:

```bash
git clone https://github.com/xiahui780829/Deployoy.git
cd Deployoy
git checkout docker
```

That branch contains `Dockerfile`, `docker-compose.yml`, `.dockerignore`, and a ready-to-use `deployly-nas.zip`.

### Option 1: Docker Compose (generic Linux / server)

```bash
# 1. Edit docker-compose.yml and change ADMIN_PASSWORD to a strong password

# 2. Start in the background and build the image
docker compose up -d --build
```

Then open <http://SERVER_IP:3000>.

Key points in `docker-compose.yml`:

| Setting | Description |
| --- | --- |
| Port `3000:3000` | Host 3000 mapped to the container; to change it, update both `ports` and the `PORT` environment variable |
| `restart: unless-stopped` | Start on boot and restart automatically on failure |
| `./app.py` / `./static` read-only mounts | Update code by replacing files and restarting the container — no image rebuild needed |
| `./data` / `./deployments` mounts | User data and uploaded sites persist on the host |

Common commands:

```bash
docker compose logs -f      # follow logs
docker compose restart      # restart
docker compose down         # stop and remove containers
```

### Option 2: Feiniu NAS (fnOS)

1. Create a folder on the NAS, for example `/docker/deployly`.
2. Upload and extract `deployly-nas.zip` from the `docker` branch into that folder (it contains `app.py`, `static/`, `Dockerfile`, `docker-compose.yml`, etc.).
3. Edit `docker-compose.yml` and change `ADMIN_PASSWORD` to a strong password.
4. Open the NAS **Docker / Container Manager** → **Compose / Project** → create a new project, pick the folder above, and start it.
5. Visit `http://NAS_IP:3000` in a browser.

> An admin account is created on first run — change the default password promptly. The `data/` and `deployments/` directories are created automatically on first start to persist user data and uploaded sites.

## Deploying to Cloudflare Workers?

**Short answer: the current version cannot be deployed to Cloudflare Workers as-is.**

The runtime models differ too much for a one-command fix:

| This project needs | Cloudflare Workers limitation |
| --- | --- |
| Python + FastAPI + Uvicorn long-running process | Workers run short-lived requests on V8 isolates; no Uvicorn/ASGI server |
| Writable `deployments/` directory for uploads | No writable local filesystem; use R2 / KV bindings |
| Local JSON files for users and sessions | Same as above; migrate to KV / D1 |
| `FileResponse` reading files from disk | Read from R2 and return a `Response` instead |
| Synchronous PBKDF2 hashing | Workers have CPU time limits; prefer Web Crypto |

### Viable alternatives

**Option A: Cloudflare Containers (fewer code changes)**

Containers can run a Docker image, so the Python/FastAPI code can stay. However, local files are still not persistent — move `data/` and `deployments/` to R2 or a persistent volume, and verify the container lifecycle fits your needs.

**Option B: A regular VPS / cloud VM (simplest)**

Just run the project as-is:

```bash
pip install -r requirements.txt
python app.py
```

Put Nginx in front of port 3000 and terminate HTTPS there. The local JSON and directory storage work unchanged. This is the recommended approach today.

**Option C: Rewrite a Workers-native version (most work)**

To truly run on Workers you need a separate implementation:

- Replace FastAPI with a router such as Hono
- Store uploads in R2, metadata in KV or D1
- Use signed cookies or Durable Objects for sessions
- Use Web Crypto for password hashing (mind the CPU limits)

This repository does not include that implementation.

## Limitations

- Static sites only (HTML / CSS / JS); no `npm run build`
- 50MB upload limit, 150MB unpacked limit, 800 files max
- Single-instance local storage; not designed for horizontal scaling
- Not directly deployable to Cloudflare Workers — see above
