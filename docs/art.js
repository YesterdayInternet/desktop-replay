// All illustration is generated in the page. No extracted OS resources.
function canvas(width, height) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  return c
}
function brush(surface) {
  const ctx = surface.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  const context = ctx
  function rect(x, y, w, h, color) {
    if (!ctx) return
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x), Math.round(y), w, h)
  }
  function gradient(y, h, ...colors) {
    const g = context.createLinearGradient(0, y, 0, y + h)
    colors.forEach((color, i) => {
      g.addColorStop(i / (colors.length - 1), color)
    })
    return g
  }
  function line(x, y, u, v, color, width = 1) {
    const n = Math.max(1, Math.ceil(Math.hypot(x - u, y - v)))
    for (let i = 0; i <= n; i++)
      rect(x + ((u - x) * i) / n, y + ((v - y) * i) / n, width, width, color)
  }
  let seed = 23101
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
  return { ctx, rect, gradient, line, random }
}

// A rolling field, a distant ridge and layered cloud noise.
function meadow() {
  const pic = canvas(1024, 768)
  const { ctx, random } = brush(pic)
  const plane = ctx.createImageData(pic.width, pic.height)
  const samples = Float32Array.from({ length: 256 * 256 }, random)
  const v = (x, y) => samples[(x & 255) | ((y & 255) << 8)] ?? 0
  function noise(x, y) {
    const X = Math.floor(x),
      Y = Math.floor(y)
    const a = x - X,
      b = y - Y,
      u = a * a * (3 - 2 * a),
      z = b * b * (3 - 2 * b)
    return (
      (v(X, Y) * (1 - u) + v(X + 1, Y) * u) * (1 - z) +
      (v(X, Y + 1) * (1 - u) + v(X + 1, Y + 1) * u) * z
    )
  }
  for (let x = 0; x < 1024; x++) {
    const hill = 452 + 74 * Math.sin(x / 310 - 2.21) + 6 * Math.sin(x / 110 + 1.5)
    const ridge =
      458 + 34 * Math.cos(x / 119) + 26 * noise(x / 41, 8) + 13 * noise(x / 11, 2) + 5 * random()
    for (let y = 0; y < 768; y++) {
      const i = (y * 1024 + x) * 4
      let r = 0,
        g = 0,
        b = 0
      if (y >= hill + random() * 1.7) {
        const n =
          noise(x / 59, y / 14) * 17 +
          noise(x / 183, y / 57) * 34 +
          random() * 21 +
          5 * Math.sin((y - hill) * 0.23 + 0.5 * noise(x / 25, y / 41)) +
          2 * Math.sin((y - hill) * 0.85) -
          (y - hill) * 0.255 +
          10 * Math.sin(x / 210)
        r = n + 81
        g = n + 139
        b = 15 + random() * 23
      } else if (y >= ridge) {
        const shade = random() * 18 + (y - ridge) / 2
        r = 86 + shade
        g = 129 + shade
        b = 138 + shade
      } else {
        const q = y / 488
        const n =
          noise(x / 145, y / 72) * 0.42 +
          noise(x / 92, y / 47) * 0.22 +
          noise(x / 43, y / 26) * 0.18 +
          noise(x / 18, y / 15) * 0.1 +
          noise(x / 7, y / 5) * 0.06 +
          noise(x / 3, y / 2) * 0.02
        const l = Math.min(1, Math.max(0, (n - 0.515 + q * 0.074) * 6.4))
        const w = 194 + 26 * noise(x / 44, y / 33) + 36 * l
        r = (33 + 126 * q) * (1 - l) + w * l
        g = (87 + 118 * q) * (1 - l) + w * l
        b = (195 + 44 * q) * (1 - l) + 253 * l
      }
      plane.data[i] = r
      plane.data[i + 1] = g
      plane.data[i + 2] = b
      plane.data[i + 3] = 255
    }
  }
  ctx.putImageData(plane, 0, 0)
  return pic
}

// Two locally drawn small portraits, also used as the forum profile images.
function portrait(warm) {
  const pic = canvas(100, 100)
  const { rect: r, line, gradient: g, random } = brush(pic)
  r(
    0,
    0,
    100,
    100,
    warm ? g(0, 100, '#4d6387', '#fd9f76', '#fff9d1') : g(0, 100, '#122b54', '#567db2', '#ffbea0'),
  )
  for (let i = 0; i < 29; i++)
    r(random() * 100, random() * 60, Math.floor(random() * 20), 1, '#ecddc536')
  for (let x = 0; x < 100; x += 7) r(x, 80 - random() * 15, 7, 38, '#243654')
  const dark = '#17213b'
  line(14, 17, 14, 90, dark, 3)
  r(5, 24, 22, 2, dark)
  for (let i = 0; i < 3; i++) line(16, 16 + i * 6, 98, 38 + i * 6, dark)
  const x = warm ? 61 : 49
  for (let i = 0; i < 23; i++) {
    const w = Math.round(Math.sqrt(1 - ((i - 11) / 12) ** 2) * 10)
    r(x - w, 39 + i, w * 2, 1, dark)
  }
  r(x - 5, 60, 10, 10, dark)
  if (warm) {
    r(x - 12, 51, 6, 20, dark)
    line(x - 10, 60, x - 22, 75, dark, 4)
  }
  for (let i = 0; i < 35; i++) {
    const w = Math.min(20, 7 + i * 2)
    r(x - w, 65 + i, w * 2, 1, dark)
    r(x - w + 2, 66 + i, 1, 1, '#627294')
  }
  r(x - 13, 68, 26, 2, warm ? '#f1a067' : '#a2caca')
  line(x - 8, 77, x + 10, 99, '#364260', 3)
  return pic
}

// Clean-room 2008-style vertical virtual character showcase ("形象秀", 110x140).
// Distinct from the small square head portrait() used in lists and chat headers.
function figureShow(seatIndex) {
  const pic = canvas(110, 140)
  const { ctx, rect: r, line, gradient: g, random } = brush(pic)
  const warm = Boolean(seatIndex)

  const ell = (cx, cy, rx, ry, color) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  const poly = (pts, color, stroke) => {
    ctx.beginPath()
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.closePath()
    if (color) {
      ctx.fillStyle = color
      ctx.fill()
    }
    if (stroke) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = 1.2
      ctx.stroke()
    }
  }
  const star = (cx, cy, sz, color) => {
    r(cx, cy - sz, 1, sz * 2 + 1, color)
    r(cx - sz, cy, sz * 2 + 1, 1, color)
    r(cx, cy, 1, 1, '#ffffff')
  }

  if (!warm) {
    // Seat 0: Summer night balcony under starry indigo sky & distant city lights
    r(0, 0, 110, 140, g(0, 140, '#10244a', '#234982', '#4c7db5', '#87add6'))
    // Soft moon glow & crescent
    ell(84, 24, 15, 15, 'rgba(255,244,196,0.16)')
    ell(84, 24, 9, 9, '#fff5c8')
    ell(88, 22, 8, 8, '#1a3a6f')
    // Distant pixel stars
    for (let i = 0; i < 16; i++) {
      const sx = 6 + Math.floor(random() * 98)
      const sy = 5 + Math.floor(random() * 58)
      r(sx, sy, 1, 1, i % 3 === 0 ? '#fff7cf' : '#cde4ff')
    }
    star(22, 22, 3, '#d7ebff')
    star(94, 52, 2, '#fff0c4')
    // Soft cloud wisps
    ell(26, 56, 22, 6, 'rgba(190,218,248,0.18)')
    ell(78, 66, 26, 7, 'rgba(190,218,248,0.16)')
    // City skyline silhouette + warm window pixels
    const towers = [
      [0, 92, 18, 48],
      [16, 82, 16, 58],
      [30, 96, 14, 44],
      [68, 88, 18, 52],
      [84, 78, 26, 62],
    ]
    for (const [tx, ty, tw, th] of towers) {
      r(tx, ty, tw, th, '#1b2d4f')
      for (let wy = ty + 5; wy < 126; wy += 7) {
        for (let wx = tx + 3; wx < tx + tw - 4; wx += 5) {
          if (random() > 0.56) r(wx, wy, 2, 3, '#ffd984')
        }
      }
    }
    // Balcony railing
    r(0, 114, 110, 2, '#7d9ec4')
    r(0, 116, 110, 24, 'rgba(19,35,64,0.65)')
    for (let rx = 8; rx < 110; rx += 14) r(rx, 116, 2, 24, '#5a789e')
    r(0, 113, 110, 1, '#c3dbf5')

    // Character body (3/4 retro-anime youth in white/navy layered hoodie + neck headphones)
    // Neck & shadow
    r(50, 62, 10, 14, '#f5d2b8')
    r(50, 62, 10, 4, '#dca98d')
    // Back hair volume
    ell(55, 42, 20, 21, '#1b2640')
    // Hoodie shoulders & torso
    poly(
      [
        [30, 140],
        [31, 88],
        [43, 74],
        [67, 74],
        [79, 88],
        [80, 140],
      ],
      '#eef3fb',
      '#2d436e',
    )
    // Navy raglan sleeves
    poly(
      [
        [30, 140],
        [30, 90],
        [43, 74],
        [44, 140],
      ],
      '#2d4f85',
      '#1e3358',
    )
    poly(
      [
        [80, 140],
        [80, 90],
        [67, 74],
        [66, 140],
      ],
      '#2d4f85',
      '#1e3358',
    )
    // Inner blue tee & zip line
    poly(
      [
        [46, 74],
        [64, 74],
        [55, 104],
      ],
      '#5b92d6',
    )
    r(54, 102, 2, 38, '#a4b7d6')
    // Shirt graphic stripe & hoodie collar
    r(47, 112, 16, 3, '#3b6cb0')
    r(47, 118, 12, 2, '#91b4e2')
    poly(
      [
        [40, 74],
        [49, 70],
        [51, 82],
        [41, 80],
      ],
      '#dce6f7',
      '#3a537e',
    )
    poly(
      [
        [70, 74],
        [61, 70],
        [59, 82],
        [69, 80],
      ],
      '#dce6f7',
      '#3a537e',
    )
    // Retro headphones resting around neck
    ell(45, 76, 5, 7, '#222b3d')
    ell(45, 76, 3, 5, '#4b86d6')
    ell(65, 76, 5, 7, '#222b3d')
    ell(65, 76, 3, 5, '#4b86d6')
    line(47, 81, 63, 81, '#2b364d', 2)
    // Face
    ell(55, 45, 15, 18, '#fbe1cb')
    ctx.strokeStyle = '#9e705c'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.ellipse(55, 45, 15, 18, 0, 0.15, Math.PI - 0.15)
    ctx.stroke()
    // Subtle cheek blush
    ell(46, 52, 3.2, 1.8, 'rgba(235,140,130,0.32)')
    ell(64, 52, 3.2, 1.8, 'rgba(235,140,130,0.32)')
    // Expressive eyes
    for (const ex of [48, 62]) {
      r(ex - 4, 41, 8, 1.5, '#1d2438')
      ell(ex, 45, 3.2, 3.8, '#263f70')
      ell(ex, 46, 2.2, 2.2, '#4a7bc9')
      r(ex - 2, 43, 2, 2, '#ffffff')
      r(ex + 1, 47, 1, 1, '#dcebff')
      r(ex - 4, 38, 7, 1, '#2a3754')
    }
    // Nose & gentle smile
    r(54, 51, 2, 1, '#cb987d')
    line(52, 56, 58, 55, '#a86754', 1)
    // Layered hair bangs & highlights
    poly(
      [
        [34, 44],
        [36, 25],
        [49, 17],
        [63, 18],
        [75, 28],
        [76, 46],
        [71, 34],
        [65, 41],
        [58, 30],
        [53, 40],
        [47, 30],
        [41, 39],
      ],
      '#1e2c4c',
    )
    // Hair specular band
    line(42, 27, 56, 23, '#4c6fa8', 2)
    line(59, 25, 68, 30, '#4c6fa8', 1.5)
    // Side locks
    poly(
      [
        [34, 40],
        [39, 36],
        [40, 58],
        [36, 53],
      ],
      '#1b2742',
    )
    poly(
      [
        [76, 40],
        [71, 36],
        [70, 58],
        [74, 53],
      ],
      '#1b2742',
    )
  } else {
    // Seat 1: Sunlit afternoon campus window with peach-lavender sky & drifting petals
    r(0, 0, 110, 140, g(0, 140, '#6a82be', '#b894c8', '#f5b5a8', '#ffe6c9'))
    // Soft sun halo & clouds
    ell(26, 26, 24, 24, 'rgba(255,248,224,0.28)')
    ell(26, 26, 11, 11, '#fff7dc')
    ell(74, 44, 28, 8, 'rgba(255,245,240,0.45)')
    ell(22, 76, 26, 7, 'rgba(255,240,235,0.4)')
    // Campus window frame & sill
    r(0, 0, 7, 140, 'rgba(255,245,240,0.52)')
    r(103, 0, 7, 140, 'rgba(255,245,240,0.52)')
    r(0, 110, 110, 3, '#fff3e8')
    r(0, 113, 110, 27, 'rgba(182,130,136,0.32)')
    // Drifting petals & sparkles
    for (const [px, py] of [
      [18, 42],
      [88, 28],
      [92, 72],
      [14, 92],
      [80, 96],
    ]) {
      ell(px, py, 2.5, 1.5, '#ffe0ea')
    }
    star(86, 18, 3, '#fff5db')
    star(18, 60, 2, '#fff5db')

    // Back long hair
    ell(55, 58, 24, 34, '#4b312d')
    poly(
      [
        [31, 56],
        [79, 56],
        [83, 106],
        [68, 112],
        [42, 112],
        [27, 106],
      ],
      '#4b312d',
    )
    // Neck
    r(50, 62, 10, 13, '#fbe0ce')
    r(50, 62, 10, 4, '#e0b097')
    // Cream summer cardigan + sailor/sky-blue collar + ribbon
    poly(
      [
        [30, 140],
        [32, 86],
        [44, 73],
        [66, 73],
        [78, 86],
        [80, 140],
      ],
      '#fff8ee',
      '#9e7f74',
    )
    // Sky-blue sailor collar
    poly(
      [
        [37, 74],
        [73, 74],
        [67, 94],
        [55, 86],
        [43, 94],
      ],
      '#5f9ad6',
      '#39669e',
    )
    line(42, 91, 55, 83, '#ffffff', 1.2)
    line(68, 91, 55, 83, '#ffffff', 1.2)
    // Ribbon bow
    poly(
      [
        [49, 85],
        [55, 88],
        [49, 93],
      ],
      '#e86c7c',
    )
    poly(
      [
        [61, 85],
        [55, 88],
        [61, 93],
      ],
      '#e86c7c',
    )
    ell(55, 88, 2.8, 2.8, '#c94c5f')
    // Pleated skirt edge at bottom
    r(33, 124, 44, 16, '#486898')
    for (let px = 38; px < 74; px += 7) r(px, 124, 1, 16, '#2f486e')
    // Small notebook held at chest
    poly(
      [
        [60, 102],
        [77, 98],
        [81, 124],
        [64, 128],
      ],
      '#ffe8b8',
      '#a87a4e',
    )
    line(64, 109, 75, 106, '#d99a6c', 1)
    line(65, 115, 76, 112, '#d99a6c', 1)
    // Face
    ell(55, 45, 15, 18, '#fee7d5')
    ctx.strokeStyle = '#ad7e6a'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.ellipse(55, 45, 15, 18, 0, 0.15, Math.PI - 0.15)
    ctx.stroke()
    // Rosy cheeks
    ell(45, 52, 3.6, 2, 'rgba(244,126,134,0.38)')
    ell(65, 52, 3.6, 2, 'rgba(244,126,134,0.38)')
    // Bright eyes
    for (const ex of [48, 62]) {
      r(ex - 4, 41, 8, 1.5, '#3b2421')
      ell(ex, 45, 3.4, 4.1, '#5e3932')
      ell(ex, 46, 2.3, 2.4, '#a66552')
      r(ex - 2, 43, 2, 2, '#ffffff')
      r(ex + 1, 47, 1, 1, '#fff0e6')
      r(ex - 4, 38, 7, 1, '#5e3c36')
    }
    // Gentle smile
    r(54, 51, 2, 1, '#d39d86')
    line(52, 55, 55, 57, '#bf6a6a', 1)
    line(55, 57, 58, 55, '#bf6a6a', 1)
    // Bangs & cute star hairclip
    poly(
      [
        [33, 44],
        [35, 24],
        [49, 16],
        [63, 17],
        [75, 26],
        [77, 46],
        [71, 35],
        [65, 40],
        [58, 30],
        [52, 39],
        [45, 31],
        [39, 40],
      ],
      '#5c3b34',
    )
    line(42, 26, 56, 22, '#9a6d5f', 2)
    line(60, 24, 69, 29, '#9a6d5f', 1.5)
    // Hairclip
    r(39, 34, 6, 3, '#ffd257')
    r(40, 35, 4, 1, '#fff5cc')
  }

  // Subtle 2008 showcase inner glass frame
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'
  ctx.lineWidth = 2
  ctx.strokeRect(1, 1, 108, 138)
  ctx.strokeStyle = warm ? 'rgba(180,120,130,0.45)' : 'rgba(100,155,220,0.45)'
  ctx.lineWidth = 1
  ctx.strokeRect(3.5, 3.5, 103, 133)
  return pic
}
const gradient = (id, colors) =>
  '<linearGradient id="' +
  id +
  '" x2="0.36" y2="1">' +
  colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="#${c}"/>`).join('') +
  '</linearGradient>'

// Small, hand-drawn desktop symbols. All paths use a 32-unit grid.
function sprites() {
  const xp = true
  const metal = xp ? 'url(#metal)' : '#c0c0c0'
  const screen = xp ? 'url(#glass)' : '#008080'
  const outline = xp ? '#435174' : 'black'
  const monitor = xp
    ? `
 <path fill="#536483" d="M2 24l18-5 9 4v4l-16 5-11-4z"/>
 <path fill="url(#metal)" d="M2 24l13-4 14 3-16 5zM3 25l10 4v2L3 27"/>
 <path fill="url(#metal)" stroke="#475987" d="M3 6L19 1l10 3v17l-16 5-10-4z"/>
 <path fill="#7488ab" d="M20 3l8 2v15l-7 2z"/>
 <path fill="#24346a" d="M5 8l14-4v15L5 22z"/>
 <path fill="url(#glass)" d="M6 9l12-4v13L6 21z"/>
 <path stroke="#384e7e" d="M23 8l4-1m-4 3 4-1m-4 3 4-1M16 29l8-2"/>
 <path stroke="white" d="M4 7l15-5M6 23l9-2"/>
 <path fill="#9aff56" d="M17 20h2v2h-2z"/>`
    : `
 <path fill="#999" stroke="#111" d="M6 2h21v19h-5v2h7v6H2v-6h8v-2H5V2z"/>
 <path fill="silver" stroke="#fff" d="M5 3h20v17H5zM3 24h24v4H3z"/>
 <path fill="#333" d="M7 5h16v12H7z"/>
 <path fill="#00828a" d="M8 6h14v10H8z"/>
 <path stroke="#74ffff" d="M9 13V7h9m-8 5 4-4"/>
 <path stroke="#000" d="M18 26h7m-8-7h3"/>
 <path fill="lime" d="M5 25h3v2H5z"/>`
  const folder = `<path stroke="${xp ? '#ad7721' : 'black'}" fill="${xp ? '#ffbb41' : '#fffe85'}" d="M2 27V6h11l3 3h13v18z"/>
 <path stroke="${xp ? '#c8973b' : 'black'}" fill="${xp ? 'url(#gold)' : '#ffff91'}" d="M2 27l2-16h27l-2 16z"/>
 <path stroke="white" d="M5 12h25M3 7h9"/>`
  const drive = `<path fill="${metal}" stroke="${outline}" d="M1 20l6-10h18l6 10v7H1z"/>
 <path fill="${xp ? '#8995a8' : '#888'}" d="M2 20h28v6H2z"/>
 <path stroke="white" d="M2 20h28M7 11h17"/>
 <path stroke="#273046" d="M12 23h15"/>
 <path fill="#a8ff50" d="M4 22h4v2H4z"/>`
  const lens =
    '<path stroke="#354e84" stroke-width="5" d="M15 17L4 29"/><path stroke="#94ccff" stroke-width="2" d="M15 16L4 28"/><circle cx="20" cy="12" r="10" fill="url(#ice)" stroke="#866032" stroke-width="2"/><path d="M13 12q1-7 9-7" stroke="white" stroke-width="2" fill="none"/>'
  const paper = `<path d="M5 1h15l7 7v22H5z" fill="white" stroke="${outline}"/><path d="M20 1v7h7" fill="${metal}" stroke="${outline}"/><path fill="none" d="M8 11h15M8 14h15M8 17h14M8 20h15M8 23h9" stroke="#567090"/>`
  const arrow = `<circle cx="16" cy="16" r="14.5" fill="url(#green)" stroke="#43862d"/><path d="M4 14Q7 2 18 3" stroke="white" fill="none"/><path fill="white" d="M24 14h-9V9l-8 7 8 7v-5h9z"/>`
  const tiny = (data, x = 14, y = 13) =>
    `<g transform="translate(${x} ${y}) scale(.56)">${data}</g>`
  const graphics = {
    pc: monitor,
    printer:
      folder +
      tiny(
        '<path stroke="black" fill="white" d="M7 2h19v15H7z"/><path stroke="black" fill="silver" d="M1 12h29v14H1z"/><path fill="gray" d="M6 19h19v3H6z"/><path fill="white" stroke="black" d="M7 21h17v9H7z"/>',
        10,
        8,
      ),
    dial: `${folder + tiny(monitor, 6, 7)}<path fill="#000080" d="M12 24h13v3H12z"/><path stroke="blue" stroke-dasharray="1 1" d="M19 22v5h10"/>`,
    calendar: `${folder}<path fill="white" stroke="black" d="M11 12h15v13H11z"/><path fill="navy" d="M11 12h15v3H11z"/><circle fill="white" stroke="red" cx="19" cy="20" r="4"/><path d="M19 17v3h2" fill="none" stroke="black"/>`,
    folder,
    drive,
    text: paper,
    network: `${tiny(monitor, 0, 1)}<path stroke="#222" d="M7 18v6h10" fill="none"/>${tiny(monitor)}`,
    docs:
      folder +
      '<path fill="#fff" stroke="#947431" d="M6 15l5-12 13 3-2 10z"/><path stroke="#7496c2" d="M12 6l9 2m-10 1 9 2"/><path fill="' +
      (xp ? 'url(#gold)' : '#ffff91') +
      '" stroke="#a47920" d="M2 27L5 14h26l-3 13z"/>',
    shared:
      folder +
      '<path fill="#f2b683" stroke="#865735" d="M1 24h8l5-4h5l-2 3 12-3v2l-11 7H9l-8 2z"/>',
    pictures:
      folder +
      '<path stroke="white" stroke-width="2" fill="url(#ice)" d="M12 12h16v12H12z"/><path fill="green" d="M12 24l4-8 4 5 3-3 5 6z"/>',
    music:
      folder +
      '<path stroke="navy" stroke-width="2" d="M14 24V13l12-3v11" fill="none"/><ellipse fill="navy" cx="11" cy="24" rx="4" ry="3"/><ellipse fill="navy" cx="23" cy="21" rx="4" ry="3"/>',
    cd:
      drive +
      '<circle fill="url(#disc)" stroke="#6a7386" cx="21" cy="12" r="10.5"/><circle fill="#fff" stroke="#697089" cx="21" cy="12" r="2.7"/>',
    floppy:
      drive +
      '<path fill="#39445e" stroke="#273046" d="M11 3h16l2 2v16H11z"/><path fill="silver" d="M14 3h11v7H14z"/><path d="M21 4h2v5h-2z"/><path fill="white" d="M14 13h12v7H14z"/><path stroke="#b12929" stroke-width="2" d="M14 19h12"/>',
    trash: `<path fill="${metal}" stroke="${outline}" d="M4 5h24l-4 23q-8 5-16 0z"/><ellipse stroke="${outline}" fill="${screen}" cx="16" cy="5" rx="12" ry="4"/><path fill="none" stroke="green" stroke-width="2" d="M12 17l4-5 4 5m1 1 1 4h-5m-1 0h-5l1-4"/>`,
    back: xp ? arrow : '<path fill="blue" stroke="navy" d="M2 16l12-10v7h15v6H14v7z"/>',
    next: '',
    go: '',
    up: `${folder}<path fill="#279034" stroke="#104913" d="M15 29v-9H9l9-10 9 10h-6v9z"/>`,
    find: lens,
    tree:
      tiny(folder, 0, 0) +
      tiny(folder, 13, 9) +
      tiny(folder, 13, 18) +
      '<path stroke="#707070" fill="none" d="M6 16v14h9M6 20h9"/>',
    views:
      '<path fill="white" stroke="navy" d="M2 4h28v24H2z"/><path stroke="#3270d9" stroke-width="4" d="M2 6h28"/><path stroke="#966e46" stroke-width="3" d="M5 13h4m-4 5h4m-4 5h4"/><path stroke="#5370ad" d="M11 13h15m-15 5h14m-14 5h15"/>',
    speaker:
      '<path fill="#ffda39" stroke="black" d="M1 13h7L19 4v24L8 20H1z"/><path fill="none" stroke="black" stroke-width="2" d="M23 10q5 6 0 12m3-16q8 10 0 20"/>',
    pad: '<path fill="url(#ice)" stroke="#2f5d6b" d="M7 2h23l-5 26-23 3z"/><path fill="white" stroke="#315c69" d="M8 6h21l-4 20-22 3z"/><path stroke="#7eb8cc" d="M11 10h14m-15 4h14M9 18h14M8 22h14"/><path stroke="#183857" stroke-width="3" stroke-dasharray="1 2" d="M9 4h20"/>',
    info: '<circle fill="url(#glass)" stroke="navy" cx="16" cy="16" r="14"/><path fill="white" d="M14 6h4v4h-4zM14 13h4v12h-4z"/>',
    control: monitor + tiny(viewsIcon()),
    cut: '<path fill="none" stroke="#222" stroke-width="2" d="M25 1L9 22m-2-21 16 21"/><g stroke-width="2" stroke="#000098" fill="none"><circle cx="8" cy="25" r="5"/><circle cx="24" cy="25" r="5"/></g>',
    copy: tiny(paper, 1, 1) + tiny(paper, 11, 12),
    paste:
      '<path fill="#d3911a" stroke="#463722" d="M3 5h19v24H3z"/><path fill="silver" stroke="black" d="M9 2h9v6H9z"/>' +
      tiny(paper, 13, 11),
    desktop: monitor + tiny(paper),
  }
  graphics.next = `<g transform="translate(32 0) scale(-1 1)">${graphics.back}</g>`
  graphics.go = graphics.next
  return `<svg width="0" height="0" style="position:absolute" xmlns="http://www.w3.org/2000/svg"><defs>${gradient('metal', ['ffffff', 'e4ecfa', 'acbcd0', '7486a0']) + gradient('glass', ['183770', '1051bc', '49bafa', 'c2f9ff']) + gradient('gold', ['fff6c0', 'ffe181', 'ffcf55', 'ffc136']) + gradient('green', ['b2f577', '67c746', '269c20', '57b336']) + gradient('ice', ['ffffff', '8ee4ff', '6ab3df']) + gradient('disc', ['a2e7ff', 'e8ebff', 'fffda0', 'f1ace9', '83bdff'])}${Object.entries(
    graphics,
  )
    .map(
      ([key, g]) =>
        '<symbol id="g-' +
        key +
        '" viewBox="0 0 32 32" shape-rendering="' +
        (xp ? 'geometricPrecision' : 'crispEdges') +
        '">' +
        g +
        '</symbol>',
    )
    .join('')}</defs></svg>`
}
function viewsIcon() {
  return '<path stroke="navy" fill="white" d="M1 4h30v24H1z"/><path stroke="#156dcc" stroke-width="5" d="M1 6h30"/><path stroke="#444" stroke-width="2" d="M4 13h22M4 18h12M4 23h19"/>'
}
const shapes = {
  pc: '<rect x="3" y="4" width="26" height="21" rx="3" fill="#d5d9da"/><rect x="6" y="6" width="20" height="16" rx="2" fill="url(#blue)"/><path fill="#b0b7b7" d="M12 25h9l4 4H7Z"/><path fill="#e6e6de" d="M3 29h26v4H3z"/><path stroke="white" d="M8 17V8h13"/><rect x="23" y="30" width="2" height="2" fill="lime"/>',
  folder:
    '<path fill="#f3ae27" d="M2 9h12l4 3h14v19H2z"/><path fill="white" d="M7 22V3h16l5 5v14Z"/><path stroke="#658bc6" d="M10 7h12M10 10h15M10 13h15"/><path fill="url(#sun)" d="M3 31l2-15h29l-3 15Z"/>',
  world:
    '<circle cx="18" cy="17" r="14" fill="url(#blue)"/><path fill="#80d547" stroke="#539235" d="M5 15l4-7 7-4 5 1-6 5 7 4-2 5 5 2-7 9-6-9 1-6Z"/><ellipse stroke="#ffca47" stroke-width="2.5" fill="none" transform="rotate(-31 18 17)" cx="18" cy="17" rx="19" ry="6"/>',
  bin: '<path fill="#c0dade" d="M5 8l4 23 10 3 9-3 3-23Z"/><path stroke="#53874b" stroke-width="3" fill="none" d="M12 20l6-8 6 9M19 18l5 3 1-5M12 19l-1 5 11 1"/><ellipse fill="#eaffff" cx="18" cy="8" rx="14" ry="4"/><ellipse fill="#647e94" cx="18" cy="8" rx="11" ry="2"/>',
  talk: '<path fill="url(#blue)" d="M2 15a15 12 0 1 1 10 12l-8 5 2-10Z"/><path fill="#fff" stroke="none" d="M7 15h4v4H7zm7 0h4v4h-4zm7 0h4v4h-4Z"/><path fill="url(#sun)" d="M25 15l2 5 7 1-5 5 1 6-6-3-5 3 1-7-4-4 6-1Z"/>',
  house:
    '<path fill="#fbe9bc" d="M6 14h23v17H6Z"/><path fill="#db512a" d="M2 17L17 2l17 15h-6L17 8 7 17Z"/><path fill="#326fba" d="M12 20h9v11h-9Z"/>',
  mail: '<rect fill="url(#sun)" x="2" y="7" width="32" height="22" rx="2"/><path fill="#fff4be" d="M3 8l15 12L33 8M3 28l11-11m8 0 11 11"/>',
  video:
    '<circle fill="#cadbe5" cx="17" cy="15" r="13"/><circle fill="url(#blue)" cx="17" cy="15" r="9"/><circle fill="#173663" cx="17" cy="15" r="4"/><path fill="#609ddb" d="M8 27h17l4 5H4Z"/>',
  music:
    '<circle cx="16" cy="18" r="14" fill="url(#sun)"/><circle cx="16" cy="18" r="5" fill="#eee"/><path fill="url(#blue)" d="M18 5l15-3v22a5 4 0 1 1-3-4V9l-9 2v17a5 4 0 1 1-3-4z"/>',
  game: '<path fill="url(#blue)" d="M9 8h18q6 0 8 19-3 6-11-4H12Q3 33 1 27 3 8 9 8Z"/><path fill="#fff" d="M8 11h4v4h4v3h-4v4H8v-4H4v-3h4Z"/><circle cx="28" cy="14" r="3" fill="#f66040"/><circle cx="22" cy="19" r="3" fill="url(#sun)"/>',
  shield:
    '<path fill="#86c934" d="M17 2L3 7q0 20 14 27Q31 24 31 7z"/><path fill="white" d="M14 7h6v7h7v6h-7v8h-6v-8H7v-6h7Z"/>',
  phone: '<path fill="#53bd48" d="M4 6l6-4 4 10-3 4 9 8 4-4 9 5-3 6Q12 33 4 6Z"/>',
  gift: '<rect fill="#eb4938" x="4" y="10" width="27" height="21"/><path fill="#ffc709" d="M15 30V12Q1 10 6 4q6-3 11 6 6-11 11-6 5 6-8 8v18Z"/>',
  person:
    '<circle cx="17" cy="10" r="8" fill="url(#sun)"/><path fill="url(#blue)" d="M3 32Q5 9 18 20 33 10 32 32Z"/>',
  write: '<path fill="#ffc125" d="M4 30l3-9L26 2l7 7-19 19Z"/>',
  image:
    '<path fill="#e9f6ff" d="M2 4h31v26H2Z"/><circle fill="#ffcf26" cx="10" cy="11" r="4"/><path fill="#78af48" d="M5 27l8-11 4 6 5-13 9 18Z"/>',
  bell: '<path fill="url(#sun)" d="M4 28C13 19 5 7 16 6V2h4v4c13 2 2 14 12 22Z"/><circle fill="#c77814" cx="18" cy="31" r="3"/>',
}
const gradients = `<svg style="position:absolute;width:0;height:0"><defs><linearGradient id="blue" x2="0" y2="1"><stop stop-color="#77d5ff"/><stop offset="1" stop-color="#1845ae"/></linearGradient><linearGradient id="sun" x2="0" y2="1"><stop stop-color="#fff9a1"/><stop offset="1" stop-color="#ee9417"/></linearGradient></defs></svg>`
