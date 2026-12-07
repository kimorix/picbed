#!/usr/bin/env bash
set -euo pipefail

SERVER="${1:-root@68.164.22.134}"
REMOTE_DIR="${2:-/opt/prism-picbed}"
PORT="${PICBED_PORT:-8088}"

echo "==> [1/3] Building production static bundle locally..."
pnpm build

echo "==> [2/3] Syncing bundle & Docker/Nginx config to ${SERVER}:${REMOTE_DIR}..."
ssh "${SERVER}" "mkdir -p ${REMOTE_DIR}/dist"
scp -r dist/* "${SERVER}:${REMOTE_DIR}/dist/"
scp nginx.conf docker-compose.yml Dockerfile "${SERVER}:${REMOTE_DIR}/"

echo "==> [3/3] Starting container / static service on ${SERVER}..."
ssh "${SERVER}" "cd ${REMOTE_DIR} && if command -v docker >/dev/null 2>&1; then \
  docker rm -f prism-picbed >/dev/null 2>&1 || true; \
  docker run -d --name prism-picbed --restart unless-stopped \
    -p ${PORT}:80 \
    -v ${REMOTE_DIR}/dist:/usr/share/nginx/html:ro \
    -v ${REMOTE_DIR}/nginx.conf:/etc/nginx/conf.d/default.conf:ro \
    nginx:alpine; \
  echo 'Deployed via Docker container prism-picbed on port '${PORT}; \
else \
  echo 'Static files uploaded to ${REMOTE_DIR}/dist (configure Nginx root to ${REMOTE_DIR}/dist)'; \
fi"
