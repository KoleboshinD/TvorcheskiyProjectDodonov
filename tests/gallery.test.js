const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const photos = require('../data/photos.json');
const series = require('../data/series.json');

test('Снимки относятся к известным сериям, идентификаторы уникальны', () => {
  const ids = new Set(series.map(place => place.id));
  assert.equal(ids.size, series.length);
  assert.equal(new Set(photos.map(photo => photo.id)).size, photos.length);
  for (const photo of photos) assert.ok(ids.has(photo.series), photo.id);
});

test('Для каждого встроенного снимка есть оригинал и миниатюра', () => {
  for (const { src, thumb } of photos) {
    for (const file of [src, thumb]) {
      if (!file.startsWith('/images/')) continue;
      assert.ok(fs.statSync(path.join(__dirname, '../public', file)).size > 0, file);
    }
  }
});
