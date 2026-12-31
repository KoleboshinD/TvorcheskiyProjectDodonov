const { test } = require('node:test');
const assert = require('node:assert/strict');
const store = require('../models/store');
const { feedback } = require('../controllers/site');

function send(body) {
  const res = {
    status(code) { this.code = code; return this; },
    json() { return this.code; }
  };
  feedback({ body }, res);
  return res.code;
}

test('Форма удаляет пробелы по краям полей перед сохранением', t => {
  const add = t.mock.method(store, 'add', () => {});
  assert.equal(send({ name: ' Анна ', email: ' a@example.org ', message: ' Привет! ' }), 201);
  const [list, row] = add.mock.calls[0].arguments;
  assert.equal(list, 'messages');
  assert.equal(row.name, 'Анна');
  assert.equal(row.email, 'a@example.org');
  assert.equal(row.message, 'Привет!');
});

test('Пустой текст и превышение лимита не приводят к записи', t => {
  const add = t.mock.method(store, 'add', () => {});
  for (const message of ['     ', 'а'.repeat(2001)]) {
    assert.equal(send({ name: 'Анна', email: 'a@example.org', message }), 400);
  }
  assert.equal(add.mock.callCount(), 0);
});
