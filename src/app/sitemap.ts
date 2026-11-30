import type { MetadataRoute } from 'next';
import { termPages } from '@/lib/playbookLinks';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: 'https://btcballers.fit',          lastModified: new Date(), priority: 1.0 },
    { url: 'https://btcballers.fit/programs', lastModified: new Date(), priority: 0.9 },
    { url: 'https://btcballers.fit/playbook', lastModified: new Date(), priority: 0.8 },
    { url: 'https://btcballers.fit/iq',         lastModified: new Date(), priority: 0.8 },
    { url: 'https://btcballers.fit/chalkboard', lastModified: new Date(), priority: 0.8 },
    { url: 'https://btcballers.fit/lab',        lastModified: new Date(), priority: 0.8 },
    { url: 'https://btcballers.fit/progress',   lastModified: new Date(), priority: 0.5 },
    { url: 'https://btcballers.fit/study',      lastModified: new Date(), priority: 0.8 },
    { url: 'https://btcballers.fit/about',    lastModified: new Date(), priority: 0.7 },
    { url: 'https://btcballers.fit/contact',  lastModified: new Date(), priority: 0.7 },
    // a page per term
    ...termPages.map((t) => ({ url: `https://btcballers.fit/study/${t.id}`, lastModified: new Date(), priority: 0.6 })),
  ];
}
