(function () {
  const indexableHosts = new Set([
    'grupocomunicarte.com.ar',
    'www.grupocomunicarte.com.ar',
  ]);
  const hostname = window.location.hostname.toLowerCase();

  if (indexableHosts.has(hostname)) return;

  const robotsMeta = document.querySelector('meta[name="robots"]');
  if (robotsMeta) {
    robotsMeta.setAttribute('content', 'noindex, nofollow, noarchive');
  }
})();
