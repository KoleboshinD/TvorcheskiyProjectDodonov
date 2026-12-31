// Клиент Open-Meteo. Координаты берём только из нашего списка серий.
const cache = new Map();

async function getWeather(place) {
  const cached = cache.get(place.id);
  if (cached && Date.now() < cached.until) return cached.data;

  const params = new URLSearchParams({
    latitude: place.latitude,
    longitude: place.longitude,
    current: 'temperature_2m,weather_code,is_day',
    daily: 'sunset',
    timezone: 'auto',
    forecast_days: '1'
  });
  const url = 'https://api.open-meteo.com/v1/forecast?' + params;
  const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error('Open-Meteo: ' + response.status);

  const { current, daily } = await response.json();
  if (!Number.isFinite(current.temperature_2m) || !daily.sunset[0]) {
    throw new Error('Нет данных для прогноза');
  }
  const data = {
    temperature: Math.round(current.temperature_2m),
    code: current.weather_code,
    day: current.is_day,
    sunset: daily.sunset[0].slice(11, 16)
  };
  cache.set(place.id, { data, until: Date.now() + 15 * 60 * 1000 });
  return data;
}

module.exports = { getWeather };
