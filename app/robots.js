import { siteUrl } from '@/lib/session'

// Search engines may crawl the public site; not members' private pages, sign-in or the API
export default function robots() {
  const site = siteUrl()
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', '/me/', '/admin', '/link/', '/ads/preview'] }],
    sitemap: `${site}/sitemap.xml`,
    host: site,
  }
}
