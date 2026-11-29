/**
 * Content script: paints the warm overlay published by the service worker.
 * A multiply-blended layer scales each colour channel of the page, which is
 * exactly what a blue-light filter does.
 */
(() => {
  const ID = 'themewright-night-light';

  function apply(tint) {
    let overlay = document.getElementById(ID);
    if (!tint) {
      overlay?.remove();
      return;
    }
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = ID;
      overlay.style.cssText =
        'position:fixed;inset:0;z-index:2147483647;pointer-events:none;' +
        'mix-blend-mode:multiply;transition:background-color .6s ease';
      document.documentElement.append(overlay);
    }
    overlay.style.backgroundColor = tint;
  }

  chrome.storage.local.get('tint').then(({ tint }) => apply(tint));
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.tint) apply(changes.tint.newValue);
  });
})();
