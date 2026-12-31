const express = require('express');
const { rateLimit } = require('express-rate-limit');
const helmet = require('helmet');
const path = require('node:path');
const site = require('./controllers/site');

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(helmet({ contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } } }));
app.use(express.static(path.join(__dirname, 'public')));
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

app.use((err, req, res, next) => {
  if (err.status === 413 || err.status === 400) return res.status(err.status).send('Проверьте данные формы.');
  console.error(err);
  res.status(500).send('Ошибка сервера. Попробуйте ещё раз.');
});

if (require.main === module) {
  const port = process.env.PORT || 3000;
  app.listen(port, '0.0.0.0', () => console.log('Севернее — http://localhost:' + port));
}
module.exports = app;
