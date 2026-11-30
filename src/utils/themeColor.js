// The colour of the browser's own bars (status bar, address bar, the installed app's title bar) follows the page: it
// must be exactly the colour of the page's TOP EDGE, so the two read as one surface.
//
//   dark pages   #03291d  = dashboard bar, wali header, landing / login / dokumentasi / 404 grounds, munaqosyah results.
//                           Every dark page starts with this solid colour (a short fade on gradient grounds).
//   tabungan     #ffffff  = the public savings page has a white header
//   print pages  #eceae3  = the grey desk around the A4 sheet
export const THEME = {
  dashboard: '#03291d',
  wali: '#03291d',
  site: '#03291d',
  light: '#ffffff',
  print: '#eceae3',
}

export function themeColorFor(path = '') {
  const p = String(path).split('?')[0]
  if (p.startsWith('/munaqosyah/surat/') || p.startsWith('/wali/surat-susulan/')) return THEME.print
  if (p === '/dashboard' || p.startsWith('/dashboard/')) return THEME.dashboard
  if (p === '/wali' || p.startsWith('/wali/')) return THEME.wali
  if (p.startsWith('/tabungan/')) return THEME.light
  if (p.startsWith('/munaqosyah/') && p.endsWith('/cetak')) return THEME.print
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
