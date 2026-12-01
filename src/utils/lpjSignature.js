// Draws a stored digital signature ({ d, w, h }: an SVG path made of M, L, Q, C and Z) into a jsPDF document,
// as vectors, so it stays sharp when printed. The strokes are fitted to the box by their own outline, not by the
// drawing canvas, so a small signature in a corner of the canvas still fills its place.

export const SIGNATURE_INK = [31, 59, 143]

const ARGS = { M: 2, L: 2, Q: 4, C: 6, Z: 0 }

// -> [{ op: 'm' | 'l' | 'c' | 'h', c: [absolute numbers] }], quadratic curves turned into cubic ones
export function parsePath(d = '') {
  const tokens = String(d).match(/[MLQCZmlqcz]|-?(?:\d+\.?\d*|\.\d+)/g) || []
  const out = []
  let i = 0
  let command = ''
  let x = 0
  let y = 0
  let startX = 0
  let startY = 0
  while (i < tokens.length) {
    if (/^[a-z]$/i.test(tokens[i])) command = tokens[i++]
    else if (!command || command.toUpperCase() === 'Z') break // numbers that belong to no command
    const type = command.toUpperCase()
    if (type === 'Z') {
      out.push({ op: 'h', c: [] })
      x = startX
      y = startY
      continue
    }
    const values = tokens.slice(i, i + ARGS[type]).map(Number)
    if (values.length < ARGS[type] || values.some((v) => !Number.isFinite(v))) break
    i += ARGS[type]
    const relative = command !== type
    const abs = values.map((v, index) => (relative ? v + (index % 2 ? y : x) : v))
    if (type === 'M') {
      out.push({ op: 'm', c: abs })
      ;[startX, startY] = abs
      command = relative ? 'l' : 'L' // further pairs after a move are lines
    } else if (type === 'L') {
      out.push({ op: 'l', c: abs })
    } else if (type === 'C') {
      out.push({ op: 'c', c: abs })
    } else {
      const [qx, qy, ex, ey] = abs
      out.push({ op: 'c', c: [x + (2 / 3) * (qx - x), y + (2 / 3) * (qy - y), ex + (2 / 3) * (qx - ex), ey + (2 / 3) * (qy - ey), ex, ey] })
    }
    x = abs[abs.length - 2]
    y = abs[abs.length - 1]
  }
  return out
}

// The path moved and scaled into the box (mm): aspect kept, centred horizontally (or from the left), centred
// vertically. null when there is nothing to draw.
export function fitSignature(sig, { x, y, w, h, align = 'center' }) {
  const segments = parsePath(sig?.d)
  const xs = []
  const ys = []
  for (const s of segments) s.c.forEach((v, i) => (i % 2 ? ys : xs).push(v))
  if (!xs.length || w <= 0 || h <= 0) return null
  const minX = Math.min(...xs)
  const minY = Math.min(...ys)
  // a floor on the outline, so a tiny scribble is not blown up into thick blobs
  const width = Math.max(Math.max(...xs) - minX, (sig.w || 300) * 0.25)
  const height = Math.max(Math.max(...ys) - minY, (sig.h || 150) * 0.25)
  const scale = Math.min(w / width, h / height)
  const usedW = (Math.max(...xs) - minX) * scale
  const usedH = (Math.max(...ys) - minY) * scale
  const offsetX = align === 'left' ? x : x + (w - usedW) / 2
  const offsetY = y + (h - usedH) / 2
  return segments.map((s) => ({ op: s.op, c: s.c.map((v, i) => (i % 2 ? offsetY + (v - minY) * scale : offsetX + (v - minX) * scale)) }))
}

export function drawSignature(doc, sig, box) {
  const path = fitSignature(sig, box)
  if (!path) return false
  doc.saveGraphicsState()
  doc.setDrawColor(...SIGNATURE_INK)
  doc.setLineWidth(Math.min(0.45, Math.max(0.22, box.h / 34)))
  doc.setLineCap(1)
  doc.setLineJoin(1)
  doc.path(path)
  doc.stroke()
  doc.restoreGraphicsState()
  // jsPDF remembers the colour and width itself and repeats them on a new page: back to plain
  doc.setDrawColor(0, 0, 0)
  doc.setLineWidth(0.2)
  return true
}
