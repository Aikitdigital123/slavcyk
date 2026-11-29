// 🧱 Textury kostek 32×32 – generované kódem (šum, stínování, materiály, varianty).

const N = 32
const VARIANT = 3
const cache = {}

// ---------- šum a barvy ----------
function hash2 (x, y, s) {
  let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}
function mriz (ix, iy, bunek, s) { return hash2(((ix % bunek) + bunek) % bunek, ((iy % bunek) + bunek) % bunek, s) }
function vn (x, y, vel, s) { // dlaždicový hodnotový šum
  const bunek = N / vel; const gx = x / vel; const gy = y / vel
  const x0 = Math.floor(gx); const y0 = Math.floor(gy)
  let fx = gx - x0; let fy = gy - y0
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy)
  const a = mriz(x0, y0, bunek, s); const b = mriz(x0 + 1, y0, bunek, s)
  const c = mriz(x0, y0 + 1, bunek, s); const d = mriz(x0 + 1, y0 + 1, bunek, s)
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy
}
const fbm = (x, y, s) => vn(x, y, 16, s) * 0.5 + vn(x, y, 8, s + 1) * 0.3 + vn(x, y, 4, s + 2) * 0.2
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]
function rampa (barvy, t) {
  t = Math.max(0, Math.min(0.9999, t)) * (barvy.length - 1)
  const i = Math.floor(t); const f = t - i
  const a = barvy[i]; const b = barvy[i + 1]
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]
}
const svetlost = (c, k) => [c[0] * k, c[1] * k, c[2] * k]

function obraz (fn) {
  const c = document.createElement('canvas'); c.width = c.height = N
  const g = c.getContext('2d')
  const img = g.createImageData(N, N)
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const v = fn(x, y)
      if (!v) continue
      const o = (y * N + x) * 4
      img.data[o] = Math.max(0, Math.min(255, v[0])); img.data[o + 1] = Math.max(0, Math.min(255, v[1])); img.data[o + 2] = Math.max(0, Math.min(255, v[2]))
      img.data[o + 3] = v[3] === undefined ? 255 : v[3]
    }
  }
  g.putImageData(img, 0, 0)
  return { c, g }
}
// zkosení hran: světlo zleva shora
function hrana (x, y, sila = 0.18, sirka = 2) {
  let k = 1
  if (y < sirka) k += sila; if (x < sirka) k += sila * 0.6
  if (y >= N - sirka) k -= sila * 1.2; if (x >= N - sirka) k -= sila * 0.8
  return k
}

// ---------- materiály ----------
const HLINA = ['#4a2e17', '#6b4423', '#83552d', '#9a6a3c'].map(hex)
function hlina (s) {
  const kaminky = Array.from({ length: 3 }, (_, n) => ({ x: 3 + hash2(n, 1, s) * 26, y: 3 + hash2(n, 2, s) * 26, r: 1.4 + hash2(n, 3, s) * 1.4, ton: 0.8 + hash2(n, 4, s) * 0.3 }))
  return obraz((x, y) => {
    for (const k of kaminky) {
      const dx = x - k.x; const dy = (y - k.y) * 1.25
      const d = Math.hypot(dx, dy) + vn(x, y, 4, s + 20) * 0.9
      if (d < k.r) return svetlost(hex('#857a6c'), k.ton * (1.2 - (dy / k.r) * 0.35))
      if (d < k.r + 0.9 && dy > 0) return svetlost(rampa(HLINA, 0.05), 1)
    }
    const n = fbm(x, y, s)
    const kor = vn(x, y * 3, 8, s + 30) > 0.82 ? -0.18 : 0 // kořínky a vlhčí místa
    return svetlost(rampa(HLINA, n * 0.95 + 0.05 + kor + (hash2(x, y, s + 9) - 0.5) * 0.18), 1)
  })
}
function trava (s) {
  const zakl = hlina(s + 50)
  const g = zakl.g
  const img = g.getImageData(0, 0, N, N)
  const ZEL = ['#2e6b1f', '#3f8f2a', '#5cb33a', '#86d65a', '#b4ef7c'].map(hex)
  for (let x = 0; x < N; x++) {
    const hloubka = 7 + Math.round(vn(x, 0, 8, s) * 4) + (hash2(x, 0, s + 3) < 0.18 ? 3 : 0)
    for (let y = 0; y < hloubka; y++) {
      const t = 1 - y / hloubka
      let c = rampa(ZEL, 0.15 + t * 0.7 + (hash2(x, y, s) - 0.5) * 0.18)
      if (y === 0 && hash2(x, 9, s) < 0.5) c = ZEL[4]
      const o = (y * N + x) * 4
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]
    }
    // stín pod drnem
    const o = (hloubka * N + x) * 4
    for (let k = 0; k < 3; k++) img.data[o + k] *= 0.7
  }
  g.putImageData(img, 0, 0)
  return zakl
}
function kamen (s) {
  const body = Array.from({ length: 6 }, (_, n) => ({ x: hash2(n, 7, s) * N, y: hash2(n, 8, s) * N, ton: 0.75 + hash2(n, 9, s) * 0.35 }))
  const SEDA = ['#5d6168', '#7c8189', '#9aa0a8', '#b9bec5'].map(hex)
  return obraz((x, y) => {
    let d1 = 1e9; let d2 = 1e9; let nej = null
    for (const b of body) {
      for (const ox of [-N, 0, N]) {
        for (const oy of [-N, 0, N]) {
          const d = Math.hypot(x - b.x - ox, y - b.y - oy)
          if (d < d1) { d2 = d1; d1 = d; nej = { b, cx: b.x + ox, cy: b.y + oy } } else if (d < d2) d2 = d
        }
      }
    }
    const okraj = d2 - d1
    if (okraj < 1.4) return svetlost(hex('#3e3a36'), 0.9 + hash2(x, y, s) * 0.2)
    let k = nej.b.ton
    if (okraj < 4) {
      const vx = x - nej.cx; const vy = y - nej.cy
      k += (vx + vy < 0 ? 0.22 : -0.25) * (1 - okraj / 4)
    }
    const n = fbm(x, y, s + 5)
    return svetlost(rampa(SEDA, n * 0.8 + 0.1), k + (hash2(x, y, s + 4) - 0.5) * 0.1)
  })
}
function cihla (s) {
  const CERV = ['#7e2a1c', '#a33a26', '#bf4c31', '#d0623f'].map(hex)
  const MALTA = ['#b8ad9f', '#d2c8bb', '#e3dbcf'].map(hex)
  return obraz((x, y) => {
    const rada = Math.floor(y / 8); const yy = y % 8
    const posun = rada % 2 ? 8 : 0
    const sl = Math.floor((x + posun) / 16); const xx = (x + posun) % 16
    if (yy === 7 || xx === 15) return rampa(MALTA, vn(x, y, 4, s) * 0.8 + hash2(x, y, s) * 0.2)
    let k = 0.85 + hash2(rada, sl, s) * 0.3
    if (yy === 0) k += 0.18; if (yy === 6) k -= 0.22; if (xx === 0) k += 0.08; if (xx === 14) k -= 0.12
    return svetlost(rampa(CERV, fbm(x, y, s) * 0.7 + 0.2 + (hash2(x, y, s + 1) - 0.5) * 0.18), k)
  })
}
function drevo (s) {
  const DREVO = ['#6e4524', '#8f5e33', '#b07a45', '#c99a62'].map(hex)
  const spoje = Array.from({ length: 4 }, (_, n) => Math.floor(hash2(n, 3, s) * 26) + 3)
  const suk = { x: hash2(1, 1, s) * N, y: Math.floor(hash2(2, 2, s) * 4) * 8 + 4 }
  return obraz((x, y) => {
    const p = Math.floor(y / 8); const yy = y % 8
    if (yy === 7) return hex('#3f2814')
    if (x === spoje[p]) return hex('#4a2f18')
    const kresba = Math.sin(x * 0.35 + vn(x, y * 4, 8, s + p) * 7 + p * 3)
    let k = 1 + kresba * 0.07 + (p % 2 ? 0.04 : -0.03)
    if (yy === 0) k += 0.16; if (yy === 6) k -= 0.14
    const ds = Math.hypot((x - suk.x) * 0.8, (y - suk.y) * 1.6)
    if (ds < 2.6) k -= 0.35 - ds * 0.08
    // hřebíky u spojů
    if ((x === spoje[p] - 2 || x === spoje[p] + 2) && yy === 3) return hex('#2b2b2b')
    if ((x === spoje[p] - 2 || x === spoje[p] + 2) && yy === 2) return hex('#9a9a9a')
    return svetlost(rampa(DREVO, 0.45 + fbm(x, y, s) * 0.4), k)
  })
}
function pisek (s) {
  const P = ['#c9ad6a', '#dcc283', '#ead59a', '#f5e6b8'].map(hex)
  return obraz((x, y) => {
    const vlna = Math.sin(y * 0.9 + vn(x, y, 8, s) * 5) * 0.06
    let c = rampa(P, fbm(x, y, s) * 0.6 + 0.25 + vlna + (hash2(x, y, s) - 0.5) * 0.2)
    if (hash2(x, y, s + 7) < 0.02) c = hex('#a68a52')
    return svetlost(c, hrana(x, y, 0.06))
  })
}
function listi (s, suche) {
  const c = document.createElement('canvas'); c.width = c.height = N
  const g = c.getContext('2d')
  const PAL = suche ? ['#7a3b12', '#a8521a', '#cf7a22', '#e8a83a', '#f2c45a'] : ['#1d4d1a', '#2b6b23', '#3c8a2e', '#55a83a', '#7cc95a']
  g.fillStyle = suche ? '#5a2a0e' : '#173f15'; g.fillRect(0, 0, N, N)
  for (let n = 0; n < 70; n++) {
    const x = hash2(n, 1, s) * N; const y = hash2(n, 2, s) * N
    const r = 2.2 + hash2(n, 3, s) * 2.6; const u = hash2(n, 4, s) * Math.PI
    const barva = PAL[Math.floor(hash2(n, 5, s) * (PAL.length - 1))]
    for (const ox of [-N, 0, N]) {
      for (const oy of [-N, 0, N]) {
        g.save(); g.translate(x + ox, y + oy); g.rotate(u)
        g.fillStyle = barva; g.beginPath(); g.ellipse(0, 0, r, r * 0.55, 0, 0, Math.PI * 2); g.fill()
        g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(-r * 0.2, -r * 0.15, r * 0.55, r * 0.22, 0, 0, Math.PI * 2); g.fill()
        g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(-r * 0.8, 0); g.lineTo(r * 0.8, 0); g.stroke()
        g.restore()
      }
    }
  }
  if (!suche) {
    for (let n = 0; n < 2; n++) {
      const x = 5 + hash2(n, 8, s) * 22; const y = 5 + hash2(n, 9, s) * 22
      g.fillStyle = '#b3261e'; g.beginPath(); g.arc(x, y, 2.4, 0, Math.PI * 2); g.fill()
      g.fillStyle = '#e8574a'; g.beginPath(); g.arc(x - 0.6, y - 0.6, 1.3, 0, Math.PI * 2); g.fill()
      g.fillStyle = '#fff'; g.fillRect(Math.round(x - 1), Math.round(y - 1.5), 1, 1)
    }
  }
  return { c, g }
}
function strecha (s) {
  const c = document.createElement('canvas'); c.width = c.height = N
  const g = c.getContext('2d')
  g.fillStyle = '#3d0f0a'; g.fillRect(0, 0, N, N)
  // dvě řady velkých tašek, spodní řada překrývá horní
  for (let rada = -1; rada < 3; rada++) {
    const y = rada * 15
    const posun = (rada % 2 + 2) % 2 ? 8 : 0
    for (let n = -1; n < 3; n++) {
      const x = n * 16 + posun
      const ton = 0.88 + hash2(rada + 5, n + 5, s) * 0.24
      const gr = g.createLinearGradient(0, y, 0, y + 17)
      gr.addColorStop(0, `rgb(${212 * ton},${92 * ton},${66 * ton})`)
      gr.addColorStop(0.55, `rgb(${170 * ton},${58 * ton},${42 * ton})`)
      gr.addColorStop(1, `rgb(${110 * ton},${30 * ton},${22 * ton})`)
      // stín pod taškou
      g.fillStyle = 'rgba(30,5,3,.55)'
      g.beginPath(); g.moveTo(x + 1, y + 2); g.lineTo(x + 15, y + 2); g.lineTo(x + 15, y + 12); g.quadraticCurveTo(x + 8, y + 20, x + 1, y + 12); g.closePath(); g.fill()
      g.fillStyle = gr
      g.beginPath(); g.moveTo(x + 0.5, y); g.lineTo(x + 15.5, y); g.lineTo(x + 15.5, y + 10); g.quadraticCurveTo(x + 8, y + 18, x + 0.5, y + 10); g.closePath(); g.fill()
      g.strokeStyle = 'rgba(50,10,6,.7)'; g.lineWidth = 0.8; g.stroke()
      // lesk a drážka
      g.fillStyle = 'rgba(255,225,205,.28)'; g.fillRect(x + 3, y + 2, 7, 1.2)
      g.fillStyle = 'rgba(80,15,10,.35)'; g.fillRect(x + 11, y + 3, 1, 8)
      for (let k = 0; k < 10; k++) { g.fillStyle = `rgba(0,0,0,${hash2(k, n + rada * 9, s) * 0.12})`; g.fillRect(x + 1 + hash2(k, 1, s + n) * 14, y + 1 + hash2(k, 2, s + rada) * 10, 1, 1) }
    }
  }
  return { c, g }
}
function sklo () {
  const c = document.createElement('canvas'); c.width = c.height = N
  const g = c.getContext('2d')
  const gr = g.createLinearGradient(0, 0, N, N)
  gr.addColorStop(0, 'rgba(200,235,255,.42)'); gr.addColorStop(1, 'rgba(120,180,225,.32)')
  g.fillStyle = gr; g.fillRect(2, 2, N - 4, N - 4)
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2.2
  g.beginPath(); g.moveTo(6, 18); g.lineTo(18, 6); g.moveTo(10, 24); g.lineTo(24, 10); g.stroke()
  g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 1.2
  g.beginPath(); g.moveTo(16, 28); g.lineTo(28, 16); g.stroke()
  // rám
  g.fillStyle = '#c9d8e4'; g.fillRect(0, 0, N, 2); g.fillRect(0, 0, 2, N)
  g.fillStyle = '#7f95a8'; g.fillRect(0, N - 2, N, 2); g.fillRect(N - 2, 0, 2, N)
  g.fillStyle = '#eef6fb'; g.fillRect(0, 0, N, 1); g.fillRect(0, 0, 1, N)
  return { c, g }
}
function zlato (s) {
  const Z = ['#8a5a00', '#c08b12', '#e6b422', '#ffd84a', '#fff3a8'].map(hex)
  const v = obraz((x, y) => {
    const diag = (x + y) / (2 * N)
    let t = 0.75 - diag * 0.5 + (fbm(x, y, s) - 0.5) * 0.12
    const pruh = Math.abs((x - y) - 6) < 3 ? 0.18 : 0
    t += pruh
    let k = 1
    if (x < 3 || y < 3) k += 0.15; if (x >= N - 3 || y >= N - 3) k -= 0.25
    if (x === 3 || y === 3 || x === N - 4 || y === N - 4) k -= 0.12
    return svetlost(rampa(Z, t), k)
  })
  const g = v.g
  g.fillStyle = '#fff'
  for (const [x, y, r] of [[8, 7, 3], [23, 20, 2]]) { g.fillRect(x - r, y, r * 2 + 1, 1); g.fillRect(x, y - r, 1, r * 2 + 1) }
  return v
}
function cukr (s) {
  return obraz((x, y) => {
    let c = hex('#f6f8fb')
    const h = hash2(x, y, s)
    if (h < 0.08) c = hex('#dfe8f2'); else if (h > 0.94) c = hex('#ffffff')
    if (hash2(x >> 1, y >> 1, s + 3) < 0.05) c = hex('#cfe2f5')
    return svetlost(c, hrana(x, y, 0.06, 2) - (x >= N - 3 || y >= N - 3 ? 0.08 : 0))
  })
}
function lucerna () {
  const c = document.createElement('canvas'); c.width = c.height = N
  const g = c.getContext('2d')
  g.fillStyle = '#2a211c'; g.fillRect(0, 0, N, N)
  const gr = g.createRadialGradient(16, 18, 1, 16, 18, 13)
  gr.addColorStop(0, '#fffbe0'); gr.addColorStop(0.35, '#ffe07a'); gr.addColorStop(1, '#e08a1e')
  g.fillStyle = gr; g.fillRect(5, 6, 22, 22)
  // plamínek
  g.fillStyle = '#fff6c8'; g.beginPath(); g.moveTo(16, 11); g.quadraticCurveTo(20, 18, 16, 22); g.quadraticCurveTo(12, 18, 16, 11); g.fill()
  // železný rám a příčky
  g.fillStyle = '#1b1714'
  g.fillRect(4, 5, 24, 2); g.fillRect(4, 27, 24, 2); g.fillRect(4, 5, 2, 24); g.fillRect(26, 5, 2, 24)
  g.fillRect(15, 5, 2, 24); g.fillRect(4, 16, 24, 1)
  g.fillStyle = '#4a3f38'; g.fillRect(4, 5, 24, 1); g.fillRect(4, 5, 1, 24)
  g.fillStyle = '#1b1714'; g.fillRect(8, 1, 16, 4); g.fillStyle = '#5a4d44'; g.fillRect(8, 1, 16, 1)
  g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(7, 8, 2, 6)
  return { c, g }
}
function mraveniste (s) {
  const H = ['#5a3a1c', '#7d5530', '#9c6e40', '#b98a55', '#d2a873'].map(hex)
  const v = obraz((x, y) => {
    const vys = 30 - Math.pow(Math.abs(x - 15.5) / 15.5, 1.6) * 20 - 4
    if (y < N - vys - 2 || (y < N - vys && hash2(x, y, s) < 0.5)) return null
    const nahore = (y - (N - vys)) / vys
    const zrno = hash2(x, y, s)
    let c = rampa(H, 0.75 - nahore * 0.4 + (zrno - 0.5) * 0.35)
    if (zrno > 0.93) c = hex('#e2c393')
    return svetlost(c, 1 + (15 - x) * 0.008)
  })
  const g = v.g
  g.fillStyle = '#1c0f06'; g.beginPath(); g.ellipse(16, 21, 3.2, 2.4, 0, 0, Math.PI * 2); g.fill()
  g.fillStyle = 'rgba(255,220,170,.35)'; g.fillRect(13, 18, 6, 1)
  g.fillStyle = '#4f9a32'
  for (const x of [2, 4, 27, 29]) { g.fillRect(x, 27, 1, 5); g.fillRect(x + 1, 29, 1, 3) }
  return v
}
function strasak () {
  const c = document.createElement('canvas'); c.width = c.height = N
  const g = c.getContext('2d')
  // tyč
  g.fillStyle = '#7a5230'; g.fillRect(14, 12, 4, 20); g.fillStyle = '#9a6c40'; g.fillRect(14, 12, 1, 20)
  // sláma v rukávech
  g.fillStyle = '#d9b45a'; g.fillRect(2, 13, 28, 3)
  g.fillStyle = '#f0d58a'
  for (const [x, y] of [[0, 12], [0, 15], [1, 17], [30, 12], [31, 15], [29, 17]]) g.fillRect(x, y, 2, 1)
  // kostkovaná košile
  for (let y = 12; y < 25; y++) {
    const sir = 6 + Math.floor((y - 12) * 0.25)
    for (let x = 16 - sir; x < 16 + sir; x++) {
      const kost = (Math.floor(x / 3) + Math.floor(y / 3)) % 2
      g.fillStyle = kost ? '#c0392b' : '#2c5fa8'
      if ((x % 3 === 0) || (y % 3 === 0)) g.fillStyle = '#e8d6b8'
      g.fillRect(x, y, 1, 1)
    }
  }
  // hlava z pytloviny
  g.fillStyle = '#d8c39a'; g.beginPath(); g.arc(16, 8, 6, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#c4ad82'; g.beginPath(); g.arc(17, 9, 4.5, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#d8c39a'; g.beginPath(); g.arc(15.5, 7.5, 4.5, 0, Math.PI * 2); g.fill()
  g.strokeStyle = '#3a2a1a'; g.lineWidth = 1
  g.beginPath(); g.moveTo(12.5, 6); g.lineTo(14.5, 8); g.moveTo(14.5, 6); g.lineTo(12.5, 8)
  g.moveTo(17.5, 6); g.lineTo(19.5, 8); g.moveTo(19.5, 6); g.lineTo(17.5, 8); g.stroke()
  g.beginPath(); g.arc(16, 9.5, 2.5, 0.2, Math.PI - 0.2); g.stroke()
  // klobouk
  g.fillStyle = '#5a3a1e'; g.fillRect(8, 2, 16, 2); g.fillRect(11, 0, 10, 3)
  g.fillStyle = '#7a5230'; g.fillRect(11, 0, 10, 1)
  return { c, g }
}

function kmen (s) {
  const K = ['#3b2414', '#5a3a20', '#77502e', '#94683e'].map(hex)
  return obraz((x, y) => {
    const ryha = vn(x * 3 % N, y * 0.5, 8, s)
    let t = 0.3 + fbm(x, y, s) * 0.5
    if (ryha > 0.62) t -= 0.35 // hluboké rýhy v kůře
    else if (ryha < 0.3) t += 0.15
    let c = rampa(K, t + (hash2(x, y, s) - 0.5) * 0.12)
    if (x < 6 && vn(x, y, 8, s + 9) > 0.62) c = rampa(['#3f6b2a', '#5d8f3a'].map(hex), hash2(x, y, s)) // mech
    return svetlost(c, 1.12 - x / N * 0.3)
  })
}

const VYROBA = {
  kmen,
  hlina, trava, kamen, cihla, drevo, pisek, strecha, zlato, cukr, mraveniste,
  listi: s => listi(s, false), suche: s => listi(s, true),
  sklo, lucerna, strasak
}

export function textura (id, varianta = 0) {
  const v = ((varianta % VARIANT) + VARIANT) % VARIANT
  const klic = id + v
  if (!cache[klic]) {
    const f = VYROBA[id] || VYROBA.kamen
    cache[klic] = f(11 + v * 97 + id.length * 7).c
  }
  return cache[klic]
}

// praskliny ve 3 stupních
const prasky = []
export function praskliny (stupen = 0) {
  stupen = Math.max(0, Math.min(2, stupen))
  if (prasky[stupen]) return prasky[stupen]
  const c = document.createElement('canvas'); c.width = c.height = N
  const g = c.getContext('2d')
  const vetvi = [3, 5, 8][stupen]
  const delka = [6, 9, 13][stupen]
  let s = 300 + stupen
  const nah = () => hash2(s++, 1, 77)
  for (let n = 0; n < vetvi; n++) {
    let x = 16 + (nah() - 0.5) * 6; let y = 16 + (nah() - 0.5) * 6
    const u = n / vetvi * Math.PI * 2 + nah()
    for (let k = 0; k < delka; k++) {
      const nx = x + Math.cos(u + (nah() - 0.5) * 1.4) * 1.6
      const ny = y + Math.sin(u + (nah() - 0.5) * 1.4) * 1.6
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1
      g.beginPath(); g.moveTo(x + 0.8, y + 0.8); g.lineTo(nx + 0.8, ny + 0.8); g.stroke()
      g.strokeStyle = 'rgba(20,10,5,.9)'; g.lineWidth = stupen === 2 && k < 4 ? 1.8 : 1.1
      g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke()
      x = nx; y = ny
    }
  }
  if (stupen === 2) { g.fillStyle = 'rgba(20,10,5,.5)'; g.beginPath(); g.arc(16, 16, 2.5, 0, Math.PI * 2); g.fill() }
  prasky[stupen] = c
  return c
}
