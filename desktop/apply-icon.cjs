const path = require('node:path');
const rcedit = require('rcedit');

const exePath = path.resolve(__dirname, '..', 'release', 'win-unpacked', 'StealthMiniGames.exe');
const icoPath = path.resolve(__dirname, 'assets', 'icon.ico');

rcedit(exePath, {
  icon: icoPath,
  'version-string': {
    ProductName: 'Stealth Mini Games',
    FileDescription: 'Stealth Mini Games',
  },
}).catch((err) => {
  console.error('Failed to embed icon:', err);
  process.exit(1);
});
