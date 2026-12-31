const { test } = require('node:test');
const assert = require('node:assert/strict');
const { getWeather } = require('../services/weather');

const forecast = {
  current: { temperature_2m: 12.6, weather_code: 3, is_day: 1 },
  daily: { sunset: ['2026-06-01T21:15'] }
};

test('Погода округляется, а кэш хранится отдельно для каждой серии', async t => {
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json(forecast));
  const place = { id: 'one', latitude: 56, longitude: 160 };
  const expected = { temperature: 13, code: 3, day: 1, sunset: '21:15' };
  assert.deepEqual(await getWeather(place), expected);
  assert.deepEqual(await getWeather(place), expected);
  assert.equal(request.mock.callCount(), 1);
  await getWeather({ id: 'two', latitude: 50, longitude: 87 });
  assert.equal(request.mock.callCount(), 2);
});

test('После ошибки сервиса следующий запрос повторно получает прогноз', async t => {
  const place = { id: 'retry', latitude: 51, longitude: 104 };
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json(forecast));
  request.mock.mockImplementationOnce(async () => new Response(null, { status: 503 }));
  await assert.rejects(getWeather(place), /Open-Meteo: 503/);
  assert.equal((await getWeather(place)).sunset, '21:15');
});
