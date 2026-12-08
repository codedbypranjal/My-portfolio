/** Live Nepal time (UTC+5:45) for the hero meta, menu and footer. */
export function initClock() {
  const nodes = document.querySelectorAll('[data-clock]');
  if (!nodes.length) return;
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kathmandu', hour: '2-digit', minute: '2-digit' });
  const render = () => {
    const t = fmt.format(new Date());
    nodes.forEach((n) => {
      n.textContent = n.dataset.clock === 'short' ? `NPT ${t}` : `Nepal · ${t} NPT`;
    });
  };
  render();
  setInterval(render, 20000);
}
