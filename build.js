const fs = require('fs');
const path = require('path');

function copyDir(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

console.log('[Build] Sincronizando arquivos raiz para dist/ e public/...');

const targetDirs = ['dist', 'public'];

for (const target of targetDirs) {
  fs.mkdirSync(target, { recursive: true });
  fs.copyFileSync('index.html', path.join(target, 'index.html'));

  const dirsToCopy = ['assets', 'fonts', 'img', 'cdn.jsdelivr.net'];
  for (const dir of dirsToCopy) {
    if (fs.existsSync(dir)) {
      copyDir(dir, path.join(target, dir));
    }
  }

  const filesToCopy = [
    'cnh-brasil-logo.png',
    'favicon.png',
    'CONFIG.js'
  ];
  for (const file of filesToCopy) {
    if (fs.existsSync(file)) {
      fs.copyFileSync(file, path.join(target, file));
    }
  }
}

console.log('[Build] dist/ e public/ gerados com sucesso!');
