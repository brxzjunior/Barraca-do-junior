import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '..');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

function getContentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (filePath.endsWith('vercel.json')) return 'application/json; charset=utf-8';
  return MIME_TYPES[ext] || 'application/octet-stream';
}

async function resolveStaticFile(requestUrl) {
  const urlPath = decodeURIComponent((requestUrl || '/').split('?')[0]);
  const safePath = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, '');
  let candidate = path.join(ROOT_DIR, safePath === '/' ? 'index.html' : safePath);

  const checkFile = async (target) => {
    try {
      const stat = await fs.stat(target);
      return stat.isFile() ? target : null;
    } catch {
      return null;
    }
  };

  let resolved = await checkFile(candidate);
  if (!resolved && !path.extname(candidate)) {
    resolved = await checkFile(`${candidate}.html`);
  }
  if (!resolved) {
    resolved = await checkFile(path.join(candidate, 'index.html'));
  }

  if (resolved && !resolved.startsWith(ROOT_DIR)) {
    return null;
  }
  return resolved;
}

export function createStaticServer() {
  return http.createServer(async (req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method Not Allowed');
      return;
    }

    const filePath = await resolveStaticFile(req.url);
    if (!filePath) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    try {
      const content = await fs.readFile(filePath);
      res.writeHead(200, {
        'Content-Type': getContentType(filePath),
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
      });
      if (req.method === 'HEAD') {
        res.end();
      } else {
        res.end(content);
      }
    } catch {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Internal Server Error');
    }
  });
}

export function getLanAddresses() {
  const interfaces = os.networkInterfaces();
  const addresses = [];
  for (const [name, entries] of Object.entries(interfaces)) {
    for (const info of entries || []) {
      if (info.family === 'IPv4' && !info.internal) {
        addresses.push({ interface: name, address: info.address });
      }
    }
  }
  return addresses;
}

const isCliEntry = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCliEntry) {
  const host = process.env.HOST || '0.0.0.0';
  const preferredPort = Number(process.env.PORT || 8080);

  const startOnPort = (port) => {
    const server = createStaticServer();
    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE' && !process.env.PORT && port < preferredPort + 10) {
        console.warn(`Port ${port} is already in use; trying port ${port + 1}...`);
        startOnPort(port + 1);
        return;
      }
      throw err;
    });

    server.listen(port, host, () => {
      console.log(`Barraca do Junior preview server running on http://localhost:${port}`);
      const lanList = getLanAddresses();
      if (lanList.length) {
        console.log('Mobile LAN access URLs:');
        for (const entry of lanList) {
          console.log(`  - [${entry.interface}] http://${entry.address}:${port}`);
        }
      } else {
        console.log('No active external Wi-Fi/LAN IPv4 interface detected (loopback only).');
      }
    });
  };

  startOnPort(preferredPort);
}
