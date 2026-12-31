const store = require('../models/store');
const { getWeather } = require('../services/weather');

function home(req, res) {
  res.render('home', {
    photos: store.read('photos'),
    news: store.newsByDate(),
    series: store.series
  });
}

function feedback(req, res) {
  const fields = req.body || {};
  if (![fields.name, fields.email, fields.message].every(value => typeof value === 'string')) {
    return res.status(400).json({ error: 'Заполните все поля.' });
  }
  const name = fields.name.trim();
  const email = fields.email.trim();
  const message = fields.message.trim();
  if (name.length < 2 || name.length > 80 || message.length < 5 || message.length > 2000 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return res.status(400).json({ error: 'Проверьте имя, адрес почты и текст сообщения.' });
  }
  store.add('messages', { name, email, message, date: new Date().toISOString() });
  res.status(201).json({ success: true });
}

async function weather(req, res) {
  const place = store.series.find(item => item.id === req.params.id);
  if (!place) return res.sendStatus(404);
  try {
    res.json(await getWeather(place));
  } catch {
    res.status(503).json({ error: 'Сейчас нет данных о погоде' });
  }
}

module.exports = { home, feedback, weather };
