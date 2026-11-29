import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { existsSync, readFileSync } from 'node:fs'

// The site works out its own web address, so nothing has to be set by hand:
//  - built by GitHub Actions: https://OWNER.github.io/REPOSITORY/  (or the custom domain, if a file public/CNAME exists)
//  - built on your own computer: the root of a domain
const [owner, repo] = (process.env.GITHUB_REPOSITORY || '').split('/')
const onGithub = !!process.env.GITHUB_ACTIONS && !!repo
const customDomain = existsSync('public/CNAME') ? readFileSync('public/CNAME', 'utf8').trim() : ''
const base = process.env.VITE_BASE || (onGithub && !customDomain ? `/${repo}/` : '/')
const site = process.env.VITE_SITE_URL || (customDomain ? `https://${customDomain}/` : onGithub ? `https://${owner}.github.io${base}` : 'http://localhost:4173/')
process.env.VITE_SITE_URL = site

// robots.txt and sitemap.xml are written with the real address
function searchFiles() {
  return {
    name: 'search-files',
    generateBundle() {
      const pages = base === '/' ? ['', 'services', 'portfolio', 'order', 'about'] : ['']
      const day = new Date().toISOString().slice(0, 10)
      const urls = pages.map((p) => `  <url><loc>${site}${p}</loc><lastmod>${day}</lastmod><priority>${p ? '0.8' : '1.0'}</priority></url>`).join('\n')
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n` })
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: ${site}sitemap.xml\n` })
    },
  }
}

export default defineConfig({
  base,
  plugins: [react(), searchFiles()],
  build: {
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: 'firebase', test: /node_modules[\\/](firebase|@firebase)/ }],
        },
      },
    },
  },
})
