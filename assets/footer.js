// Base the copyright year on Tacoma, including for visitors in other time zones.
(() => {
  const label = document.querySelector('.site-footer [data-year]');
  if (!label) return;
  const pacificYear = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles', year: 'numeric'
  });
  let timer;
  function refreshYear() {
    clearTimeout(timer);
    const now = Date.now();
    const year = pacificYear.format(now);
    label.textContent = year;
    // January 1 at midnight in Tacoma is 08:00 UTC. Stay within browser timer limits.
    const nextYear = Date.UTC(Number(year) + 1, 0, 1, 8);
    timer = setTimeout(refreshYear, Math.min(2_000_000_000, Math.max(1, nextYear - now)));
  }
  refreshYear();
  window.addEventListener('pageshow', refreshYear);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refreshYear();
  });
})();
