// Files in the public folder (logo, icons) are found through the site's base address,
// so the same code works on GitHub Pages (user.github.io/repo/) and on a domain of its own.
export const asset = (name) => import.meta.env.BASE_URL + String(name).replace(/^\//, '')
