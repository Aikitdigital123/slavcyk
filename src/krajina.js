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

  const [k1, k2] = KOPCE[obdobi]
  const tmavost = Math.min(0.75, temno * 0.75)
  // vzdálené kopce s kostelem
  const daleko = x => zem - cell * 2.6 - cell * 2.2 * (0.5 + 0.5 * Math.sin(x * 0.0045 + 1.1)) - cell * 0.6 * Math.sin(x * 0.013)
  ctx.fillStyle = mix(mix(k1, '#c9d9e6', 0.35), '#1a2440', tmavost)
  ctx.beginPath(); ctx.moveTo(0, h)
  for (let x = 0; x <= w + 20; x += 16) ctx.lineTo(x, daleko(x))
  ctx.lineTo(w, h); ctx.closePath(); ctx.fill()
  kresliKostel(ctx, w * 0.72, daleko(w * 0.72), cell, temno, noc, obdobi)
  // řeka Jizera v údolí
  const rekaY = x => zem - cell * 1.55 + Math.sin(x * 0.006 + 0.5) * cell * 0.25
  ctx.fillStyle = mix(obdobi === 3 ? '#cfe3f2' : '#5aa7d8', '#14223f', tmavost)
  ctx.beginPath(); ctx.moveTo(0, rekaY(0))
  for (let x = 0; x <= w + 20; x += 16) ctx.lineTo(x, rekaY(x))
  for (let x = w + 20; x >= 0; x -= 16) ctx.lineTo(x, rekaY(x) + cell * 0.35)
  ctx.closePath(); ctx.fill()
  ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - tmavost)})`; ctx.lineWidth = 1.5
  for (let x = (t / 40) % 90 - 90; x < w; x += 90) { ctx.beginPath(); ctx.moveTo(x, rekaY(x) + cell * 0.15); ctx.lineTo(x + 30, rekaY(x + 30) + cell * 0.15); ctx.stroke() }
  // borový les na bližším kopci
  const bliz = x => zem - cell * 1.1 - cell * 1.6 * (0.5 + 0.5 * Math.sin(x * 0.009 + 3.7))
  ctx.fillStyle = mix(k1, '#1a2a30', tmavost)
  ctx.beginPath(); ctx.moveTo(0, h)
  for (let x = 0; x <= w + 20; x += 16) ctx.lineTo(x, bliz(x))
  ctx.lineTo(w, h); ctx.closePath(); ctx.fill()
  for (let n = 0; n * cell * 0.55 < w + cell; n++) {
    const x = n * cell * 0.55 + Math.sin(n * 7.3) * cell * 0.2
    if (Math.sin(n * 2.1) > 0.55) continue // mýtiny
    kresliBorovici(ctx, x, bliz(x) + cell * 0.15, cell * (0.75 + 0.25 * Math.sin(n * 3.3)), temno, obdobi, t, n)
  }
  // nejbližší louka
  ctx.fillStyle = mix(k2, '#13202a', tmavost)
  ctx.beginPath(); ctx.moveTo(0, h)
  for (let x = 0; x <= w + 20; x += 16) ctx.lineTo(x, zem + cell * 0.2 - cell * 1.5 * (0.5 + 0.5 * Math.sin(x * 0.011 + 4.1)))
  ctx.lineTo(w, h); ctx.closePath(); ctx.fill()
  // ranní mlha nad Jizerou
  if (mlha > 0.02) {
    for (let n = 0; n < 3; n++) {
      const y = rekaY(w / 2) - cell * (0.2 + n * 0.45)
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
