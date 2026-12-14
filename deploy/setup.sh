#!/usr/bin/env bash
# Установка приложения «Что приготовить» на чистую Ubuntu 24.04 (Oracle Cloud).
# Запуск: bash deploy/setup.sh   (от пользователя ubuntu, не от root)
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SITE_NAME="recipe-app"
ENV_FILE="$APP_DIR/deploy/.env"

log() {
  printf '\n==> %s\n' "$1"
}

if [ "$(id -u)" -eq 0 ]; then
  echo "Запускайте скрипт от обычного пользователя (ubuntu), не от root." >&2
  exit 1
fi

if [ ! -f "$APP_DIR/package.json" ]; then
  echo "Не найден package.json в $APP_DIR" >&2
  exit 1
fi

log "Проверка системы"
# shellcheck disable=SC1091
. /etc/os-release
if [ "${ID:-}" != "ubuntu" ]; then
  echo "Скрипт рассчитан на Ubuntu, обнаружено: ${PRETTY_NAME:-неизвестно}" >&2
  exit 1
fi

log "Системные пакеты"
sudo apt-get update
sudo DEBIAN_FRONTEND=noninteractive apt-get -y upgrade
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y curl ca-certificates git nginx openssl

node_supported() {
  node -e '
    const [major, minor, patch] = process.versions.node.split(".").map(Number);
    const ok =
      (major === 22 && (minor > 22 || (minor === 22 && patch >= 3))) ||
      (major === 24 && minor >= 15) ||
      major >= 26;
    process.exit(ok ? 0 : 1);
  ' >/dev/null 2>&1
}

log "Node.js"
if ! command -v node >/dev/null 2>&1 || ! node_supported; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo DEBIAN_FRONTEND=noninteractive apt-get install -y nodejs
fi
if ! node_supported; then
  echo "Нужен Node.js ^22.22.3, ^24.15.0 или >=26. Сейчас: $(node -v)" >&2
  exit 1
fi
echo "Node.js $(node -v), npm $(npm -v)"

log "PM2"
if ! command -v pm2 >/dev/null 2>&1; then
  sudo npm install -g pm2
fi
echo "PM2 $(pm2 -v)"

log "Зависимости"
cd "$APP_DIR"
npm ci --no-audit --no-fund
npm --prefix backend ci --no-audit --no-fund
npm --prefix Angular ci --no-audit --no-fund

log "Секрет JWT"
if [ ! -f "$ENV_FILE" ]; then
  (umask 077 && printf 'JWT_SECRET=%s\n' "$(openssl rand -hex 32)" >"$ENV_FILE")
  echo "Создан $ENV_FILE со случайным JWT_SECRET"
else
  echo "$ENV_FILE уже существует, оставляю как есть"
fi

log "Сборка backend"
npm --prefix backend run build
test -f "$APP_DIR/backend/dist/main.js"

log "Сборка Angular"
npm --prefix Angular run build
test -f "$APP_DIR/Angular/dist/recipe-app/browser/index.html"

log "PM2"
pm2 startOrReload deploy/ecosystem.config.js --update-env
pm2 save
if ! sudo env "PATH=$PATH" pm2 startup systemd -u "$(id -un)" --hp "$HOME" >/dev/null 2>&1; then
  echo "Предупреждение: автозапуск PM2 не настроен, выполните 'pm2 startup' вручную."
fi

log "Nginx"
TMP_CONF="$(mktemp)"
sed "s|/home/ubuntu/recipe-app|$APP_DIR|g" "$APP_DIR/deploy/nginx/recipe-app.conf" >"$TMP_CONF"
sudo install -m 0644 "$TMP_CONF" "/etc/nginx/sites-available/$SITE_NAME"
rm -f "$TMP_CONF"
sudo ln -sfn "/etc/nginx/sites-available/$SITE_NAME" "/etc/nginx/sites-enabled/$SITE_NAME"
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx

# Nginx (www-data) должен иметь доступ на исполнение к домашней папке.
if [ "$(stat -c '%A' "$HOME" | cut -c10)" != "x" ]; then
  chmod o+x "$HOME"
  echo "Выдан доступ на исполнение к $HOME для Nginx"
fi

log "Проверка"
sleep 3
curl -fsS -o /dev/null http://127.0.0.1:3001/products && echo "json-server :3001 — ok"
curl -fsS -o /dev/null http://127.0.0.1:3000/products && echo "NestJS :3000 — ok"
curl -fsS -o /dev/null http://127.0.0.1/api/products && echo "Nginx /api — ok"

IP="$(hostname -I | awk '{print $1}')"
printf '\nГотово. Откройте http://%s в браузере.\n' "$IP"
printf 'Логи: pm2 logs recipe-api\nОбновление: bash deploy/deploy.sh\n'
