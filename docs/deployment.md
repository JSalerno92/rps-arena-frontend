# Deployment

Start the backend Compose project first. Its API service must be reachable as `api:8000` on the shared Docker network. Inspect `docker network ls`; if the network differs from `rps-arena-backend_default`, set `BACKEND_NETWORK` to its actual name before running `docker compose up --build -d` in the frontend directory.

Open http://localhost:8080. Nginx serves the compiled SPA, falls back to index.html for client routes and proxies `/api/` without stripping the prefix. The port is bound to loopback by default. Verify `/api/v1/avatars` and a direct arena route. This is a local production-style deployment, not a hardened public service; TLS and authentication are outside the current scope.
