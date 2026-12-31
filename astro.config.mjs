// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import externalLinks from './src/integrations/external-links.mjs';
import selfHostImages from './src/integrations/self-host-images.mjs';
import { inlineScriptHashes } from './src/lib/csp.mjs';
import { withLastmod } from './src/lib/lastmod.mjs';

export default defineConfig({
  site: 'https://cameronwillia.ms',
  trailingSlash: 'never',
  // Inline every page's CSS (about 5 KB gzipped) so first paint doesn't wait on several tiny
  // stylesheet requests; vite's assetsInlineLimit: 0 below would otherwise keep them all external.
  build: { format: 'file', inlineStylesheets: 'always' },
  integrations: [mdx(), sitemap({ serialize: withLastmod() }), externalLinks({ site: 'https://cameronwillia.ms' }), selfHostImages()],
  fonts: [
    {
      name: 'Libre Franklin',
      cssVariable: '--font-libre-franklin',
      provider: fontProviders.fontsource(),
      weights: ['100 900'],
      styles: ['normal'],
      subsets: ['latin', 'latin-ext'],
      fallbacks: ['Franklin Gothic Medium', 'Helvetica Neue', 'Arial', 'sans-serif'],
    },
    {
      // Display face for the Bees theme only: declared but not preloaded, so visitors who get another
      // theme never download it.
      name: 'Cormorant Garamond',
      cssVariable: '--font-cormorant-garamond',
      provider: fontProviders.fontsource(),
      weights: [500, 600],
      styles: ['normal'],
      subsets: ['latin'],
      // No generated fallback rule (it would add weight to every page).
      optimizedFallbacks: false,
      fallbacks: ['Georgia', 'Times New Roman', 'serif'],
    },
    {
      // Display face for the Fabric theme only: declared but not preloaded, like Cormorant Garamond.
      name: 'Rye',
      cssVariable: '--font-rye',
      provider: fontProviders.fontsource(),
      weights: [400],
      styles: ['normal'],
      subsets: ['latin'],
      // No generated fallback rule (it would add weight to every page).
      optimizedFallbacks: false,
      fallbacks: ['Georgia', 'Times New Roman', 'serif'],
    },
    {
      // Display face for the Now title in the Fabric theme only: declared but not preloaded.
      name: 'Pinyon Script',
      cssVariable: '--font-pinyon-script',
      provider: fontProviders.fontsource(),
      weights: [400],
      styles: ['normal'],
      subsets: ['latin'],
      // No generated fallback rule (it would add weight to every page).
      optimizedFallbacks: false,
      fallbacks: ['Georgia', 'Times New Roman', 'serif'],
    },
    {
      // Display face for the Resume title in the Fabric theme only: declared but not preloaded.
      name: 'Caprasimo',
      cssVariable: '--font-caprasimo',
      provider: fontProviders.fontsource(),
      weights: [400],
      styles: ['normal'],
      subsets: ['latin'],
      // No generated fallback rule (it would add weight to every page).
      optimizedFallbacks: false,
      fallbacks: ['Georgia', 'Times New Roman', 'serif'],
    },
  ],
  security: {
    csp: {
      scriptDirective: {
        resources: ["'self'", "'inline-speculation-rules'"],
        hashes: inlineScriptHashes(),
      },
    },
  },
  vite: {
    build: {
      assetsInlineLimit: 0,
    },
    server: {
      allowedHosts: ['.orb.local'],
    },
  },
});
