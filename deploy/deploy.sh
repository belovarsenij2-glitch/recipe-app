#!/usr/bin/env bash
# Обновление уже развёрнутого приложения: git pull, пересборка, перезапуск.
# Запуск: bash deploy/deploy.sh
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

log() {
  printf '\n==> %s\n' "$1"
}

cd "$APP_DIR"

log "Обновление из git"
# db.json меняется во время работы (регистрации, отметки продуктов), поэтому
# рабочее дерево может быть «грязным». Если pull конфликтует именно в
# backend/data/db.json — сначала сохраните данные пользователей.
git pull --ff-only

log "Зависимости"
npm ci --no-audit --no-fund
npm --prefix backend ci --no-audit --no-fund
npm --prefix Angular ci --no-audit --no-fund

log "Сборка"
npm --prefix backend run build
npm --prefix Angular run build

log "Перезапуск"
pm2 startOrReload deploy/ecosystem.config.js --update-env
pm2 save

log "Проверка"
sleep 3
curl -fsS -o /dev/null http://127.0.0.1:3001/products && echo "json-server :3001 — ok"
curl -fsS -o /dev/null http://127.0.0.1:3000/products && echo "NestJS :3000 — ok"
curl -fsS -o /dev/null http://127.0.0.1/api/products && echo "Nginx /api — ok"

echo
echo "Обновление завершено."
