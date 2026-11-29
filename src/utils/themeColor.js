// The colour of the browser's own bars (status bar, address bar, the installed app's title bar) follows the page, so
// it is the same green as the app's top bar instead of a different one. Pure + one tiny DOM helper.
//
//   dashboard (admin, guru)  #03291d  = the dashboard's top bar (MobileChrome.vue) and sidebar
//   wali portal              #043325  = its dark-green header (a gradient from #053d2c to #03291d, here its middle)
//   munaqosyah results       #03291d  = the public result pages' top bar (MunaqosyahPublicView.vue)
//   everything else          #166534  = the website's brand green (the landing page)
export const THEME = {
  dashboard: '#03291d',
  wali: '#043325',
  munaqosyah: '#03291d',
  site: '#166534',
}

export function themeColorFor(path = '') {
  const p = String(path).split('?')[0]
  if (p === '/dashboard' || p.startsWith('/dashboard/')) return THEME.dashboard
  if (p === '/wali' || p.startsWith('/wali/')) return THEME.wali
  if (p.startsWith('/munaqosyah/')) return THEME.munaqosyah
  return THEME.site
}

export function surfaceColorFor(path = '') {
  const p = String(path).split('?')[0]
  if (
    p === '/' ||
    p === '/dokumentasi' ||
    p.startsWith('/dokumentasi/') ||
    p === '/login' ||
    p.startsWith('/munaqosyah/')
  ) {
    return '#03291d'
  }
  return '#fbf9f3'
}

export function applyThemeColor(path) {
  if (typeof document === 'undefined') return
  const color = themeColorFor(path)
  let meta = document.querySelector('meta[name="theme-color"]')
  if (!meta) {
    meta = document.createElement('meta')
    meta.setAttribute('name', 'theme-color')
    document.head.appendChild(meta)
  }
  if (meta.getAttribute('content') !== color) meta.setAttribute('content', color)

  // Keep html/body backdrop aligned with the active page's hero surface so route swaps never flash stark white.
  const surface = surfaceColorFor(path)
  if (document.documentElement.style.backgroundColor !== surface) {
    document.documentElement.style.backgroundColor = surface
  }
  if (document.body && document.body.style.backgroundColor !== surface) {
    document.body.style.backgroundColor = surface
  }
}
