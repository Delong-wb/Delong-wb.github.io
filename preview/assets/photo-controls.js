// Use the active photo for the viewer. Keep the original close-ups and their attribution.
(() => {
  const frame = document.getElementById('product-photo');
  if (!frame || !frame.nextElementSibling?.matches('.photo-controls')) return;
  const controls = frame.nextElementSibling;
  const bag = document.getElementById('bag-photo');
  const figure = frame.closest('figure');
  const buttons = controls.querySelectorAll('button[data-angle]');
  controls.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.classList.contains('view-all')) {
      (bag && !bag.hidden ? bag : frame).click();
      return;
    }
    const showBag = bag && button.dataset.angle === 'bag';
    if (bag) {
      bag.hidden = !showBag;
      frame.hidden = showBag;
      figure.querySelector('.bag-caption').hidden = !showBag;
      figure.querySelector('.old-caption').hidden = showBag;
    }
    if (!showBag) frame.dataset.focus = button.dataset.angle;
    for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
  });
  controls.dataset.ready = 'true';
})();
