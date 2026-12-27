(() => {
  const album = document.querySelector('.field-lead');
  const frame = album.querySelector('[data-photo]');
  const picture = frame.querySelector('img');
  const controls = album.querySelectorAll('[data-view]');
  const title = album.querySelector('[aria-live]');
  controls.forEach(button => {
    button.addEventListener('click', () => {
      const caption = 'PP 无卤阻燃母粒 · ' + button.dataset.view;
      const source = button.querySelector('img').getAttribute('src');
      for (const item of controls) item.setAttribute('aria-pressed', String(item === button));
      picture.src = frame.href = source;
      picture.alt = frame.dataset.photo = caption;
      frame.setAttribute('aria-label', '查看图片，' + caption);
      title.textContent = button.dataset.view;
    });
  });
})();
