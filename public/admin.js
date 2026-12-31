for (const form of document.querySelectorAll('.actions')) {
  form.addEventListener('submit', event => {
    if (!confirm('Удалить эту запись? Вернуть её будет нельзя.')) event.preventDefault();
  });
}
