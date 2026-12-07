const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', 'src');
const pt = JSON.parse(fs.readFileSync(path.join(root, 'assets/i18n/pt-BR.json'), 'utf8'));
const keys = new Set(Object.keys(pt));
const re = /['"]([^'"]+)['"]\s*\|\s*translate/g;
const missing = new Map();

function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory() && e.name !== 'node_modules') walk(f);
    else if (e.name.endsWith('.html')) {
      const t = fs.readFileSync(f, 'utf8');
      let m;
      while ((m = re.exec(t))) {
        const k = m[1];
        if (!keys.has(k)) missing.set(k, (missing.get(k) || 0) + 1);
      }
    }
  }
}

walk(path.join(root, 'app'));
console.log('Chaves usadas em templates e ausentes em pt-BR:', missing.size);
for (const k of [...missing.keys()].sort()) {
  console.log(' -', k);
}