const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const store = require('../models/store');

const uploads = path.join(store.folder, 'uploads');
fs.mkdirSync(uploads, { recursive: true });

function dashboard(req, res) {
  const tabs = ['news', 'photos', 'messages'];
  const tab = tabs.includes(req.query.tab) ? req.query.tab : 'news';
  const items = tab === 'news' ? store.newsByDate() : store.read(tab);
  const edit = items.find(row => row.id === req.query.edit);
  res.render('admin', { tab, items, edit, series: store.series, notice: req.session.notice });
  delete req.session.notice;
}

function finish(req, res, tab, notice) {
  req.session.notice = notice;
  res.redirect(303, '/admin?tab=' + tab);
}

function saveNews(req, res) {
  const { id, date } = req.body;
  const title = req.body.title?.trim();
  const text = req.body.text?.trim();
  const day = new Date(date);
  if (!title || title.length > 120 || !text || text.length > 5000 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(day) || day.toISOString().slice(0, 10) !== date) {
    return finish(req, res, 'news', 'Проверьте заголовок, текст и дату.');
  }
  if (id) {
    if (!store.update('news', id, { title, date, text })) return res.sendStatus(404);
  } else {
    store.add('news', { title, date, text });
  }
  finish(req, res, 'news', 'Новость сохранена.');
}

// Проверяем первые байты файла. Имя для хранения создаём сами.
function imageExtension(buffer) {
  if (buffer.subarray(0, 3).toString('hex') === 'ffd8ff') return 'jpg';
  if (buffer.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'png';
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'webp';
}

function deleteUpload(photo) {
  if (photo?.src.startsWith('/uploads/')) {
    fs.rmSync(path.join(uploads, path.basename(photo.src)), { force: true });
  }
}

function savePhoto(req, res) {
  const { id, series } = req.body;
  const title = req.body.title?.trim();
  const author = req.body.author?.trim() || '';
  const old = store.read('photos').find(row => row.id === id);
  if (id && !old) return res.sendStatus(404);
  if (!title || title.length > 90 || author.length > 80 ||
      !store.series.some(place => place.id === series) || (!req.file && !old)) {
    return finish(req, res, 'photos', 'Проверьте подпись, серию и файл.');
  }

  const fields = { title, series, author };
  if (req.file) {
    const ext = imageExtension(req.file.buffer);
    if (!ext) return finish(req, res, 'photos', 'Выберите изображение JPEG, PNG или WebP.');
    const filename = crypto.randomUUID() + '.' + ext;
    fs.writeFileSync(path.join(uploads, filename), req.file.buffer);
    fields.src = '/uploads/' + filename;
    fields.thumb = fields.src;
  }

  if (old) {
    store.update('photos', id, fields);
    if (req.file) deleteUpload(old);
  } else {
    store.add('photos', fields);
  }
  finish(req, res, 'photos', 'Фотография сохранена.');
}

function remove(req, res) {
  const { list, id } = req.params;
  if (!['news', 'photos', 'messages'].includes(list)) return res.sendStatus(404);
  const item = store.remove(list, id);
  if (!item) return res.sendStatus(404);
  if (list === 'photos') deleteUpload(item);
  finish(req, res, list, 'Запись удалена.');
}

module.exports = { dashboard, saveNews, savePhoto, remove, uploads };
