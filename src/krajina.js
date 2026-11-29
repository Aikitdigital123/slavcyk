// 🏞️ Krajina kolem Skorkova: nebe, den a noc, roční období, kopce s kostelem,
// řeka Jizera, borový les, ranní mlha, duha, padající lístky, sníh a světlušky.

const DEN = 240 // délka dne v sekundách (den, soumrak, noc, svítání)
let pocatek = null

// pro zkoušení: nastaví denní dobu (0 = ráno, 0.8 = noc)
export function nastavDen (t, f) { pocatek = t - f * DEN * 1000 }

export function denniCas (t) {
  if (pocatek === null) pocatek = t - 0.04 * DEN * 1000 // hra začíná ráno
  const f = (((t - pocatek) / 1000) % DEN) / DEN
  let noc = 0
  if (f < 0.62) noc = 0
  else if (f < 0.7) noc = (f - 0.62) / 0.08
  else if (f < 0.92) noc = 1
  else noc = 1 - (f - 0.92) / 0.08
  const mlha = f > 0.9 ? (f - 0.9) / 0.1 : f < 0.1 ? 1 - f / 0.1 : 0
  return { f, noc, mlha, svitani: f > 0.9 || f < 0.04, soumrak: f > 0.6 && f < 0.72 }
}

const NEBE = [
  ['#68bdfa', '#e2f6ff'], // jaro
  ['#4aa8f5', '#d2efff'], // léto
  ['#7fb2dc', '#f4e3c6'], // podzim
  ['#9dbfdc', '#eef3f8'] // zima
]
const KOPCE = [
  ['#a9dc9a', '#7fc56f'],
  ['#9bd18a', '#6db35a'],
  ['#d2c27a', '#b9a05a'],
  ['#e8eef4', '#d2dde8']
]
function mix (a, b, t) {
  const p = s => s[0] === '#' ? [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)] : s.match(/\d+/g).map(Number)
  const x = p(a); const y = p(b)
  return `rgb(${Math.round(x[0] + (y[0] - x[0]) * t)},${Math.round(x[1] + (y[1] - x[1]) * t)},${Math.round(x[2] + (y[2] - x[2]) * t)})`
}

const hvezdy = Array.from({ length: 70 }, (_, n) => ({ x: (n * 0.6180339) % 1, y: ((n * 0.4142) % 1) * 0.55, f: n }))
const castice = []
const svetlusky = Array.from({ length: 14 }, (_, n) => ({ x: Math.random(), y: 0.55 + Math.random() * 0.25, f: n * 1.7 }))

// ---------- pozadí (před kostkami) ----------
export function kresliKrajinu (ctx, K) {
  const { w, h, cell, zem, t, tma, noc, mlha, obdobi, duha } = K
  const temno = Math.max(noc, tma * 0.85)
  // nebe
  const [nh, nd] = NEBE[obdobi]
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, mix(mix(nh, '#0b1430', noc), '#2b3445', tma * (1 - noc)))
  g.addColorStop(1, mix(mix(nd, '#27315c', noc), '#566070', tma * (1 - noc)))
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h)
  // červánky při soumraku a svítání
  const cerv = Math.sin(Math.PI * Math.min(1, Math.max(0, noc))) * (1 - tma)
  if (cerv > 0.02) {
    const c = ctx.createLinearGradient(0, h * 0.25, 0, zem)
    c.addColorStop(0, 'rgba(255,150,90,0)'); c.addColorStop(1, `rgba(255,140,80,${0.55 * cerv})`)
    ctx.fillStyle = c; ctx.fillRect(0, h * 0.25, w, zem - h * 0.25)
  }
  // hvězdy
  if (noc > 0.25) {
    for (const s of hvezdy) {
      const a = (noc - 0.25) / 0.75 * (0.5 + 0.5 * Math.sin(t / 600 + s.f)) * (1 - tma)
      ctx.fillStyle = `rgba(255,255,235,${a})`
      ctx.fillRect(s.x * w, s.y * h, 2, 2)
    }
  }
  // slunce / měsíc po obloze
  const { f } = K.den
  const sr = Math.max(26, cell * 0.85)
  if (noc < 1) {
    const p = Math.min(1, f / 0.66)
    const sx = w * (0.08 + p * 0.84); const sy = h * (0.42 - Math.sin(p * Math.PI) * 0.3)
    ctx.save(); ctx.globalAlpha = (1 - noc) * (1 - tma * 0.85)
    ctx.translate(sx, sy); ctx.rotate(t / 6000)
    ctx.fillStyle = noc > 0.05 ? 'rgba(255,170,90,.5)' : 'rgba(255,230,120,.55)'
    for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.fillRect(sr * 1.15, -3, sr * 0.5, 6) }
    ctx.beginPath(); ctx.arc(0, 0, sr, 0, Math.PI * 2); ctx.fillStyle = noc > 0.05 ? '#ffb347' : '#ffd84a'; ctx.fill()
    ctx.restore()
  }
  if (noc > 0) {
    const p = f >= 0.62 ? (f - 0.62) / 0.38 : 1
    const mx = w * (0.1 + p * 0.8); const my = h * (0.38 - Math.sin(p * Math.PI) * 0.26)
    ctx.save(); ctx.globalAlpha = noc * (1 - tma * 0.8)
    // úplněk se září a krátery
    const z = ctx.createRadialGradient(mx, my, sr * 0.6, mx, my, sr * 2.2)
    z.addColorStop(0, 'rgba(240,240,210,.35)'); z.addColorStop(1, 'rgba(240,240,210,0)')
    ctx.fillStyle = z; ctx.beginPath(); ctx.arc(mx, my, sr * 2.2, 0, Math.PI * 2); ctx.fill()
    const mg = ctx.createRadialGradient(mx - sr * 0.25, my - sr * 0.25, sr * 0.1, mx, my, sr * 0.8)
    mg.addColorStop(0, '#fffdf0'); mg.addColorStop(1, '#d9d4b8')
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, sr * 0.8, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = 'rgba(160,150,120,.35)'
    for (const [dx, dy, rr] of [[-0.25, -0.1, 0.18], [0.2, 0.2, 0.13], [0.1, -0.35, 0.09], [-0.1, 0.35, 0.08]]) { ctx.beginPath(); ctx.arc(mx + dx * sr, my + dy * sr, rr * sr, 0, Math.PI * 2); ctx.fill() }
    ctx.restore()
  }

  const tmavost = Math.min(0.75, temno * 0.75)
  const T = b => mix(b, '#14203a', tmavost)
  // rovina Středolabské tabule: daleký obzor, Skorkov na mírném návrší, Jizera, les, pole
  const obzor = x => zem - cell * 3.0 - cell * 0.25 * Math.sin(x * 0.004 + 1.3)
  ctx.fillStyle = T(mix(KOPCE[obdobi][0], '#c9d9e6', 0.45))
  ctx.beginPath(); ctx.moveTo(0, h)
  for (let x = 0; x <= w + 20; x += 16) ctx.lineTo(x, obzor(x))
  ctx.lineTo(w, h); ctx.closePath(); ctx.fill()
  // vzdálený les na obzoru a zámek v Benátkách nad Jizerou
  ctx.fillStyle = T(mix(obdobi === 3 ? '#8fa3a8' : '#5f8a5a', '#c9d9e6', 0.35))
  for (let x = 0; x < w * 0.42; x += cell * 0.22) { ctx.beginPath(); ctx.ellipse(x, obzor(x) + cell * 0.05, cell * 0.2, cell * (0.18 + 0.06 * Math.sin(x)), 0, 0, Math.PI * 2); ctx.fill() }
  kresliZamek(ctx, w * 0.91, obzor(w * 0.91), cell, tmavost, noc)
  popisek(ctx, 'zámek Benátky', w * 0.91, obzor(w * 0.91) - cell * 1.3, cell, tmavost)
  popisek(ctx, 'Podbrahy', w * 0.47, obzor(w * 0.47) - cell * 0.35, cell, tmavost)
  // mírné návrší se Skorkovem
  const nav = x => zem - cell * 2.35 - cell * 0.55 * Math.exp(-Math.pow((x - w * 0.68) / (w * 0.18), 2))
  ctx.fillStyle = T(KOPCE[obdobi][0])
  ctx.beginPath(); ctx.moveTo(0, h)
  for (let x = 0; x <= w + 20; x += 16) ctx.lineTo(x, nav(x))
  ctx.lineTo(w, h); ctx.closePath(); ctx.fill()
  kresliVesnici(ctx, w * 0.68, nav, cell, tmavost, noc, obdobi, t)
  popisek(ctx, 'Skorkov', w * 0.68, nav(w * 0.68) - cell * 2.15, cell, tmavost, true)
  // řeka Jizera s vrbami a olšemi na březích
  const rekaY = x => zem - cell * 1.55 + Math.sin(x * 0.006 + 0.5) * cell * 0.2
  ctx.fillStyle = mix(obdobi === 3 ? '#cfe3f2' : '#5aa7d8', '#14223f', tmavost)
  ctx.beginPath(); ctx.moveTo(0, rekaY(0))
  for (let x = 0; x <= w + 20; x += 16) ctx.lineTo(x, rekaY(x))
  for (let x = w + 20; x >= 0; x -= 16) ctx.lineTo(x, rekaY(x) + cell * 0.32)
  ctx.closePath(); ctx.fill()
  ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - tmavost)})`; ctx.lineWidth = 1.5
  for (let x = (t / 40) % 90 - 90; x < w; x += 90) { ctx.beginPath(); ctx.moveTo(x, rekaY(x) + cell * 0.14); ctx.lineTo(x + 30, rekaY(x + 30) + cell * 0.14); ctx.stroke() }
  for (let n = 0; n * cell * 1.3 < w + cell; n++) {
    const x = n * cell * 1.3 + Math.sin(n * 5.1) * cell * 0.4
    if (Math.sin(n * 1.7) > 0.3) kresliVrbu(ctx, x, rekaY(x) + cell * 0.02, cell * 0.55, tmavost, obdobi, t, n)
  }
  popisek(ctx, 'Jizera', w * 0.4, rekaY(w * 0.4) + cell * 0.24, cell, tmavost, false, true)
  // les u Otradovic: borovice na písku smíchané s duby
  const okrajLesa = x => rekaY(x) + cell * 0.55
  for (let n = 0; n * cell * 0.5 < w * 0.42; n++) {
    const x = n * cell * 0.5 + Math.sin(n * 7.3) * cell * 0.15
    const y = okrajLesa(x) + cell * 0.1 * Math.sin(n * 3.1)
    if (n % 3 === 1) kresliDub(ctx, x, y, cell * (0.7 + 0.2 * Math.sin(n * 2.3)), tmavost, obdobi, t, n)
    else kresliBorovici(ctx, x, y, cell * (0.75 + 0.25 * Math.sin(n * 3.3)), temno, obdobi, t, n)
  }
  popisek(ctx, 'les u Otradovic', w * 0.4, okrajLesa(w * 0.4) - cell * 1.35, cell, tmavost)
  // pole v rovině podle ročního období
  const POLE = [['#e8d84a', '#8cc65a'], ['#e2c56a', '#7cb84f'], ['#9a7350', '#c9b07a'], ['#eef3f8', '#dfe7ef']][obdobi]
  const poleY = x => zem - cell * 0.75 + Math.sin(x * 0.008 + 2) * cell * 0.12
  for (let pas = 0; pas < 6; pas++) {
    const x0 = w * 0.42 + pas * w * 0.1 - w * 0.02; const x1 = x0 + w * 0.1 + 2
    ctx.fillStyle = T(POLE[pas % 2])
    ctx.beginPath(); ctx.moveTo(x0, poleY(x0)); ctx.lineTo(x1, poleY(x1)); ctx.lineTo(x1 + w * 0.03, h); ctx.lineTo(x0 + w * 0.03, h); ctx.closePath(); ctx.fill()
    ctx.strokeStyle = `rgba(0,0,0,${0.08 * (1 - tmavost)})`; ctx.lineWidth = 1
    for (let k = 1; k < 5; k++) { const y = poleY(x0) + k * cell * 0.15; ctx.beginPath(); ctx.moveTo(x0 + 2, y); ctx.lineTo(x1, y); ctx.stroke() }
  }
  // nejbližší louka pod lesem
  ctx.fillStyle = T(KOPCE[obdobi][1])
  ctx.beginPath(); ctx.moveTo(0, h)
  for (let x = 0; x <= w * 0.44; x += 16) ctx.lineTo(x, zem - cell * 0.55 + Math.sin(x * 0.02) * cell * 0.08)
  ctx.lineTo(w * 0.46, h); ctx.closePath(); ctx.fill()
  // ranní mlha nad Jizerou
  if (mlha > 0.02) {
    for (let n = 0; n < 3; n++) {
      const y = rekaY(w / 2) - cell * (0.2 + n * 0.4)
      const m = ctx.createLinearGradient(0, y - cell * 0.6, 0, y + cell * 0.6)
      m.addColorStop(0, 'rgba(255,255,255,0)'); m.addColorStop(0.5, `rgba(240,245,250,${0.5 * mlha})`); m.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = m
      ctx.fillRect(-50 + Math.sin(t / 4000 + n) * 40, y - cell * 0.6, w + 100, cell * 1.2)
    }
  }
  // duha po bouřce
  if (duha > 0.01) {
    const barvy = ['#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#007aff', '#5856d6']
    ctx.save(); ctx.globalAlpha = 0.35 * duha
    for (let n = 0; n < barvy.length; n++) {
      ctx.strokeStyle = barvy[n]; ctx.lineWidth = cell * 0.18
      ctx.beginPath(); ctx.arc(w * 0.35, zem + cell, w * 0.42 - n * cell * 0.18, Math.PI, Math.PI * 2); ctx.stroke()
    }
    ctx.restore()
  }
}

// nenápadný popisek v krajině
function popisek (ctx, text, x, y, c, tmavost, vetsi = false, kurziva = false) {
  ctx.save()
  ctx.font = `${kurziva ? 'italic ' : ''}${vetsi ? 700 : 600} ${Math.max(11, c * (vetsi ? 0.3 : 0.24))}px -apple-system, system-ui, sans-serif`
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillStyle = `rgba(255,255,255,${0.62 - tmavost * 0.25})`
  ctx.shadowColor = 'rgba(20,40,60,.35)'; ctx.shadowBlur = 3
  ctx.fillText(text, x, y)
  ctx.restore()
}

// Skorkov: kostel s kostnicí, domky se zahrádkami, ovocné stromy
function kresliVesnici (ctx, cx, nav, c, tm, noc, obdobi, t) {
  const DOMY = [[-2.6, 0.75, '#efe6d2', '#a2482e'], [-1.7, 0.6, '#f4efe4', '#8a3a24'], [1.3, 0.7, '#e9dcc4', '#9c4a2a'], [2.2, 0.62, '#f2ece0', '#7d3420'], [3.1, 0.55, '#efe3cc', '#a85a34'], [-3.5, 0.55, '#ece2cf', '#8e3e26']]
  for (const [dx, v, stena, strecha] of DOMY) {
    const x = cx + dx * c * 0.62; const y = nav(x) + c * 0.05; const s = c * v * 0.62
    ctx.fillStyle = mix(stena, '#3a4058', tm); ctx.fillRect(x - s * 0.6, y - s * 0.8, s * 1.2, s * 0.8)
    ctx.fillStyle = mix(strecha, '#2a2030', tm)
    ctx.beginPath(); ctx.moveTo(x - s * 0.75, y - s * 0.78); ctx.lineTo(x, y - s * 1.35); ctx.lineTo(x + s * 0.75, y - s * 0.78); ctx.closePath(); ctx.fill()
    ctx.fillStyle = noc > 0.4 ? `rgba(255,210,110,${0.5 + 0.5 * noc})` : mix('#6a7a8a', '#202838', tm)
    ctx.fillRect(x - s * 0.35, y - s * 0.55, s * 0.22, s * 0.22); ctx.fillRect(x + s * 0.12, y - s * 0.55, s * 0.22, s * 0.22)
    // komín, v zimě se z něj kouří
    ctx.fillStyle = mix('#7a4a3a', '#2a2030', tm); ctx.fillRect(x + s * 0.3, y - s * 1.25, s * 0.14, s * 0.3)
    if (obdobi === 3) for (let k = 0; k < 3; k++) { ctx.fillStyle = `rgba(230,235,240,${0.35 - k * 0.1})`; ctx.beginPath(); ctx.arc(x + s * 0.37 + Math.sin(t / 900 + k + dx) * s * 0.15, y - s * (1.4 + k * 0.3), s * (0.12 + k * 0.05), 0, Math.PI * 2); ctx.fill() }
    // plot zahrádky
    ctx.strokeStyle = mix('#c9b28a', '#2a2a38', tm); ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(x + s * 0.65, y); ctx.lineTo(x + s * 1.3, y)
    for (let k = 0; k < 4; k++) { ctx.moveTo(x + s * (0.68 + k * 0.2), y); ctx.lineTo(x + s * (0.68 + k * 0.2), y - s * 0.2) }
    ctx.stroke()
  }
  // ovocné stromy v zahradách
  for (const dx of [-2.15, 1.75, 2.65]) {
    const x = cx + dx * c * 0.62; const y = nav(x) + c * 0.05
    kresliDub(ctx, x, y, c * 0.42, tm, obdobi, t, dx * 10, true)
  }
  kresliKostel(ctx, cx, nav(cx), c, tm / 0.75, noc, obdobi)
}

function kresliZamek (ctx, x, y, c, tm, noc) {
  const s = c * 0.35
  const stena = mix(mix('#efe4cf', '#c9d9e6', 0.35), '#2e3650', tm)
  const strecha = mix(mix('#8a4a34', '#c9d9e6', 0.35), '#241c2c', tm)
  ctx.fillStyle = stena; ctx.fillRect(x - s * 1.6, y - s * 1.1, s * 3.2, s * 1.1)
  ctx.fillStyle = strecha; ctx.fillRect(x - s * 1.7, y - s * 1.35, s * 3.4, s * 0.28)
  // věž s cibulí
  ctx.fillStyle = stena; ctx.fillRect(x - s * 0.3, y - s * 2.1, s * 0.6, s * 1.0)
  ctx.fillStyle = strecha; ctx.beginPath(); ctx.ellipse(x, y - s * 2.25, s * 0.38, s * 0.25, 0, 0, Math.PI * 2); ctx.fill()
  ctx.fillRect(x - s * 0.04, y - s * 2.75, s * 0.08, s * 0.35)
  ctx.fillStyle = noc > 0.4 ? `rgba(255,210,110,${0.4 + 0.5 * noc})` : mix('#8a96a6', '#202838', tm)
  for (let k = 0; k < 5; k++) ctx.fillRect(x - s * 1.35 + k * s * 0.62, y - s * 0.8, s * 0.22, s * 0.32)
}

function kresliVrbu (ctx, x, y, v, tm, obdobi, t, n) {
  ctx.strokeStyle = mix('#6a5a44', '#1a1a20', tm); ctx.lineWidth = Math.max(1.5, v * 0.1)
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - v * 0.7); ctx.stroke()
  const barva = obdobi === 3 ? null : mix(['#a9cf7a', '#86a86a', '#b8a25a'][Math.min(obdobi, 2)], '#121a18', tm)
  if (!barva) { ctx.strokeStyle = mix('#8a7a64', '#1a1a20', tm); ctx.lineWidth = 1; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(x, y - v * 0.7); ctx.quadraticCurveTo(x + k * v * 0.2, y - v * 1.1, x + k * v * 0.35, y - v * 0.35); ctx.stroke() } return }
  ctx.fillStyle = barva
  const kyv = Math.sin(t / 1300 + n) * v * 0.04
  ctx.beginPath(); ctx.ellipse(x + kyv, y - v * 0.85, v * 0.5, v * 0.38, 0, 0, Math.PI * 2); ctx.fill()
  // převislé větvičky
  ctx.strokeStyle = barva; ctx.lineWidth = Math.max(1, v * 0.05)
  for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(x + k * v * 0.13 + kyv, y - v * 0.7); ctx.lineTo(x + k * v * 0.15 + kyv * 1.5, y - v * 0.25); ctx.stroke() }
}

function kresliDub (ctx, x, y, v, tm, obdobi, t, n, ovocny = false) {
  ctx.strokeStyle = mix('#5a4030', '#1a1a20', tm); ctx.lineWidth = Math.max(1.5, v * 0.1)
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - v * 0.8); ctx.stroke()
  if (obdobi === 3) {
    ctx.lineWidth = Math.max(1, v * 0.05)
    for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(x, y - v * 0.6); ctx.lineTo(x + k * v * 0.22, y - v * (1.05 + Math.abs(k) * -0.08)); ctx.stroke() }
    ctx.fillStyle = mix('#ffffff', '#8a95ad', tm * 0.8)
    ctx.beginPath(); ctx.ellipse(x, y - v * 1.05, v * 0.35, v * 0.06, 0, 0, Math.PI * 2); ctx.fill()
    return
  }
  const zel = mix([ovocny ? '#9ad070' : '#8cc46a', '#4f8a3a', '#d08a2e'][obdobi], '#121a18', tm)
  const kyv = Math.sin(t / 1400 + n) * v * 0.03
  ctx.fillStyle = zel
  for (const [dx, dy, r] of [[0, -1.05, 0.42], [-0.28, -0.88, 0.3], [0.3, -0.9, 0.3], [0, -0.8, 0.3]]) { ctx.beginPath(); ctx.arc(x + kyv + dx * v, y + dy * v, r * v, 0, Math.PI * 2); ctx.fill() }
  if (ovocny && obdobi === 0) { ctx.fillStyle = mix('#ffe0ea', '#3a3a48', tm); for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(x + Math.sin(k * 2.4 + n) * v * 0.3, y - v * (0.95 + Math.cos(k * 1.7) * 0.15), v * 0.05, 0, Math.PI * 2); ctx.fill() } }
  if (ovocny && obdobi === 1) { ctx.fillStyle = mix('#d63a2a', '#3a2a2a', tm); for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(x + Math.sin(k * 2.4 + n) * v * 0.28, y - v * (0.9 + Math.cos(k * 1.7) * 0.15), v * 0.045, 0, Math.PI * 2); ctx.fill() } }
}

function kresliKostel (ctx, x, y, c, temno, noc, obdobi) {
  const s = c * 0.55
  const stena = mix('#f2ede2', '#3a4058', Math.min(0.8, temno * 0.8))
  const strecha = mix('#9a4b32', '#2a2030', Math.min(0.8, temno * 0.8))
  ctx.save(); ctx.translate(x, y + s * 0.4)
  // loď
  ctx.fillStyle = stena; ctx.fillRect(-s * 0.2, -s * 1.1, s * 1.9, s * 1.1)
  ctx.fillStyle = strecha
  ctx.beginPath(); ctx.moveTo(-s * 0.3, -s * 1.1); ctx.lineTo(s * 0.75, -s * 1.75); ctx.lineTo(s * 1.8, -s * 1.1); ctx.closePath(); ctx.fill()
  // věž s jehlanem a křížem
  ctx.fillStyle = stena; ctx.fillRect(-s * 0.75, -s * 2.3, s * 0.65, s * 2.3)
  ctx.fillStyle = strecha
  ctx.beginPath(); ctx.moveTo(-s * 0.85, -s * 2.3); ctx.lineTo(-s * 0.425, -s * 3.4); ctx.lineTo(s * 0.0, -s * 2.3); ctx.closePath(); ctx.fill()
  ctx.strokeStyle = strecha; ctx.lineWidth = Math.max(1.5, s * 0.06)
  ctx.beginPath(); ctx.moveTo(-s * 0.425, -s * 3.4); ctx.lineTo(-s * 0.425, -s * 3.75); ctx.moveTo(-s * 0.55, -s * 3.6); ctx.lineTo(-s * 0.3, -s * 3.6); ctx.stroke()
  if (obdobi === 3) { ctx.fillStyle = mix('#ffffff', '#8a95ad', temno * 0.7); ctx.beginPath(); ctx.moveTo(-s * 0.3, -s * 1.1); ctx.lineTo(s * 0.75, -s * 1.75); ctx.lineTo(s * 1.8, -s * 1.1); ctx.lineTo(s * 1.6, -s * 1.15); ctx.lineTo(s * 0.75, -s * 1.62); ctx.lineTo(-s * 0.1, -s * 1.15); ctx.closePath(); ctx.fill() }
  // okna (v noci svítí)
  ctx.fillStyle = noc > 0.4 ? `rgba(255,210,110,${0.4 + 0.6 * noc})` : mix('#6a7a8a', '#202838', temno)
  for (const ox of [s * 0.15, s * 0.65, s * 1.15]) { ctx.beginPath(); ctx.ellipse(ox + s * 0.1, -s * 0.6, s * 0.09, s * 0.2, 0, 0, Math.PI * 2); ctx.fill() }
  ctx.beginPath(); ctx.arc(-s * 0.425, -s * 1.7, s * 0.12, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
}

function kresliBorovici (ctx, x, y, v, temno, obdobi, t, n) {
  const tm = Math.min(0.8, temno * 0.8)
  ctx.strokeStyle = mix('#b5653a', '#2a1a18', tm); ctx.lineWidth = Math.max(1.5, v * 0.06)
  const kyv = Math.sin(t / 1500 + n) * v * 0.02
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + v * 0.05, y - v * 0.6, x + kyv, y - v * 1.1); ctx.stroke()
  const zel = mix(obdobi === 3 ? '#3e6a4a' : '#2f5d33', '#0d1a14', tm)
  ctx.fillStyle = zel
  for (const [dx, dy, rx, ry] of [[0, -1.12, 0.38, 0.14], [-0.2, -1.0, 0.25, 0.1], [0.22, -0.98, 0.24, 0.1], [0.05, -1.25, 0.24, 0.1]]) {
    ctx.beginPath(); ctx.ellipse(x + kyv + dx * v, y + dy * v, rx * v, ry * v, 0, 0, Math.PI * 2); ctx.fill()
  }
  if (obdobi === 3) {
    ctx.fillStyle = mix('#ffffff', '#8a95ad', tm)
    for (const [dx, dy, rx] of [[0, -1.19, 0.3], [0.05, -1.31, 0.18]]) { ctx.beginPath(); ctx.ellipse(x + kyv + dx * v, y + dy * v, rx * v, v * 0.045, 0, 0, Math.PI * 2); ctx.fill() }
  }
}

// ---------- částice ročních období (nad krajinou) ----------
export function aktualizujObdobi (dt, K) {
  const { w, h, obdobi, noc } = K
  const mira = [1.5, 0, 2.5, 6][obdobi]
  if (Math.random() < dt * mira && castice.length < 80) {
    castice.push({ x: Math.random() * w, y: -10, vx: (Math.random() - 0.3) * 25, vy: 20 + Math.random() * 30, u: Math.random() * 6, typ: obdobi })
  }
  for (const p of castice) { p.x += (p.vx + Math.sin(p.u) * 15) * dt; p.y += p.vy * dt; p.u += dt * 2 }
  for (let i = castice.length - 1; i >= 0; i--) if (castice[i].y > h + 10) castice.splice(i, 1)
  for (const s of svetlusky) { s.f += dt }
  K.noc = noc
}

export function kresliObdobi (ctx, K) {
  const { cell } = K
  for (const p of castice) {
    if (p.typ === 3) { ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.5, cell * 0.04), 0, Math.PI * 2); ctx.fill() } else {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.u)
      ctx.fillStyle = p.typ === 0 ? '#ffc4d6' : ['#e0862b', '#c8531a', '#e8b23a'][Math.floor(p.u * 3) % 3]
      ctx.beginPath(); ctx.ellipse(0, 0, cell * 0.08, cell * 0.04, 0, 0, Math.PI * 2); ctx.fill()
      ctx.restore()
    }
  }
}

// světlušky v letní noci (kreslí se po ztmavení)
export function kresliSvetlusky (ctx, K) {
  const { w, h, noc, obdobi, t } = K
  if (obdobi !== 1 || noc < 0.4) return false
  ctx.save(); ctx.globalCompositeOperation = 'lighter'
  for (const s of svetlusky) {
    const x = (s.x + Math.sin(s.f * 0.3) * 0.05) * w; const y = (s.y + Math.sin(s.f * 0.5) * 0.04) * h
    const a = (noc - 0.4) / 0.6 * (0.5 + 0.5 * Math.sin(t / 300 + s.f * 3))
    const g = ctx.createRadialGradient(x, y, 0, x, y, 10)
    g.addColorStop(0, `rgba(220,255,120,${a})`); g.addColorStop(1, 'rgba(220,255,120,0)')
    ctx.fillStyle = g; ctx.fillRect(x - 10, y - 10, 20, 20)
  }
  ctx.restore()
  return true
}
