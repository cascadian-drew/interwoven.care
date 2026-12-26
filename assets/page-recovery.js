// Static-host fallback: recover capitalization variants of known public pages.
(() => {
  const publicPages = ['/', '/WinterHolidayResources/', '/piercecountyresources/',
    '/philosophy/', '/pricing/', '/pricing-examples/', '/client-inquiry/'];
  let requested;
  try {
    requested = decodeURIComponent(window.location.pathname);
  } catch {
    return;
  }
  const normalized = requested.replace(/\/index\.html$/i, '/').replace(/\/$/, '').toLowerCase();
  const canonical = publicPages.find(page => page.replace(/\/$/, '').toLowerCase() === normalized);
  if (canonical && requested !== canonical) {
    window.location.replace(canonical + window.location.search + window.location.hash);
  }
})();
