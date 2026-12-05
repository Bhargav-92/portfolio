import type { MetadataRoute } from 'next'
export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/portfolio'].map((path) => ({ url: 'https://bhargavthakar.vercel.app' + path }))
}
