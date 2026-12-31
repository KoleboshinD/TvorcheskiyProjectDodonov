import React, { useEffect, useState } from 'react';

function WeatherIcon({ code, day }) {
  // Упрощённое деление кодов погоды WMO на группы.
  if (code <= 1 && day) return <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></>;
  if (code <= 1) return <path d="M21 13A9 9 0 1 1 11 3a7.5 7.5 0 0 0 10 10Z"/>;
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return <path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4m10 0-1 4 4 1M4 14l4 1-1 4m10 0-1-4 4-1"/>;
  return <><path d="M7 16a5 5 0 1 1 1-10 6 6 0 0 1 11 3 3.5 3.5 0 0 1-.5 7Z"/>{code >= 51 && <path d="m8 19-1 2m6-2-1 2m6-2-1 2"/>}</>;
}

export default function Weather({ place }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/weather/' + place.id, { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(setData)
      .catch(() => {}); // Погода необязательна, фотографии останутся на экране.
    return () => controller.abort();
  }, [place.id]);

  if (!data) return null;
  return (
    <div className="weather" title={place.name + ' · местное время · Open-Meteo'}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><WeatherIcon code={data.code} day={data.day} /></svg>
      {data.temperature > 0 ? '+' : ''}{data.temperature}°C
      <span className="divider"></span>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M2 18h20M5 21h14M7 18a5 5 0 0 1 10 0M12 2v7M9 6l3 3 3-3M2 12l2 1m16 0 2-1"/>
      </svg>
      Закат в {data.sunset}
    </div>
  );
}
