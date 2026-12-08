/**
 * Disclosure rows (experience ledger, project index).
 * Height animates through a CSS grid-rows transition; closed panels are inert.
 * `onSettled` fires when a panel finishes resizing, so scroll-driven scenes can re-measure.
 */
export function initAccordion(itemSelector, { rowSelector, panelSelector, openFirst = false, single = true, onSettled } = {}) {
  const items = [...document.querySelectorAll(itemSelector)];
  const set = (item, open) => {
    item.classList.toggle('is-open', open);
    item.querySelector(rowSelector).setAttribute('aria-expanded', String(open));
    item.querySelector(panelSelector).inert = !open;
  };
  items.forEach((item, i) => {
    const panel = item.querySelector(panelSelector);
    const initiallyOpen = openFirst && i === 0;
    if (initiallyOpen) {
      // Open without animating, so the page height is final before anything measures it.
      panel.style.transition = 'none';
      set(item, true);
      void panel.offsetHeight;
      requestAnimationFrame(() => { panel.style.transition = ''; });
    } else {
      set(item, false);
    }
    panel.addEventListener('transitionend', (e) => {
      if (e.target === panel && e.propertyName === 'grid-template-rows') onSettled?.();
    });
    item.querySelector(rowSelector).addEventListener('click', () => {
      const open = !item.classList.contains('is-open');
      if (single && open) items.forEach((other) => other !== item && set(other, false));
      set(item, open);
    });
  });
  return items;
}
