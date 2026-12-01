// The decorated cover pages of the LPJ (A4 portrait), drawn as vectors so they print sharp and stay small:
// green frame with corner rosettes, a pointed arch, the TPQ logo, the title, a gold information box and a mosque
// silhouette. One design for every cover; only the title and the box change.

const GREEN = [9, 74, 45]
const GREEN_SOFT = [22, 96, 62]
const GOLD = [180, 138, 58]
const GOLD_LIGHT = [214, 184, 118]
const CREAM = [248, 244, 232]
const LATTICE = [233, 225, 202]
const PANEL = [255, 254, 250]
const SILHOUETTE = [220, 230, 218]
const SILHOUETTE_LIGHT = [232, 239, 229]
const INK = [24, 42, 33]

const W = 210
const H = 297
const MID = W / 2

/* ---------------------------------------------------------------- shapes */

function polygon(doc, points, style) {
  const path = points.map(([x, y], i) => ({ op: i ? 'l' : 'm', c: [x, y] }))
  path.push({ op: 'h', c: [] })
  doc.path(path)
  paint(doc, style)
}

function paint(doc, style) {
  if (style === 'F') doc.fill()
  else if (style === 'FD') doc.fillStroke()
  else doc.stroke()
}

// Eight-pointed star: the outline of two squares turned 45 degrees.
function star(doc, x, y, r, style = 'S') {
  const inner = r * 0.765
  const points = Array.from({ length: 16 }, (_, i) => {
    const angle = (Math.PI / 8) * i
    const radius = i % 2 ? inner : r
    return [x + radius * Math.cos(angle), y + radius * Math.sin(angle)]
  })
  polygon(doc, points, style)
}

function diamond(doc, x, y, rx, ry, style = 'F') {
  polygon(doc, [[x, y - ry], [x + rx, y], [x, y + ry], [x - rx, y]], style)
}

// Gold rule with a small ornament in the middle.
export function ornamentRule(doc, y, half = 48) {
  doc.setDrawColor(...GOLD)
  doc.setFillColor(...GOLD)
  doc.setLineWidth(0.45)
  doc.line(MID - half, y, MID - 10, y)
  doc.line(MID + 10, y, MID + half, y)
  diamond(doc, MID, y, 3.2, 3.2)
  for (const side of [-1, 1]) {
    diamond(doc, MID + side * 6, y, 2, 1.4)
    diamond(doc, MID + side * half, y, 1.6, 1)
    doc.circle(MID + side * 9.2, y, 0.55, 'F')
  }
  doc.setFillColor(...PANEL)
  diamond(doc, MID, y, 1.2, 1.2)
}

/* ---------------------------------------------------------------- background and frame */

function background(doc) {
  doc.setFillColor(...CREAM)
  doc.rect(0, 0, W, H, 'F')
  // faint star lattice around the arch (the arch panel covers the middle)
  doc.setDrawColor(...LATTICE)
  doc.setLineWidth(0.25)
  for (let y = 14; y < H - 8; y += 9) {
    for (let x = 14; x < W - 8; x += 9) {
      // only where it stays visible
      if (x > 24 && x < W - 24 && y > 58) continue
      star(doc, x, y, 3.6)
    }
  }
}

// The pointed, lobed arch; `k` shrinks it towards the middle for the inner line.
function arch(doc, k, style) {
  const px = (x) => MID + (x - MID) * k
  const py = (y) => 150 + (y - 150) * k
  const m = (op, ...c) => ({ op, c: c.map((v, i) => (i % 2 ? py(v) : px(v))) })
  doc.path([
    m('m', 19, 283),
    m('l', 19, 70),
    m('c', 19, 58, 27, 52, 36, 52),
    m('c', 36, 39, 52, 31, 69, 30),
    m('c', 85, 29, 98, 24, 105, 14),
    m('c', 112, 24, 125, 29, 141, 30),
    m('c', 158, 31, 174, 39, 174, 52),
    m('c', 183, 52, 191, 58, 191, 70),
    m('l', 191, 283),
    { op: 'h', c: [] },
  ])
  paint(doc, style)
}

function cornerRosette(doc, x, y, dx, dy) {
  const size = 27
  doc.setFillColor(...GREEN)
  // a green corner block with a notched inner edge
  polygon(doc, [
    [x, y],
    [x + dx * size, y],
    [x + dx * (size - 3), y + dy * 8],
    [x + dx * 17, y + dy * 17],
    [x + dx * 8, y + dy * (size - 3)],
    [x, y + dy * size],
  ], 'F')
  const cx = x + dx * 11.5
  const cy = y + dy * 11.5
  doc.setDrawColor(...GOLD_LIGHT)
  doc.setLineWidth(0.4)
  star(doc, cx, cy, 9.2)
  star(doc, cx, cy, 6.4)
  doc.circle(cx, cy, 3.4, 'S')
  doc.setFillColor(...GOLD_LIGHT)
  star(doc, cx, cy, 1.9, 'F')
  for (let i = 0; i < 8; i++) {
    const angle = (Math.PI / 4) * i
    doc.line(cx + 3.4 * Math.cos(angle), cy + 3.4 * Math.sin(angle), cx + 6 * Math.cos(angle), cy + 6 * Math.sin(angle))
  }
  doc.circle(x + dx * 22.5, y + dy * 4.5, 0.8, 'F')
  doc.circle(x + dx * 4.5, y + dy * 22.5, 0.8, 'F')
}

function frame(doc) {
  doc.setDrawColor(...GREEN)
  doc.setLineWidth(9)
  doc.rect(4.5, 4.5, W - 9, H - 9, 'S')
  // beads along the green band
  doc.setDrawColor(...GOLD_LIGHT)
  doc.setLineWidth(0.25)
  for (let x = 40; x <= W - 40; x += 6) {
    diamond(doc, x, 4.5, 2.2, 1.5, 'S')
    diamond(doc, x, H - 4.5, 2.2, 1.5, 'S')
  }
  for (let y = 40; y <= H - 40; y += 6) {
    diamond(doc, 4.5, y, 1.5, 2.2, 'S')
    diamond(doc, W - 4.5, y, 1.5, 2.2, 'S')
  }
  doc.setDrawColor(...GOLD)
  doc.setLineWidth(0.8)
  doc.rect(9.8, 9.8, W - 19.6, H - 19.6, 'S')
  doc.setDrawColor(...GREEN_SOFT)
  doc.setLineWidth(0.3)
  doc.rect(11.6, 11.6, W - 23.2, H - 23.2, 'S')

  cornerRosette(doc, 0, 0, 1, 1)
  cornerRosette(doc, W, 0, -1, 1)
  cornerRosette(doc, 0, H, 1, -1)
  cornerRosette(doc, W, H, -1, -1)
}

/* ---------------------------------------------------------------- mosque silhouette */

function dome(doc, x, base, r, height) {
  // onion dome
  doc.path([
    { op: 'm', c: [x - r * 0.82, base] },
    { op: 'c', c: [x - r * 1.35, base - height * 0.55, x - r * 0.25, base - height * 0.68, x, base - height] },
    { op: 'c', c: [x + r * 0.25, base - height * 0.68, x + r * 1.35, base - height * 0.55, x + r * 0.82, base] },
    { op: 'h', c: [] },
  ])
  doc.fill()
  doc.rect(x - 0.35, base - height - 4, 0.7, 4.4, 'F')
  doc.circle(x, base - height - 4.4, 0.8, 'F')
}

function minaret(doc, x, base, height) {
  doc.rect(x - 1.8, base - height, 3.6, height, 'F')
  doc.rect(x - 3, base - height * 0.68, 6, 1.4, 'F')
  doc.rect(x - 2.8, base - height - 1, 5.6, 1.4, 'F')
  dome(doc, x, base - height - 0.8, 2.8, 8)
}

function palm(doc, x, base, height, lean) {
  const topX = x + lean
  const topY = base - height
  doc.path([
    { op: 'm', c: [x - 1.4, base] },
    { op: 'c', c: [x - 0.6, base - height * 0.4, topX - 1.6, topY + height * 0.3, topX - 0.5, topY] },
    { op: 'l', c: [topX + 0.6, topY] },
    { op: 'c', c: [topX, topY + height * 0.3, x + 1.2, base - height * 0.4, x + 1.4, base] },
    { op: 'h', c: [] },
  ])
  doc.fill()
  for (const [dx, dy] of [[-13, 4], [-10, -4], [-2, -8], [8, -6], [13, 2], [-7, 8], [9, 8]]) {
    doc.path([
      { op: 'm', c: [topX, topY] },
      { op: 'c', c: [topX + dx * 0.3, topY + dy - 4, topX + dx * 0.8, topY + dy - 3, topX + dx, topY + dy] },
      { op: 'c', c: [topX + dx * 0.65, topY + dy * 0.45 - 0.6, topX + dx * 0.3, topY + dy * 0.3, topX, topY + 1.2] },
      { op: 'h', c: [] },
    ])
    doc.fill()
  }
}

function mosque(doc) {
  const base = 270
  // far row
  doc.setFillColor(...SILHOUETTE_LIGHT)
  dome(doc, 58, base - 8, 11, 17)
  dome(doc, 152, base - 8, 11, 17)
  minaret(doc, 45, base, 25)
  minaret(doc, 165, base, 25)
  // front
  doc.setFillColor(...SILHOUETTE)
  minaret(doc, 69, base, 33)
  minaret(doc, 141, base, 33)
  dome(doc, 84, base - 9, 8, 13)
  dome(doc, 126, base - 9, 8, 13)
  dome(doc, MID, base - 12, 15, 24)
  doc.rect(74, base - 10, 62, 10, 'F')
  doc.rect(91, base - 13, 28, 4, 'F')
  doc.rect(36, base - 5, 138, 5, 'F')
  palm(doc, 30, base, 27, -2)
  palm(doc, 180, base, 27, 2)
  // crescent above the main dome
  doc.circle(MID, base - 45, 2.6, 'F')
  doc.setFillColor(...PANEL)
  doc.circle(MID + 1.2, base - 45.6, 2.2, 'F')
  // doorways
  for (const x of [84, 94.5, 105, 115.5, 126]) {
    doc.circle(x, base - 4.2, 2.1, 'F')
    doc.rect(x - 2.1, base - 4.2, 4.2, 4.2, 'F')
  }
}

/* ---------------------------------------------------------------- text */

// Centred serif line, made smaller when it would be wider than `maxW`.
function line(doc, text, y, { size, color = GREEN, style = 'bold', maxW = 150 }) {
  doc.setFont('times', style)
  doc.setFontSize(size)
  const width = doc.getTextWidth(text)
  if (width > maxW) doc.setFontSize((size * maxW) / width)
  doc.setTextColor(...color)
  doc.text(text, MID, y, { align: 'center' })
}

// The gold information box. rows: [label, value] where value is a string, or { list: [...] } printed in two columns.
// The type shrinks until the box fits above the foot of the page.
function infoBox(doc, top, rows, maxBottom = 263) {
  const boxX = 29
  const boxW = W - 2 * boxX
  const labelX = boxX + 7
  const colonX = boxX + 44
  const valueX = colonX + 4
  const valueW = boxX + boxW - 6 - valueX

  const layout = (size) => {
    const lh = size * 0.43
    doc.setFont('times', 'bold')
    doc.setFontSize(size)
    const laid = rows.map(([label, value]) => {
      if (value?.list) {
        // two columns only when every name fits in half the width: a name is never cut
        if (value.list.length > 1 && value.list.every((item) => doc.getTextWidth(item) <= valueW / 2 - 2)) {
          return { label, items: value.list, count: Math.ceil(value.list.length / 2) }
        }
        const lines = value.list.flatMap((item) => doc.splitTextToSize(item, valueW))
        return { label, lines, count: lines.length }
      }
      const lines = doc.splitTextToSize(String(value), valueW)
      return { label, lines, count: lines.length }
    })
    const height = laid.reduce((total, row) => total + row.count * lh + 1.8, 0) + 7
    return { laid, height, lh, size }
  }

  let fitted = layout(12)
  for (let size = 11.5; top + fitted.height > maxBottom && size >= 7.5; size -= 0.5) fitted = layout(size)
  const { laid, height, lh, size } = fitted

  doc.setFillColor(...PANEL)
  doc.setDrawColor(...GOLD)
  doc.setLineWidth(0.8)
  doc.roundedRect(boxX, top, boxW, height, 4, 4, 'FD')
  doc.setDrawColor(...GOLD_LIGHT)
  doc.setLineWidth(0.3)
  doc.roundedRect(boxX + 1.6, top + 1.6, boxW - 3.2, height - 3.2, 3, 3, 'S')
  doc.setFillColor(...GOLD)
  for (const x of [boxX, boxX + boxW]) {
    diamond(doc, x, top + height / 2, 3.2, 4.6)
    doc.circle(x, top + height / 2 - 7, 0.8, 'F')
    doc.circle(x, top + height / 2 + 7, 0.8, 'F')
  }

  let y = top + 4.5 + lh * 0.8
  for (const row of laid) {
    doc.setFontSize(size)
    doc.setFont('times', 'bold')
    doc.setTextColor(...GREEN)
    doc.text(row.label, labelX, y)
    doc.text(':', colonX, y)
    doc.setTextColor(...INK)
    if (row.items) {
      row.items.forEach((item, index) => doc.text(item, valueX + (index % 2) * (valueW / 2), y + Math.floor(index / 2) * lh))
    } else {
      row.lines.forEach((text, index) => doc.text(text, valueX, y + index * lh))
    }
    y += row.count * lh + 1.8
  }
  return top + height
}

// "TPQ AMANAH" -> TPQ “AMANAH”
const displayName = (name) => {
  const upper = String(name || 'TPQ AMANAH').toUpperCase().trim()
  const match = upper.match(/^TPQ\s+["“”]?(.+?)["“”]?$/)
  return match ? `TPQ “${match[1]}”` : upper
}

/**
 * Draws one cover on the current page (A4 portrait).
 * title: [[text, pointSize], ...]; period: shown under "PERIODE"; rows: the information box.
 */
export function drawCover(doc, { logo = null, title, period, tpqName, rows }) {
  background(doc)
  doc.setFillColor(...PANEL)
  doc.setDrawColor(...GOLD)
  doc.setLineWidth(1.1)
  arch(doc, 1, 'FD')
  doc.setDrawColor(...GREEN_SOFT)
  doc.setLineWidth(0.45)
  arch(doc, 0.975, 'S')
  mosque(doc)
  frame(doc)

  if (logo) {
    doc.addImage(logo, 'PNG', MID - 23, 24, 46, 43, 'lpj-logo', 'FAST')
  } else {
    line(doc, 'AMANAH', 50, { size: 26 })
  }

  let y = 72
  for (const [text, size] of title) {
    y += size * 0.37 + 2.2
    line(doc, text, y, { size })
  }
  ornamentRule(doc, (y += 6.5))
  line(doc, 'PERIODE', (y += 8), { size: 14, color: GREEN_SOFT })
  line(doc, String(period).toUpperCase(), (y += 7.5), { size: 16, color: INK })
  ornamentRule(doc, (y += 6))
  line(doc, displayName(tpqName), (y += 12.5), { size: 25 })
  line(doc, 'TAMAN PENDIDIKAN AL-QUR’AN', (y += 6.5), { size: 11.5, color: INK })
  line(doc, 'SAWOTRATAP – GEDANGAN – SIDOARJO', (y += 5), { size: 10.5, color: INK })

  infoBox(doc, y + 6, rows)
  ornamentRule(doc, 277, 58)

  doc.setTextColor(0, 0, 0)
  doc.setDrawColor(0, 0, 0)
  doc.setFillColor(0, 0, 0)
  doc.setLineWidth(0.2)
}
