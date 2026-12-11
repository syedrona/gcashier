'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');

// Muat .env.local dan .env untuk pengembangan lokal (tanpa library)
for (const file of ['.env.local', '.env']) {
  const full = path.join(ROOT, file);
  if (!fs.existsSync(full)) continue;
  for (const line of fs.readFileSync(full, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m || process.env[m[1]] !== undefined) continue;
    let val = m[2].trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    process.env[m[1]] = val;
  }
}

const API_ROUTES = {
  '/api/auth': require('../api/auth'),
  '/api/products': require('../api/products'),
  '/api/purchases': require('../api/purchases'),
  '/api/checkout': require('../api/checkout'),
  '/api/history': require('../api/history'),
  '/api/users': require('../api/users'),
  '/api/settings': require('../api/settings'),
  '/api/logs': require('../api/logs'),
};

const STATIC_FILES = {
  '/': { file: 'index.html', type: 'text/html; charset=utf-8' },
  '/index.html': { file: 'index.html', type: 'text/html; charset=utf-8' },
  '/style.css': { file: 'style.css', type: 'text/css; charset=utf-8' },
  '/app.js': { file: 'app.js', type: 'application/javascript; charset=utf-8' },
  '/logo.png': { file: 'logo.png', type: 'image/png' },
};

const PORT = Number(process.env.PORT) || 4173;
const HOST = process.env.HOST || '127.0.0.1';

const server = http.createServer((req, res) => {
  const pathname = new URL(req.url || '/', `http://${HOST}:${PORT}`).pathname;

  if (API_ROUTES[pathname]) {
    Promise.resolve(API_ROUTES[pathname](req, res)).catch((err) => {
      console.error(err);
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Terjadi kesalahan pada server' }));
      }
    });
    return;
  }

  const asset = STATIC_FILES[pathname];
  if (asset && (req.method === 'GET' || req.method === 'HEAD')) {
    fs.readFile(path.join(PUBLIC_DIR, asset.file), (err, data) => {
      if (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Internal server error');
        return;
      }
      res.writeHead(200, { 'Content-Type': asset.type, 'Cache-Control': 'no-cache' });
      res.end(req.method === 'HEAD' ? undefined : data);
    });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not found');
});

server.listen(PORT, HOST, () => {
  console.log(`gcashier berjalan di http://${HOST}:${PORT}`);
});
