const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

// Используем отдельную папку, чтобы тесты не меняли сайт.
const dir = fs.mkdtempSync(path.join(__dirname, 'temp-'));
process.env.DATA_DIR = dir;
process.env.ADMIN_PASSWORD = randomUUID();
for (const list of ['news', 'photos', 'messages']) {
  fs.writeFileSync(path.join(dir, list + '.json'), '[]');
}
const app = require('../server');
const store = require('../models/store');
const server = app.listen(0);
const url = 'http://127.0.0.1:' + server.address().port;
after(() => {
  server.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

let cookie = '';
let token = '';
async function admin(route, fields) {
  const options = { headers: { cookie }, redirect: 'manual' };
  if (fields) {
    options.method = 'POST';
    options.body = fields instanceof FormData ? fields : new URLSearchParams({ token, ...fields });
  }
  const response = await fetch(url + '/admin' + route, options);
  cookie = response.headers.get('set-cookie')?.split(';')[0] || cookie;
  return response;
}
async function readToken(page) {
  const html = await page.text();
  token = html.match(/name="token" value="([^"]+)"/)[1];
}

test('Гостю недоступны админка, её команды и файлы данных', async () => {
  assert.equal((await admin('')).headers.get('location'), '/admin/login');
  assert.equal((await admin('/news', { title: 'Тест' })).status, 303);
  assert.equal(store.read('news').length, 0);
  assert.equal((await fetch(url + '/data/messages.json')).status, 404);
  assert.equal((await fetch(url + '/.env')).status, 404);
});

test('Форма отклоняет неверный адрес и сохраняет корректное обращение', async () => {
  const post = email => fetch(url + '/api/feedback', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Лена', email, message: 'Можно заказать отпечаток?' })
  });
  assert.equal((await post('no-address')).status, 400);
  assert.equal((await post('test@example.com')).status, 201);
  assert.equal(store.read('messages').length, 1);
  assert.doesNotMatch(await (await fetch(url)).text(), /test@example.com/);
});

test('Пароль, сессия и токен формы', async () => {
  await readToken(await admin('/login'));
  assert.equal((await admin('/login', { password: 'wrong' })).status, 401);
  assert.equal((await admin('/login', { password: process.env.ADMIN_PASSWORD })).status, 303);
  await readToken(await admin(''));
  assert.equal((await admin('/news', { token: 'wrong' })).status, 403);
  const inbox = await admin('?tab=messages');
  assert.match(await inbox.text(), /test@example.com/);
});

test('Админка отклоняет несуществующую дату публикации', async () => {
  const before = store.read('news');
  const response = await admin('/news', { title: 'Весна', date: '2026-02-30', text: 'Тест даты' });
  assert.equal(response.status, 303);
  assert.equal(response.headers.get('location'), '/admin?tab=news');
  assert.deepEqual(store.read('news'), before);
  assert.match(await (await admin('?tab=news')).text(), /Проверьте заголовок, текст и дату/);
});

test('Создание, вывод, правка и удаление новости', async () => {
  const fields = { title: 'Весна', date: '2026-03-01', text: 'Рассвет <на озере>' };
  await admin('/news', fields);
  const [article] = store.read('news');
  assert.equal(article.title, fields.title);
  assert.match(await (await fetch(url)).text(), /Рассвет &lt;на озере&gt;/);
  await admin('/news', { ...fields, id: article.id, title: 'Рассвет' });
  assert.equal(store.read('news')[0].title, 'Рассвет');
  await admin('/news/' + article.id + '/delete', {});
  assert.equal(store.read('news').length, 0);
});

test('Загрузка, смена серии и удаление снимка', async () => {
  const image = fs.readFileSync(path.join(__dirname, '../public/images/ice-sm.jpg'));
  const form = new FormData();
  form.set('token', token);
  form.set('series', 'baikal');
  form.set('title', 'Лёд');
  form.set('image', new Blob([image]), 'test.jpg');
  await admin('/photos', form);
  const [photo] = store.read('photos');
  assert.equal((await fetch(url + photo.src)).status, 200);
  await admin('/photos', { title: 'Грот', series: 'altai', id: photo.id });
  assert.equal(store.read('photos')[0].series, 'altai');
  await admin('/photos/' + photo.id + '/delete', {});
  assert.equal((await fetch(url + photo.src)).status, 404);
});

test('После выхода защищённая страница снова требует пароль', async () => {
  await admin('/logout', {});
  assert.equal((await admin('?tab=messages')).headers.get('location'), '/admin/login');
});
