import React from 'react';
import { createRoot } from 'react-dom/client';
import Gallery from './Gallery';
import Feedback from './Feedback';

const root = document.getElementById('showcase');
const photos = JSON.parse(root.dataset.photos);
const series = JSON.parse(root.dataset.series);
createRoot(root).render(<Gallery photos={photos} series={series} />);
createRoot(document.getElementById('feedback')).render(<Feedback />);

// Меню на небольших экранах.
const burger = document.getElementById('burger');
const header = document.getElementById('header');
function menu(open) {
  header.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', String(open));
}
burger.onclick = () => menu(!header.classList.contains('open'));
header.querySelectorAll('a').forEach(link => link.onclick = () => menu(false));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') menu(false);
});

// Подсветка текущего раздела.
const links = document.querySelectorAll('#menu a');
function highlight() {
  let active = links[0];
  for (const link of links) {
    const section = document.querySelector(link.hash);
    if (section && section.getBoundingClientRect().top <= 130) active = link;
  }
  for (const link of links) link.classList.toggle('active', link === active);
  header.classList.toggle('scrolled', window.scrollY > 50);
}
window.addEventListener('scroll', highlight, { passive: true });
window.addEventListener('load', () => {
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  highlight();
});
