const http = require('http');
const fs = require('fs/promises');
const path = require('path');

const PORT = Number(process.env.PORT || 3000);
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'troque-esse-token';
const dataDir = path.join(__dirname, 'data');
const dataFile = path.join(dataDir, 'redirect.json');
const publicDir = path.join(__dirname, 'public');

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8'
};

async function ensureDataFile() {
  await fs.mkdir(dataDir, { recursive: true });
  try {
    await fs.access(dataFile);
  } catch {
    await fs.writeFile(dataFile, JSON.stringify({ link: '', updatedAt: null }, null, 2));
  }
}

async function readConfig() {
  await ensureDataFile();
  return JSON.parse(await fs.readFile(dataFile, 'utf8'));
}

async function saveLink(link) {
  const payload = { link, updatedAt: new Date().toISOString() };
  await fs.writeFile(dataFile, JSON.stringify(payload, null, 2));
  return payload;
}

function isValidUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': contentTypes['.json'] });
  res.end(JSON.stringify(payload));
}

function sendHtml(res, status, html) {
  res.writeHead(status, { 'Content-Type': contentTypes['.html'] });
  res.end(html);
}

async function serveStatic(res, filePath) {
  try {
    const ext = path.extname(filePath);
    const content = await fs.readFile(filePath);
    res.writeHead(200, { 'Content-Type': contentTypes[ext] || 'application/octet-stream' });
    res.end(content);
  } catch {
    sendHtml(res, 404, '<h1>404</h1>');
  }
}

function collectBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1e6) {
        req.destroy();
        reject(new Error('Body muito grande'));
      }
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  try {
    if (req.method === 'GET' && url.pathname === '/') {
      const { link } = await readConfig();
      if (link && isValidUrl(link)) {
        res.writeHead(302, { Location: link });
        return res.end();
      }

      return sendHtml(
        res,
        200,
        `<!doctype html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Link não configurado</title><style>body{font-family:Arial,sans-serif;background:#0f172a;color:#f8fafc;display:grid;place-items:center;min-height:100vh;margin:0}.card{background:#1e293b;padding:24px;border-radius:14px;max-width:520px}a{color:#38bdf8;font-weight:700}</style></head><body><div class="card"><h1>Nenhum link configurado ainda</h1><p>Abra <a href="/admin">/admin</a> para definir o redirecionamento.</p></div></body></html>`
      );
    }

    if (req.method === 'GET' && url.pathname === '/admin') {
      return serveStatic(res, path.join(publicDir, 'admin.html'));
    }


    if (req.method === 'GET' && url.pathname === '/health') {
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'GET' && url.pathname === '/api/link') {
      const config = await readConfig();
      return sendJson(res, 200, config);
    }

    if (req.method === 'POST' && url.pathname === '/api/link') {
      const raw = await collectBody(req);
      let body;
      try {
        body = JSON.parse(raw || '{}');
      } catch {
        return sendJson(res, 400, { error: 'JSON inválido.' });
      }

      const { token, link } = body;
      if (token !== ADMIN_TOKEN) {
        return sendJson(res, 401, { error: 'Token inválido.' });
      }
      if (!isValidUrl(link)) {
        return sendJson(res, 400, { error: 'Informe uma URL válida (http/https).' });
      }

      const saved = await saveLink(link);
      return sendJson(res, 200, saved);
    }

    if (req.method === 'GET') {
      return serveStatic(res, path.join(publicDir, url.pathname));
    }

    return sendJson(res, 404, { error: 'Rota não encontrada.' });
  } catch (error) {
    console.error(error);
    return sendJson(res, 500, { error: 'Erro interno do servidor.' });
  }
});

ensureDataFile()
  .then(() => {
    server.listen(PORT, () => {
      console.log(`Servidor rodando em http://localhost:${PORT}`);
      console.log('Defina ADMIN_TOKEN em variável de ambiente para segurança.');
    });
  })
  .catch((error) => {
    console.error('Falha ao iniciar servidor:', error);
    process.exit(1);
  });
