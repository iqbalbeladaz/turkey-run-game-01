// A tiny static server for local play: serves game/ at http://localhost:8080.
// Nothing here is part of the entry's game; the game itself is plain static files.
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const GAME = join(fileURLToPath(new URL('.', import.meta.url)), 'game');
const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  let pathname = decodeURIComponent(url.pathname);
  if (pathname.endsWith('/')) pathname += 'index.html';
  const file = resolve(join(GAME, normalize(pathname)));
  if (file !== GAME && !file.startsWith(GAME + sep)) {
    res.writeHead(403).end();
    return;
  }
  try {
    const size = statSync(file).size;
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream', 'content-length': size });
    createReadStream(file).pipe(res);
  } catch {
    res.writeHead(404).end();
  }
});

server.listen(8080, '127.0.0.1', () => {
  console.log('Turkey Run at http://localhost:8080');
});
