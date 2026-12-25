// Parada Obrigatória - servidor simples (sem dependências externas)
// Requer Node.js 22.5 ou mais novo (usa o SQLite embutido do Node).
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const PUBLIC_DIR = path.join(__dirname, 'public');
const SESSION_DAYS = 30;

fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new DatabaseSync(path.join(DATA_DIR, 'loja.db'));
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    pass_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('admin','user')),
    must_change INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    qty INTEGER NOT NULL DEFAULT 0,
    cost_cents INTEGER NOT NULL DEFAULT 0,
    price_cents INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL REFERENCES products(id),
    product_name TEXT NOT NULL,
    qty INTEGER NOT NULL,
    cost_cents INTEGER NOT NULL,
    price_cents INTEGER NOT NULL,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    user_name TEXT,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL REFERENCES products(id),
    product_name TEXT NOT NULL,
    qty INTEGER NOT NULL,
    unit_price_cents INTEGER NOT NULL,
    list_price_cents INTEGER NOT NULL,
    unit_cost_cents INTEGER NOT NULL,
    total_cents INTEGER NOT NULL,
    payment TEXT NOT NULL CHECK (payment IN ('dinheiro','pix','cartao')),
    card_type TEXT CHECK (card_type IN ('debito','credito')),
    installments INTEGER NOT NULL DEFAULT 1,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    user_name TEXT,
    created_at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_sales_created ON sales(created_at);
  CREATE INDEX IF NOT EXISTS idx_entries_created ON entries(created_at);
`);

// ---------- Senhas ----------
function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  return `scrypt:${salt.toString('hex')}:${hash.toString('hex')}`;
}
function checkPassword(password, stored) {
  const [, saltHex, hashHex] = String(stored).split(':');
  if (!saltHex || !hashHex) return false;
  const hash = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), 64);
  const expected = Buffer.from(hashHex, 'hex');
  return expected.length === hash.length && crypto.timingSafeEqual(hash, expected);
}

// Primeiro uso: cria o administrador inicial (precisa trocar a senha no 1º login).
if (db.prepare('SELECT COUNT(*) AS n FROM users').get().n === 0) {
  db.prepare('INSERT INTO users (name, username, pass_hash, role, must_change, created_at) VALUES (?,?,?,?,1,?)')
    .run('Administrador', 'admin', hashPassword('admin123'), 'admin', Date.now());
  console.log('Usuário inicial criado: admin / admin123 (troque a senha no primeiro acesso).');
}

// ---------- Utilidades HTTP ----------
class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function send(res, status, data, headers = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(body);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > 1e6) { reject(new HttpError(413, 'Dados muito grandes')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject(new HttpError(400, 'JSON inválido')); }
    });
    req.on('error', reject);
  });
}

function parseCookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function isHttps(req) {
  return req.socket.encrypted || String(req.headers['x-forwarded-proto'] || '').includes('https');
}

function sessionCookie(req, token, maxAgeSec) {
  return `sid=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAgeSec}${isHttps(req) ? '; Secure' : ''}`;
}

// ---------- Validação ----------
function str(v, field, max = 120) {
  const s = String(v ?? '').trim();
  if (!s) throw new HttpError(400, `Preencha o campo: ${field}`);
  if (s.length > max) throw new HttpError(400, `${field} muito longo`);
  return s;
}
function int(v, field, min = 0, max = 1e9) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new HttpError(400, `Valor inválido em: ${field}`);
  return n;
}
function cents(v, field) { return int(v, field, 0, 1e11); }

function publicUser(u) {
  return { id: u.id, name: u.name, username: u.username, role: u.role, must_change: !!u.must_change, created_at: u.created_at };
}

// ---------- Autenticação ----------
const loginAttempts = new Map(); // ip -> { count, until }

function getUser(req) {
  const token = parseCookies(req).sid;
  if (!token) return null;
  const row = db.prepare(`SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
                          WHERE s.token = ? AND s.expires_at > ?`).get(token, Date.now());
  return row || null;
}

function requireUser(req) {
  const u = getUser(req);
  if (!u) throw new HttpError(401, 'Faça login novamente');
  return u;
}
function requireAdmin(req) {
  const u = requireUser(req);
  if (u.role !== 'admin') throw new HttpError(403, 'Apenas o administrador pode fazer isso');
  return u;
}

function rangeFromQuery(q) {
  const from = Number(q.get('from')) || 0;
  const to = Number(q.get('to')) || Date.now() + 86400000;
  return [from, to];
}

// ---------- Rotas da API ----------
const routes = [];
function route(method, pattern, handler) {
  const keys = [];
  const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '(\\d+)'; }) + '$');
  routes.push({ method, re, keys, handler });
}

route('POST', '/api/login', async (req, res) => {
  const ip = req.socket.remoteAddress || 'x';
  const att = loginAttempts.get(ip);
  if (att && att.until > Date.now()) throw new HttpError(429, 'Muitas tentativas. Aguarde alguns minutos.');
  const body = await readJson(req);
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(String(body.username || '').trim());
  if (!user || !checkPassword(String(body.password || ''), user.pass_hash)) {
    const count = (att?.count || 0) + 1;
    loginAttempts.set(ip, { count, until: count >= 5 ? Date.now() + 5 * 60000 : 0 });
    throw new HttpError(401, 'Usuário ou senha incorretos');
  }
  loginAttempts.delete(ip);
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?,?,?)')
    .run(token, user.id, Date.now() + SESSION_DAYS * 86400000);
  send(res, 200, { user: publicUser(user) }, { 'Set-Cookie': sessionCookie(req, token, SESSION_DAYS * 86400) });
});

route('POST', '/api/logout', async (req, res) => {
  const token = parseCookies(req).sid;
  if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
  send(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie(req, '', 0) });
});

route('GET', '/api/me', async (req, res) => {
  send(res, 200, { user: publicUser(requireUser(req)) });
});

route('POST', '/api/me/password', async (req, res) => {
  const u = requireUser(req);
  const body = await readJson(req);
  if (!checkPassword(String(body.current || ''), u.pass_hash)) throw new HttpError(400, 'Senha atual incorreta');
  const pw = String(body.password || '');
  if (pw.length < 6) throw new HttpError(400, 'A nova senha precisa ter pelo menos 6 caracteres');
  db.prepare('UPDATE users SET pass_hash = ?, must_change = 0 WHERE id = ?').run(hashPassword(pw), u.id);
  send(res, 200, { ok: true });
});

// Produtos
route('GET', '/api/products', async (req, res) => {
  requireUser(req);
  send(res, 200, db.prepare('SELECT * FROM products WHERE active = 1 ORDER BY name COLLATE NOCASE').all());
});

route('POST', '/api/products', async (req, res) => {
  const u = requireUser(req);
  const b = await readJson(req);
  const name = str(b.name, 'Nome do produto');
  const qty = int(b.qty, 'Quantidade', 0);
  const cost = cents(b.cost_cents, 'Valor pago');
  const price = cents(b.price_cents, 'Valor de venda');
  const now = Date.now();
  db.exec('BEGIN');
  try {
    const r = db.prepare('INSERT INTO products (name, qty, cost_cents, price_cents, created_at, updated_at) VALUES (?,?,?,?,?,?)')
      .run(name, qty, cost, price, now, now);
    if (qty > 0) {
      db.prepare('INSERT INTO entries (product_id, product_name, qty, cost_cents, price_cents, user_id, user_name, created_at) VALUES (?,?,?,?,?,?,?,?)')
        .run(r.lastInsertRowid, name, qty, cost, price, u.id, u.name, now);
    }
    db.exec('COMMIT');
    send(res, 201, db.prepare('SELECT * FROM products WHERE id = ?').get(r.lastInsertRowid));
  } catch (e) { db.exec('ROLLBACK'); throw e; }
});

// Adicionar estoque a um produto já existente
route('POST', '/api/products/:id/stock', async (req, res, p) => {
  const u = requireUser(req);
  const b = await readJson(req);
  const prod = db.prepare('SELECT * FROM products WHERE id = ? AND active = 1').get(p.id);
  if (!prod) throw new HttpError(404, 'Produto não encontrado');
  const qty = int(b.qty, 'Quantidade', 1);
  const cost = b.cost_cents === undefined ? prod.cost_cents : cents(b.cost_cents, 'Valor pago');
  const price = b.price_cents === undefined ? prod.price_cents : cents(b.price_cents, 'Valor de venda');
  const now = Date.now();
  db.exec('BEGIN');
  try {
    db.prepare('UPDATE products SET qty = qty + ?, cost_cents = ?, price_cents = ?, updated_at = ? WHERE id = ?')
      .run(qty, cost, price, now, prod.id);
    db.prepare('INSERT INTO entries (product_id, product_name, qty, cost_cents, price_cents, user_id, user_name, created_at) VALUES (?,?,?,?,?,?,?,?)')
      .run(prod.id, prod.name, qty, cost, price, u.id, u.name, now);
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  send(res, 200, db.prepare('SELECT * FROM products WHERE id = ?').get(prod.id));
});

// Editar cadastro (nome, preços, corrigir quantidade)
route('PUT', '/api/products/:id', async (req, res, p) => {
  requireUser(req);
  const b = await readJson(req);
  const prod = db.prepare('SELECT * FROM products WHERE id = ? AND active = 1').get(p.id);
  if (!prod) throw new HttpError(404, 'Produto não encontrado');
  db.prepare('UPDATE products SET name = ?, qty = ?, cost_cents = ?, price_cents = ?, updated_at = ? WHERE id = ?')
    .run(str(b.name, 'Nome do produto'), int(b.qty, 'Quantidade', 0), cents(b.cost_cents, 'Valor pago'),
      cents(b.price_cents, 'Valor de venda'), Date.now(), prod.id);
  send(res, 200, db.prepare('SELECT * FROM products WHERE id = ?').get(prod.id));
});

route('DELETE', '/api/products/:id', async (req, res, p) => {
  requireAdmin(req);
  // Apenas esconde o produto, para não apagar o histórico de vendas.
  db.prepare('UPDATE products SET active = 0, updated_at = ? WHERE id = ?').run(Date.now(), p.id);
  send(res, 200, { ok: true });
});

// Entradas (histórico)
route('GET', '/api/entries', async (req, res, p, q) => {
  requireUser(req);
  const [from, to] = rangeFromQuery(q);
  send(res, 200, db.prepare('SELECT * FROM entries WHERE created_at >= ? AND created_at < ? ORDER BY created_at DESC').all(from, to));
});

// Saídas / vendas
route('POST', '/api/sales', async (req, res) => {
  const u = requireUser(req);
  const b = await readJson(req);
  const prod = db.prepare('SELECT * FROM products WHERE id = ? AND active = 1').get(int(b.product_id, 'Produto', 1));
  if (!prod) throw new HttpError(404, 'Produto não encontrado');
  const qty = int(b.qty, 'Quantidade', 1);
  if (qty > prod.qty) throw new HttpError(400, `Estoque insuficiente. Disponível: ${prod.qty}`);
  const unit = cents(b.unit_price_cents, 'Valor de venda');
  const payment = String(b.payment || '');
  if (!['dinheiro', 'pix', 'cartao'].includes(payment)) throw new HttpError(400, 'Escolha a forma de pagamento');
  let cardType = null, inst = 1;
  if (payment === 'cartao') {
    cardType = String(b.card_type || '');
    if (!['debito', 'credito'].includes(cardType)) throw new HttpError(400, 'Escolha débito ou crédito');
    if (cardType === 'credito') inst = int(b.installments, 'Parcelas', 1, 24);
  }
  const now = Date.now();
  db.exec('BEGIN');
  try {
    db.prepare('UPDATE products SET qty = qty - ?, updated_at = ? WHERE id = ?').run(qty, now, prod.id);
    const r = db.prepare(`INSERT INTO sales (product_id, product_name, qty, unit_price_cents, list_price_cents, unit_cost_cents,
        total_cents, payment, card_type, installments, user_id, user_name, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(prod.id, prod.name, qty, unit, prod.price_cents, prod.cost_cents, unit * qty, payment, cardType, inst, u.id, u.name, now);
    db.exec('COMMIT');
    send(res, 201, db.prepare('SELECT * FROM sales WHERE id = ?').get(r.lastInsertRowid));
  } catch (e) { db.exec('ROLLBACK'); throw e; }
});

route('GET', '/api/sales', async (req, res, p, q) => {
  requireUser(req);
  const [from, to] = rangeFromQuery(q);
  send(res, 200, db.prepare('SELECT * FROM sales WHERE created_at >= ? AND created_at < ? ORDER BY created_at DESC').all(from, to));
});

// Cancelar venda (devolve ao estoque)
route('DELETE', '/api/sales/:id', async (req, res, p) => {
  requireAdmin(req);
  const sale = db.prepare('SELECT * FROM sales WHERE id = ?').get(p.id);
  if (!sale) throw new HttpError(404, 'Venda não encontrada');
  db.exec('BEGIN');
  try {
    db.prepare('UPDATE products SET qty = qty + ?, updated_at = ? WHERE id = ?').run(sale.qty, Date.now(), sale.product_id);
    db.prepare('DELETE FROM sales WHERE id = ?').run(sale.id);
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  send(res, 200, { ok: true });
});

// Usuários (somente admin)
route('GET', '/api/users', async (req, res) => {
  requireAdmin(req);
  send(res, 200, db.prepare('SELECT * FROM users ORDER BY name COLLATE NOCASE').all().map(publicUser));
});

route('POST', '/api/users', async (req, res) => {
  requireAdmin(req);
  const b = await readJson(req);
  const name = str(b.name, 'Nome');
  const username = str(b.username, 'Usuário', 40).toLowerCase();
  if (!/^[a-z0-9._-]+$/.test(username)) throw new HttpError(400, 'Usuário: use só letras, números, ponto, traço ou _');
  const pw = String(b.password || '');
  if (pw.length < 6) throw new HttpError(400, 'A senha precisa ter pelo menos 6 caracteres');
  const role = b.role === 'admin' ? 'admin' : 'user';
  if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(username)) throw new HttpError(400, 'Esse usuário já existe');
  const r = db.prepare('INSERT INTO users (name, username, pass_hash, role, must_change, created_at) VALUES (?,?,?,?,?,?)')
    .run(name, username, hashPassword(pw), role, b.must_change ? 1 : 0, Date.now());
  send(res, 201, publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(r.lastInsertRowid)));
});

function adminCount() { return db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin'").get().n; }

route('PUT', '/api/users/:id', async (req, res, p) => {
  const me = requireAdmin(req);
  const b = await readJson(req);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(p.id);
  if (!user) throw new HttpError(404, 'Usuário não encontrado');
  const name = str(b.name, 'Nome');
  const username = str(b.username, 'Usuário', 40).toLowerCase();
  if (!/^[a-z0-9._-]+$/.test(username)) throw new HttpError(400, 'Usuário: use só letras, números, ponto, traço ou _');
  if (db.prepare('SELECT 1 FROM users WHERE username = ? AND id <> ?').get(username, user.id)) throw new HttpError(400, 'Esse usuário já existe');
  const role = b.role === 'admin' ? 'admin' : 'user';
  if (user.role === 'admin' && role !== 'admin' && adminCount() <= 1) throw new HttpError(400, 'Precisa existir pelo menos um administrador');
  if (user.id === me.id && role !== 'admin') throw new HttpError(400, 'Você não pode tirar seu próprio acesso de administrador');
  db.prepare('UPDATE users SET name = ?, username = ?, role = ? WHERE id = ?').run(name, username, role, user.id);
  if (b.password) {
    const pw = String(b.password);
    if (pw.length < 6) throw new HttpError(400, 'A senha precisa ter pelo menos 6 caracteres');
    db.prepare('UPDATE users SET pass_hash = ?, must_change = ? WHERE id = ?').run(hashPassword(pw), b.must_change ? 1 : 0, user.id);
    if (user.id !== me.id) db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id);
  }
  send(res, 200, publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(user.id)));
});

route('DELETE', '/api/users/:id', async (req, res, p) => {
  const me = requireAdmin(req);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(p.id);
  if (!user) throw new HttpError(404, 'Usuário não encontrado');
  if (user.id === me.id) throw new HttpError(400, 'Você não pode excluir a si mesmo');
  if (user.role === 'admin' && adminCount() <= 1) throw new HttpError(400, 'Precisa existir pelo menos um administrador');
  db.prepare('DELETE FROM users WHERE id = ?').run(user.id);
  send(res, 200, { ok: true });
});

// ---------- Arquivos do site ----------
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
};

function serveStatic(req, res, pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel === '/') rel = '/index.html';
  const file = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!file.startsWith(PUBLIC_DIR)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) {
      // Qualquer rota desconhecida abre o app
      return fs.readFile(path.join(PUBLIC_DIR, 'index.html'), (e2, html) => {
        if (e2) { res.writeHead(404); return res.end('Não encontrado'); }
        res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-cache' });
        res.end(html);
      });
    }
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  if (!url.pathname.startsWith('/api/')) return serveStatic(req, res, url.pathname);
  try {
    if (req.method !== 'GET' && !String(req.headers['content-type'] || '').includes('application/json') && req.method !== 'DELETE') {
      throw new HttpError(415, 'Formato inválido');
    }
    for (const r of routes) {
      if (r.method !== req.method) continue;
      const m = url.pathname.match(r.re);
      if (!m) continue;
      const params = {};
      r.keys.forEach((k, i) => { params[k] = Number(m[i + 1]); });
      return await r.handler(req, res, params, url.searchParams);
    }
    throw new HttpError(404, 'Rota não encontrada');
  } catch (e) {
    if (!(e instanceof HttpError)) console.error(e);
    send(res, e.status || 500, { error: e instanceof HttpError ? e.message : 'Erro interno no servidor' });
  }
});

server.listen(PORT, () => {
  console.log(`Parada Obrigatória rodando em http://localhost:${PORT}`);
});
