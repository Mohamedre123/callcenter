// Copies the website files (../index.html, styles.css, app.js) into renderer/
// so the desktop app always matches the website exactly.
const fs = require('fs');
const path = require('path');

const src = path.join(__dirname, '..');
const dst = path.join(__dirname, 'renderer');
fs.mkdirSync(dst, { recursive: true });
for (const file of ['index.html', 'styles.css', 'app.js']) {
  fs.copyFileSync(path.join(src, file), path.join(dst, file));
  console.log('synced', file);
}
