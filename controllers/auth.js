const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

// У каждой копии проекта свой пароль. Файл .env не попадает в public.
const envPath = path.join(__dirname, '../.env');
if (fs.existsSync(envPath)) process.loadEnvFile(envPath);
if (!process.env.ADMIN_PASSWORD && !fs.existsSync(envPath)) {
  const password = crypto.randomBytes(12).toString('base64url');
  fs.writeFileSync(envPath, 'ADMIN_PASSWORD=' + password + '\n', { mode: 0o600 });
  process.env.ADMIN_PASSWORD = password;
  console.log('Создан пароль администратора. Он записан в файле .env в папке проекта.');
}
if (!process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD.length < 10) {
  throw new Error('В .env нужен ADMIN_PASSWORD длиной от 10 символов.');
}

const salt = crypto.randomBytes(16);
const hash = crypto.scryptSync(process.env.ADMIN_PASSWORD, salt, 64);

function requireAdmin(req, res, next) {
  if (req.session.admin) return next();
  res.redirect(303, '/admin/login');
}

// Формы админки содержат случайный токен, известный только текущему сеансу.
function token(req, res, next) {
  if (!req.session.token) req.session.token = crypto.randomUUID();
  res.locals.token = req.session.token;
  res.set('Cache-Control', 'no-store');
  next();
}

function checkToken(req, res, next) {
  if (req.body?.token !== req.session.token) return res.status(403).send('Обновите страницу и повторите попытку.');
  next();
}

function login(req, res, next) {
  const password = String(req.body.password || '');
  const candidate = crypto.scryptSync(password, salt, 64);
  if (!crypto.timingSafeEqual(candidate, hash)) {
    return res.status(401).render('login', { error: 'Пароль не подошёл. Попробуйте ещё раз.' });
  }
  req.session.regenerate(error => {
    if (error) return next(error);
    req.session.admin = true;
    res.redirect(303, '/admin');
  });
}

function logout(req, res, next) {
  req.session.destroy(error => {
    if (error) return next(error);
    res.clearCookie('severnee.sid', { path: '/admin' });
    res.redirect(303, '/');
  });
}

module.exports = { login, logout, token, checkToken, requireAdmin };
