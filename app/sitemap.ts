import type { MetadataRoute } from 'next';
import { REGIONS_DATASET } from '@/entities/region';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://fireproject.vercel.app';
const AGE_GROUP_SLUGS = ['20s', '30s', '40s', '50s', '60s'] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const regionEntries: MetadataRoute.Sitemap = REGIONS_DATASET.map((region) => ({
    url: `${SITE_URL}/region/${region.id}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.85,
  }));

  const rankEntries: MetadataRoute.Sitemap = AGE_GROUP_SLUGS.map((slug) => ({
    url: `${SITE_URL}/rank/${slug}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.9,
  }));

  return [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/projection`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/backtest`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/arbitrage`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/methodology`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/privacy`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/terms`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    ...rankEntries,
    ...regionEntries,
  ];
}
