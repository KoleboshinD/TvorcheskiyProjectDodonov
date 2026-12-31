const store = require('../models/store');

function home(req, res) {
  res.render('home', {
    photos: store.read('photos'),
    news: store.newsByDate(),
    series: store.series
  });
}

module.exports = { home };
