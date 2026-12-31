// Три изменяемых списка хранятся в отдельных JSON-файлах.
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const folder = process.env.DATA_DIR || path.join(__dirname, '../data');
const series = require('../data/series.json');

function read(list) {
  const file = path.join(folder, list + '.json');
  if (list === 'messages' && !fs.existsSync(file)) return [];
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function save(list, items) {
  const file = path.join(folder, list + '.json');
  // Сначала полностью записываем новый файл, затем заменяем старый.
  fs.writeFileSync(file + '.tmp', JSON.stringify(items, null, 2), { mode: 0o600 });
  fs.renameSync(file + '.tmp', file);
}

function add(list, fields) {
  const items = read(list);
  items.unshift({ id: randomUUID(), ...fields });
  save(list, items);
}

function update(list, id, fields) {
  const items = read(list);
  const item = items.find(row => row.id === id);
  if (!item) return false;
  Object.assign(item, fields);
  save(list, items);
  return true;
}

function remove(list, id) {
  const items = read(list);
  const deleted = items.find(item => item.id === id);
  if (deleted) save(list, items.filter(item => item.id !== id));
  return deleted;
}

function newsByDate() {
  return read('news').sort((a, b) => b.date.localeCompare(a.date));
}

module.exports = { folder, series, read, add, update, remove, newsByDate };
