import React, { useRef, useState } from 'react';
import Weather from './Weather';

export function Arrow({ left = false }) {
  return (
    <svg className={left ? 'reverse' : ''} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12h18m-7-7 7 7-7 7"/>
    </svg>
  );
}

// Общая логика слайдера на главной и просмотра снимков во весь экран.
export function useSlider(count, start = 0) {
  const [index, setIndex] = useState(start);
  const touch = useRef(null);

  function move(step) {
    // После последнего элемента переходим к первому, и наоборот.
    setIndex(current => (current + step + count) % count);
  }

  const events = {
    onKeyDown(event) {
      if (event.key === 'ArrowLeft') move(-1);
      if (event.key === 'ArrowRight') move(1);
    },
    onTouchStart(event) {
      touch.current = event.touches.length === 1 ? event.touches[0] : null;
    },
    onTouchEnd(event) {
      if (!touch.current) return;
      const dx = event.changedTouches[0].clientX - touch.current.clientX;
      const dy = event.changedTouches[0].clientY - touch.current.clientY;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
      touch.current = null;
    }
  };
  return { index, move, events };
}

function number(value) {
  return String(value).padStart(2, '0');
}

export default function Slider({ places, openSeries }) {
  const { index, move, events } = useSlider(places.length);
  const place = places[index];

  if (!place) {
    return <section className="hero empty" id="home"><div className="wrap"><h1>Севернее</h1><p>Фотографии природы России</p></div></section>;
  }

  return (
    <section id="home" className="hero" aria-label="Серии фотографий" {...events}>
      <img key={place.cover} src={place.cover} alt="" fetchPriority="high"
        className={'landscape' + (place.cover === '/images/volcano.jpg' ? ' mirrored' : '')} />
      <div className="hero-content wrap">
        <div className="hero-copy" key={place.id} aria-live="polite">
          <div className="coordinates">
            <svg width="18" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
              <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>
            </svg>
            {place.latitude.toFixed(2)}° N, {place.longitude.toFixed(2)}° E
          </div>
          <h1>{place.name}</h1>
          <p>{place.description}</p>
          <button className="button view-series" onClick={() => openSeries(place)}>
            Смотреть серию <Arrow />
          </button>
        </div>
        <div className="hero-bottom">
          {places.length > 1 && <div className="slider-controls">
            <button className="circle" aria-label="Предыдущая серия" onClick={() => move(-1)}><Arrow left /></button>
            <button className="circle" aria-label="Следующая серия" onClick={() => move(1)}><Arrow /></button>
            <span className="counter">{number(index + 1)}
              <span className="track">{places.map((p, i) => <span className={i <= index ? 'filled' : ''} key={p.id} />)}</span>
              <span>{number(places.length)}</span>
            </span>
          </div>}
          <Weather key={place.id} place={place} />
        </div>
      </div>
    </section>
  );
}
