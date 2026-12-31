import React, { useState, useRef, useEffect } from 'react';
import Slider, { Arrow, useSlider } from './Slider';

function Viewer({ photos, start, close }) {
  const dialog = useRef(null);
  const { index, move, events } = useSlider(photos.length, start);
  const photo = photos[index];

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  return (
    <dialog ref={dialog} className="viewer" onClose={close} aria-label="Просмотр фотографий" {...events}>
      <button className="circle close" aria-label="Закрыть" onClick={() => dialog.current.close()}>×</button>
      <figure>
        <img src={photo.src} alt={photo.title} />
        <figcaption>
          <span>{photo.title}{photo.author && <small>Фото — {photo.author}</small>}</span>
          <span>{index + 1} / {photos.length}</span>
        </figcaption>
      </figure>
      {photos.length > 1 && <>
        <button className="circle prev" aria-label="Предыдущее фото" onClick={() => move(-1)}><Arrow left /></button>
        <button className="circle next" aria-label="Следующее фото" onClick={() => move(1)}><Arrow /></button>
      </>}
    </dialog>
  );
}

export default function Gallery({ photos, series }) {
  const [filter, setFilter] = useState('all');
  const [limit, setLimit] = useState(6);
  const [viewer, setViewer] = useState(null);

  // Серия без снимков не попадает в слайдер. Если обложку удалили, берём первый кадр.
  const places = [];
  for (const place of series) {
    const group = photos.filter(photo => photo.series === place.id);
    if (!group.length) continue;
    const cover = group.find(photo => photo.src === place.cover) || group[0];
    places.push({ ...place, cover: cover.src, photos: group });
  }

  const filters = [{ id: 'all', name: <><span>Все<span className="long-label"> фото</span></span></> }, ...places];
  const visible = filter === 'all' ? photos : photos.filter(photo => photo.series === filter);

  function openSeries(place) {
    const cover = place.photos.find(photo => photo.src === place.cover);
    const rest = place.photos.filter(photo => photo !== cover);
    setViewer({ photos: [cover, ...rest], start: 0 });
  }

  return (
    <>
      <Slider places={places} openSeries={openSeries} />
      <section id="gallery" className="wrap section">
        <div className="gallery-top">
          <h2>Галерея</h2>
          <div className="filters" aria-label="Фильтр по региону" role="group">
            {filters.map(item =>
              <button key={item.id} aria-pressed={filter === item.id}
                onClick={() => { setFilter(item.id); setLimit(6); }}>
                {item.name}
              </button>
            )}
          </div>
        </div>
        {!photos.length && <p>Первые фотографии появятся здесь.</p>}
        <div className="photos">
          {visible.slice(0, limit).map((photo, index) =>
            <button key={photo.id} className="photo" onClick={() => setViewer({ photos: visible, start: index })}>
              <img src={photo.thumb} loading="lazy" alt="" />
              <span className="caption">{photo.title}</span>
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                <path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6"/>
              </svg>
            </button>
          )}
        </div>
        {limit < visible.length && <button className="button more" onClick={() => setLimit(limit + 6)}>Показать ещё <span>+</span></button>}
      </section>
      {viewer && <Viewer {...viewer} close={() => setViewer(null)} />}
    </>
  );
}
