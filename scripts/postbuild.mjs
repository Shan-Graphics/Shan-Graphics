// After the build: make GitHub Pages open the site for any address (404.html) and skip Jekyll (.nojekyll)
import { copyFileSync, writeFileSync } from 'node:fs'
copyFileSync('dist/index.html', 'dist/404.html')
writeFileSync('dist/.nojekyll', '')
console.log('postbuild: 404.html and .nojekyll added')
