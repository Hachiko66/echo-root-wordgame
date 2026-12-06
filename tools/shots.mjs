import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const GAME_DIR = path.join(ROOT, 'game');
const SHOTS_DIR = path.join(ROOT, 'screenshots');
fs.mkdirSync(SHOTS_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
};

const SHOTS = [
  { key: '1-play', shot: 'play' },
  { key: '2-help', shot: 'help' },
  { key: '3-title', shot: 'title' },
  { key: '4-over', shot: 'over' }
];

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function screenshot(url, outPath) {
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    '--window-size=1280,720',
    '--virtual-time-budget=4000',
    '--screenshot=' + outPath,
    url
  ];
  const userDataDir = os.tmpdir() + '\\echo-root-chrome';
  fs.mkdirSync(userDataDir, { recursive: true });
  args.push('--user-data-dir=' + userDataDir);
  const execFileAsync = promisify(execFile);
  try {
    await execFileAsync(CHROME, args, { timeout: 60000 });
  } catch (e) {
    // chrome may exit non-zero even when a screenshot is produced
  }
}

function checkPng(p) {
  const buf = fs.readFileSync(p);
  if (buf.length < 24) return { ok: false, reason: 'too small' };
  // PNG signature
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  for (let i = 0; i < 8; i++) {
    if (buf[i] !== sig[i]) return { ok: false, reason: 'not png' };
  }
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const size = buf.length;
  const ok = width === 1280 && height === 720 && size <= 262144;
  return { ok, width, height, size };
}

const server = http.createServer((req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1');
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === '/') pathname = '/index.html';
    const filePath = path.join(GAME_DIR, pathname);
    if (!filePath.startsWith(GAME_DIR)) {
      res.writeHead(403);
      res.end('forbidden');
      return;
    }
    if (!fs.existsSync(filePath)) {
      res.writeHead(404);
      res.end('not found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const type = MIME[ext] || 'application/octet-stream';
    const data = fs.readFileSync(filePath);
    res.writeHead(200, { 'Content-Type': type });
    res.end(data);
  } catch (e) {
    res.writeHead(500);
    res.end('error');
  }
});

server.listen(0, '127.0.0.1', async () => {
  const port = server.address().port;
  console.log('serving game/ on http://127.0.0.1:' + port);
  const results = [];
  for (const s of SHOTS) {
    const outPath = path.join(SHOTS_DIR, s.key + '.png');
    const url = 'http://127.0.0.1:' + port + '/index.html?shot=' + s.shot + '&seed=7';
    console.log('shooting ' + s.key + ' -> ' + outPath);
    await screenshot(url, outPath);
    if (fs.existsSync(outPath)) {
      const info = checkPng(outPath);
      results.push({ key: s.key, ...info });
      console.log('  ' + s.key + '.png ' + (info.ok ? 'OK' : 'BAD') +
        ' ' + (info.width || '?') + 'x' + (info.height || '?') +
        ' ' + (info.size || 0) + ' bytes');
    } else {
      results.push({ key: s.key, ok: false, reason: 'missing' });
      console.log('  ' + s.key + '.png MISSING');
    }
  }
  const bad = results.filter(r => !r.ok);
  server.close();
  if (bad.length > 0) {
    console.log('WARNING: ' + bad.length + ' screenshot(s) failed checks');
  } else {
    console.log('all screenshots OK');
  }
  process.exit(0);
});
