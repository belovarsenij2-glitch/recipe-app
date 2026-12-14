// Подставляет адрес backend в environment.production.ts на этапе сборки.
// Нужно для Render Static Site: переменная окружения API_URL задаётся
// в дашборде, а не хардкодится в исходниках.
// Если API_URL не задан — файл не трогаем (локальная сборка, Oracle).
const fs = require('node:fs');
const path = require('node:path');

const apiUrl = (process.env.API_URL ?? '').trim();

if (!apiUrl) {
  console.log('[set-env] API_URL не задан, environment.production.ts не меняю');
  process.exit(0);
}

const target = path.join(
  __dirname,
  '..',
  'src',
  'environments',
  'environment.production.ts',
);

fs.writeFileSync(
  target,
  [
    '// Файл сгенерирован скриптом scripts/set-env.js из переменной API_URL.',
    'export const environment = {',
    '  production: true,',
    `  apiUrl: '${apiUrl.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}',`,
    '};',
    '',
  ].join('\n'),
);

console.log(`[set-env] apiUrl = ${apiUrl}`);
