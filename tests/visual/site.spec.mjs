// Visual regression tests: full-page screenshots of the built site across the three site themes
// (Bauhaus, Bees, Fabric, Skies), light and dark, desktop and phone.
//
// Everything that varies run to run is pinned: the New York clock (fixed time), the per-session art
// shuffle (seeded Math.random), animations (reduced motion), lazy images (forced eager) and content that
// comes from the network or the calendar (Goodreads, Apple Music, the footer year), which is masked.
import { expect, test } from '@playwright/test';

const DESKTOP = { width: 1280, height: 800 };
const PHONE = { width: 390, height: 844 };

const THEMES = ['bauhaus', 'bees', 'fabric', 'skies'];
const SCHEMES = ['light', 'dark'];

const INNER = [
  ['resume', '/resume'],
  ['projects', '/projects'],
  ['thoughts', '/thoughts'],
  ['thought', '/thoughts/who-is-code-style-for'],
  ['about', '/about'],
  ['now', '/now'],
  ['404', '/this-page-does-not-exist'],
];

/** Open a page in a fixed, repeatable state and wait for it to settle. */
async function open(page, path, { theme }) {
  await page.clock.setFixedTime(new Date('2026-12-10T15:00:00Z'));
  await page.addInitScript(
    ({ theme }) => {
      // Seeded random numbers, so the tiles' art gets the same arrangement every run.
      let a = 0x2f6e2b1;
      Math.random = () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      try {
        if (theme === 'bauhaus') sessionStorage.removeItem('site-theme');
        else sessionStorage.setItem('site-theme', theme);
      } catch {}
    },
    { theme },
  );
  await page.goto(path, { waitUntil: 'load' });
  await page.evaluate(async () => {
    document.querySelectorAll('img[loading="lazy"]').forEach((img) => (img.loading = 'eager'));
    await document.fonts.ready;
    await Promise.all([...document.images].map((img) => img.decode().catch(() => {})));
  });
}

const masks = (page) => [
  page.locator('.reading, .listening'), // live from Goodreads and Apple Music
  page.locator('.site-footer small'), // the year changes
];

// Full-page captures leave the sticky footer where it sits in the viewport, in the middle of the page and
// over the content, so put it back in the flow first (setting styles from script is allowed by the CSP).
const shot = async (page, name, options = {}) => {
  if (options.fullPage) {
    await page.evaluate(() => {
      const footer = document.querySelector('.site-footer');
      if (footer) footer.style.position = 'static';
    });
  }
  await expect(page).toHaveScreenshot(`${name}.png`, { mask: masks(page), maskColor: '#8a8a8a', ...options });
};

// The homepage: every theme, light and dark, desktop and phone.
for (const theme of THEMES) {
  for (const scheme of SCHEMES) {
    test.describe(`home · ${theme} · ${scheme}`, () => {
      test.use({ colorScheme: scheme });

      test('desktop', async ({ page }) => {
        await page.setViewportSize(DESKTOP);
        await open(page, '/', { theme });
        await shot(page, `home-${theme}-${scheme}-desktop`);
      });

      test('phone', async ({ page }) => {
        await page.setViewportSize(PHONE);
        await open(page, '/', { theme });
        await shot(page, `home-${theme}-${scheme}-phone`, { fullPage: true });
      });
    });
  }
}

// Inner pages in Bauhaus (the default): light on desktop, plus dark and phone for the two page shapes
// that differ most (a hero with a long list, and prose).
test.describe('inner pages · bauhaus', () => {
  for (const [name, path] of INNER) {
    test(`${name} · light desktop`, async ({ page }) => {
      await page.setViewportSize(DESKTOP);
      await open(page, path, { theme: 'bauhaus' });
      await shot(page, `${name}-bauhaus-light-desktop`, { fullPage: true });
    });
  }

  for (const name of ['resume', 'thought', 'about']) {
    const path = INNER.find(([n]) => n === name)[1];

    test(`${name} · light phone`, async ({ page }) => {
      await page.setViewportSize(PHONE);
      await open(page, path, { theme: 'bauhaus' });
      await shot(page, `${name}-bauhaus-light-phone`, { fullPage: true });
    });
  }

  // A project with a strip of phone screenshots, which once pushed the page wider than the screen.
  test('project · light phone', async ({ page }) => {
    await page.setViewportSize(PHONE);
    await open(page, '/projects/photo-booth', { theme: 'bauhaus' });
    await shot(page, 'project-bauhaus-light-phone', { fullPage: true });
  });
});

test.describe('inner pages · bauhaus · dark', () => {
  test.use({ colorScheme: 'dark' });

  for (const name of ['resume', 'thought']) {
    const path = INNER.find(([n]) => n === name)[1];

    test(`${name} · dark desktop`, async ({ page }) => {
      await page.setViewportSize(DESKTOP);
      await open(page, path, { theme: 'bauhaus' });
      await shot(page, `${name}-bauhaus-dark-desktop`, { fullPage: true });
    });
  }
});

// The other themes restyle section heroes and prose, so check one of each.
for (const theme of ['bees', 'fabric', 'skies']) {
  test.describe(`inner pages · ${theme}`, () => {
    for (const name of ['resume', 'thought']) {
      const path = INNER.find(([n]) => n === name)[1];

      test(`${name} · light desktop`, async ({ page }) => {
        await page.setViewportSize(DESKTOP);
        await open(page, path, { theme });
        await shot(page, `${name}-${theme}-light-desktop`, { fullPage: true });
      });
    }
  });
}

// Fabric's care-label tag, shown on hover (with reduced motion it fades in without the swing).
test('fabric tile hover shows the care-label tag', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await open(page, '/', { theme: 'fabric' });
  await page.locator('.tile[data-section="projects"]').hover();
  await page.waitForTimeout(400);
  await shot(page, 'home-fabric-light-desktop-hover-projects');
});
