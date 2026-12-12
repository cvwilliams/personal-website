// Scripts only the Bees theme needs, fetched when it's on, so the other themes don't download them.
const root = document.documentElement;
const load = () => {
  if (root.dataset.siteTheme !== 'bees') return;
  if (document.querySelector('.bee-sky')) import('./bee-sky');
  if (document.querySelector('.bees-art[data-bees="resume"]')) import('./jar-bees');
  if (document.querySelector('.tile .bees-art[data-bees="thoughts"]')) import('./pollen');
};
new MutationObserver(load).observe(root, { attributeFilter: ['data-site-theme'] });
load();
