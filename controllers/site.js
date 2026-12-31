const store = require('../models/store');
const { getWeather } = require('../services/weather');

function home(req, res) {
  res.render('home', {
    photos: store.read('photos'),
    news: store.newsByDate(),
    series: store.series
  });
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

module.exports = { home, weather };
