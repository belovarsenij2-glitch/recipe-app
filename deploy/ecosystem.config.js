// Конфигурация PM2 для продакшена.
// Запуск: pm2 startOrReload deploy/ecosystem.config.js
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');

// deploy/.env создаётся setup.sh и не попадает в git.
function readEnv(file) {
  if (!fs.existsSync(file)) {
    return {};
  }

  return Object.fromEntries(
    fs
      .readFileSync(file, 'utf8')
      .split(/\r?\n/)
      .filter((line) => line.includes('=') && !line.trim().startsWith('#'))
      .map((line) => {
        const index = line.indexOf('=');
        return [line.slice(0, index).trim(), line.slice(index + 1).trim()];
      }),
  );
}

module.exports = {
  apps: [
    {
      name: 'recipe-db',
      cwd: root,
      script: 'npm',
      args: 'run start:db',
      autorestart: true,
      max_restarts: 10,
    },
    {
      name: 'recipe-api',
      cwd: path.join(root, 'backend'),
      script: 'dist/main.js',
      env: readEnv(path.join(__dirname, '.env')),
      autorestart: true,
      max_restarts: 10,
    },
  ],
};
