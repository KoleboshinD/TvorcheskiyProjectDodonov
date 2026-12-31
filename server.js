const express = require('express');
const session = require('express-session');
const { rateLimit } = require('express-rate-limit');
const multer = require('multer');
const helmet = require('helmet');
const { randomBytes } = require('node:crypto');
const path = require('node:path');
const site = require('./controllers/site');
const admin = require('./controllers/admin');
const auth = require('./controllers/auth');

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(helmet({ contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } } }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(admin.uploads));
app.use(express.json({ limit: '32kb' }));
app.use(express.urlencoded({ extended: false, limit: '80kb' }));

// Общедоступные страницы и данные.
app.get('/', site.home);
app.get('/api/weather/:id', site.weather);
const feedbackLimit = rateLimit({
  windowMs: 60_000, limit: 5,
  message: { error: 'Слишком много сообщений. Подождите минуту.' }
});
app.post('/api/feedback', feedbackLimit, site.feedback);

// Сеанс понадобится только для входа и действий администратора.
app.use('/admin', session({
  name: 'severnee.sid',
  secret: randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: { path: '/admin', httpOnly: true, sameSite: 'lax', secure: 'auto', maxAge: 2 * 60 * 60 * 1000 }
}));
app.use('/admin', auth.token);
const loginLimit = rateLimit({
  windowMs: 10 * 60_000, limit: 8, skipSuccessfulRequests: true,
  handler: (req, res) => res.status(429).render('login', { error: 'Слишком много попыток. Подождите 10 минут.' })
});
app.get('/admin/login', (req, res) => res.render('login', { error: '' }));
app.post('/admin/login', loginLimit, auth.checkToken, auth.login);

// Все маршруты ниже этой проверки требуют входа.
app.use('/admin', auth.requireAdmin);
const upload = multer({ limits: { fileSize: 5 * 1024 * 1024, fields: 8, files: 1 } });
app.get('/admin', admin.dashboard);
app.post('/admin/logout', auth.checkToken, auth.logout);
app.post('/admin/news', auth.checkToken, admin.saveNews);
app.post('/admin/photos', upload.single('image'), auth.checkToken, admin.savePhoto);
app.post('/admin/:list/:id/delete', auth.checkToken, admin.remove);

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    req.session.notice = 'Загрузите один снимок размером до 5 МБ.';
    return res.redirect(303, '/admin?tab=photos');
  }
  if (err.status === 413 || err.status === 400) return res.status(err.status).send('Проверьте данные формы.');
  console.error(err);
  res.status(500).send('Ошибка сервера. Попробуйте ещё раз.');
});

if (require.main === module) {
  const port = process.env.PORT || 3000;
  app.listen(port, '0.0.0.0', () => console.log('Севернее — http://localhost:' + port));
}
module.exports = app;
