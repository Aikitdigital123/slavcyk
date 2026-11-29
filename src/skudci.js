// 🐞 Škůdci – ničí, co Slavčyk postaví. Proti každému je stavební obrana.
//  🐭 myš      krade cukr            → domek s nízkými dvířky (myš se neprotáhne, mravenci ano)
//  🔥 oheň     pálí dřevo a listí     → kámen/cihla mezi dřevem, kýbl 💧, déšť
//  🐛 termiti  žerou dřevo ze země    → kámen pod dřevem, kladivo 🔨
//  🐦 datel    kluje stromy           → strašák poblíž
//  🐌 slimák   žere trávu a listí     → písek (přes písek nepoleze)
//  🕷️ pavouk   síť chytá mravence     → lucerna (bojí se světla), koště 🧹
//  🌊 povodeň  bere hlínu a mraveniště → hráz z kamene
//  ❄️ mráz     praská sklo, mrazí     → lucerna v domě

import { sousede, prvniKrok, pevna, volna, kryta, vsichniMravenci } from './mravenci.js'

const HORLAVE = new Set(['drevo', 'listi', 'strasak'])
const MEKKE = new Set(['hlina', 'trava', 'pisek'])
const TYPY = ['mys', 'ohen', 'termiti', 'datel', 'slimak', 'pavouk', 'povoden', 'mraz']

let akce = null
let dalsi = 0
let dalsiTrava = 0
const site = new Set()
const ohne = new Map()
let voda = null

// ---------- pomocné ----------
const nahodny = a => a[Math.floor(Math.random() * a.length)]
const blok = (S, r, c) => (r >= 0 && r < S.ROWS && c >= 0 && c < S.COLS) ? S.mrizka[r * S.COLS + c] : null
function vsechny (S, fn) {
  const out = []
  S.mrizka.forEach((k, i) => { if (k && fn(k, i)) out.push(i) })
  return out
}
function blizko (S, i, typ, dosah) {
  const r = Math.floor(i / S.COLS); const c = i % S.COLS
  for (let rr = r - dosah; rr <= r + dosah; rr++) {
    for (let cc = c - dosah; cc <= c + dosah; cc++) if (blok(S, rr, cc)?.t === typ) return true
  }
  return false
}
const nadNicNeni = (S, r, c) => { for (let rr = r - 1; rr >= 0; rr--) if (blok(S, rr, c)) return false; return true }

// povrch sloupce shora (první volné místo s pevnou zemí pod sebou)
function povrch (S, c) {
  for (let r = S.ROWS - 1; r >= 0; r--) if (volna(S, r, c) && pevna(S, r + 1, c)) return r
  return -1
}

// chodec (myš, slimák): plynulý pohyb mezi buňkami
function pohyb (w, dt, rychlost) {
  const cx = w.tc + 0.5; const cy = w.tr
  const dx = cx - w.x; const dy = cy - w.y
  const d = Math.hypot(dx, dy)
  const v = (dy > 0 && Math.abs(dx) < 0.6 ? 5 : rychlost) * dt
  w.faze = (w.faze || 0) + dt * 12
  if (d <= v) { w.x = cx; w.y = cy; w.r = w.tr; w.c = w.tc; return true }
  w.x += dx / d * v; w.y += dy / d * v
  if (Math.abs(dx) > 0.01) w.smer = Math.sign(dx)
  return false
}
function novyChodec (S, strana) {
  const zleva = strana === undefined ? Math.random() < 0.5 : strana
  const c = zleva ? 0 : S.COLS - 1
  const r = povrch(S, c)
  if (r < 0) return null
  return { r, c, tr: r, tc: c, x: zleva ? -1 : S.COLS + 1, y: r, smer: zleva ? 1 : -1, vchazi: true }
}
// odchod mimo obrazovku – vrací true, když je pryč
function odchazej (S, w, dt, rychlost) {
  if (!w.ven) {
    const krok = prvniKrok(S, w.r, w.c, (r, c) => c === 0 || c === S.COLS - 1)
    if (krok && (krok[0] !== w.r || krok[1] !== w.c)) {
      if (w.x === w.tc + 0.5 && w.y === w.tr) { w.tr = krok[0]; w.tc = krok[1] }
      pohyb(w, dt, rychlost)
      return false
    }
    w.ven = w.c === 0 ? -2 : S.COLS + 2
  }
  w.smer = Math.sign(w.ven - w.x)
  w.x += w.smer * rychlost * dt
  w.faze = (w.faze || 0) + dt * 12
  return w.x < -1.5 || w.x > S.COLS + 1.5
}

// ---------- veřejné API ----------
export function smazSkudce () {
  akce = null; site.clear(); ohne.clear(); voda = null
  for (const m of vsichniMravenci()) m.zmrzly = false
}
export const jeSit = i => site.has(i)
export const jeVoda = i => !!voda && voda.uroven > 0.5 && voda.bunky.has(i)
export const hori = i => ohne.has(i)
export const mrazi = () => akce?.typ === 'mraz'
export function odstranSit (i) { return site.delete(i) }
export function uhas (S, i) {
  if (!ohne.has(i)) return false
  ohne.delete(i)
  const r = Math.floor(i / S.COLS); const c = i % S.COLS
  S.kour(c + 0.5, r + 0.3, 8)
  return true
}
export function zabijTermity (S, i) {
  if (akce?.typ !== 'termiti' || akce.i !== i) return false
  S.prachG((i % S.COLS) + 0.5, Math.floor(i / S.COLS) + 0.5, '#f3e2b5', 10)
  S.zprava('🔨 Termiti zahnáni! +1 🪙')
  S.odmena((i % S.COLS) + 0.5, Math.floor(i / S.COLS), '')
  akce = null
  dalsi = performance.now() + 30000 + Math.random() * 20000
  return true
}
export function varovani () {
  if (ohne.size) return '🔥 Hoří! Hasí kýbl 💧, kámen oheň zastaví.'
  if (!akce) return null
  return {
    mys: '🐭 Myš jde krást cukr! Dej cukr do domku s malými dvířky.',
    termiti: '🐛 Termiti žerou dřevo! Ťukni kladivem 🔨. Pod dřevo dej kámen.',
    datel: '🐦 Datel kluje strom! Postav strašáka.',
    slimak: '🐌 Slimák žere trávu! Zastaví ho písek.',
    pavouk: '🕷️ Pavouk plete síť! Pavouci se bojí lucerny.',
    povoden: '🌊 Povodeň! Postav hráz z kamene.',
    mraz: '❄️ Mráz! Dej do domu lucernu.'
  }[akce.typ] || null
}

export function spustSkudce (typ, S, t) {
  if (akce || !AKCE[typ]) return false
  akce = { typ, t0: t }
  if (AKCE[typ].start(S, t, akce) === false) { akce = null; return false }
  return true
}

export function aktualizujSkudce (S, t, dt) {
  if (!dalsi) dalsi = t + 25000
  // pavučiny zmizí, když se do buňky postaví kostka
  for (const i of site) if (S.mrizka[i] && S.mrizka[i].t !== 'mraveniste') site.delete(i)
  aktualizujOhen(S, t, dt)
  aktualizujVodu(S, t, dt)

  // tráva pomalu dorůstá
  if (t > dalsiTrava) {
    dalsiTrava = t + 15000
    const holiny = vsechny(S, (k, i) => k.t === 'hlina' && Math.floor(i / S.COLS) === S.ROWS - 2 && !blok(S, Math.floor(i / S.COLS) - 1, i % S.COLS))
    if (holiny.length) { S.mrizka[nahodny(holiny)].t = 'trava'; S.zmena() }
  }

  if (!akce && t > dalsi && !S.bourka) {
    const mozne = TYPY.filter(n => AKCE[n].lze(S))
    if (!mozne.length || !spustSkudce(nahodny(mozne), S, t)) dalsi = t + 8000
  }
  if (akce && AKCE[akce.typ].krok(S, t, dt, akce)) {
    akce = null
    dalsi = t + 30000 + Math.random() * 20000
  }
}

export function kresliSkudce (ctx, S, t) {
  const c = S.cell
  // pavučiny
  for (const i of site) kresliSit(ctx, S.ox + (i % S.COLS) * c, S.oy + Math.floor(i / S.COLS) * c, c, 1)
  // voda
  if (voda && voda.uroven > 0) kresliVodu(ctx, S, t)
  // oheň
  for (const [i, cas] of ohne) kresliOhen(ctx, S, i, cas, t)
  if (akce) AKCE[akce.typ].kresli(ctx, S, t, akce)
}

// ---------- 🔥 OHEŇ ----------
function aktualizujOhen (S, t, dt) {
  if (!ohne.size) return
  if (S.bourka) { // déšť uhasí
    for (const i of ohne.keys()) S.kour((i % S.COLS) + 0.5, Math.floor(i / S.COLS) + 0.3, 5)
    ohne.clear()
    S.zprava('🌧️ Déšť oheň uhasil!')
    return
  }
  for (const [i, cas] of [...ohne]) {
    const k = S.mrizka[i]
    if (!k || !HORLAVE.has(k.t)) { ohne.delete(i); continue }
    const novy = cas + dt
    ohne.set(i, novy)
    const r = Math.floor(i / S.COLS); const c = i % S.COLS
    if (Math.random() < dt * 3) S.kour(c + 0.5, r, 1)
    // šíření na sousední hořlavé kostky
    if (Math.floor(novy / 1.6) > Math.floor(cas / 1.6)) {
      for (const [rr, cc] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
        const sk = blok(S, rr, cc)
        const si = rr * S.COLS + cc
        if (sk && HORLAVE.has(sk.t) && !ohne.has(si) && ohne.size < 30 && Math.random() < 0.55) ohne.set(si, 0)
      }
    }
    if (novy > 5.5) {
      S.mrizka[i] = null
      ohne.delete(i)
      S.prachG(c + 0.5, r + 0.5, '#555', 10)
      S.zmena()
    }
  }
  if (!ohne.size) S.zprava('🔥 Oheň dohořel.')
}

function kresliOhen (ctx, S, i, cas, t) {
  const c = S.cell
  const x = S.ox + (i % S.COLS) * c; const y = S.oy + Math.floor(i / S.COLS) * c
  ctx.fillStyle = `rgba(20,10,0,${Math.min(0.6, cas / 6)})`
  ctx.fillRect(x, y, c, c)
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (let n = 0; n < 3; n++) {
    const fx = x + c * (0.2 + n * 0.3)
    const vys = c * (0.55 + 0.25 * Math.sin(t / 70 + n * 2 + i))
    const g = ctx.createLinearGradient(fx, y + c, fx, y + c - vys * 1.4)
    g.addColorStop(0, 'rgba(255,120,20,.9)')
    g.addColorStop(0.6, 'rgba(255,200,40,.8)')
    g.addColorStop(1, 'rgba(255,240,150,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(fx - c * 0.18, y + c)
    ctx.quadraticCurveTo(fx - c * 0.15, y + c - vys * 0.6, fx + Math.sin(t / 90 + n) * c * 0.08, y + c - vys * 1.3)
    ctx.quadraticCurveTo(fx + c * 0.15, y + c - vys * 0.6, fx + c * 0.18, y + c)
    ctx.fill()
  }
  ctx.restore()
}

// ---------- 🌊 VODA ----------
function zaplav (S, radky) {
  const bunky = new Set()
  const fronta = []
  for (const r of radky) {
    for (const c of [0, S.COLS - 1]) if (!pevna(S, r, c)) { const i = r * S.COLS + c; bunky.add(i); fronta.push([r, c]) }
  }
  while (fronta.length) {
    const [r, c] = fronta.shift()
    for (const [rr, cc] of [[r, c - 1], [r, c + 1], [r + 1, c], [r - 1, c]]) {
      if (!radky.includes(rr) || cc < 0 || cc >= S.COLS || pevna(S, rr, cc)) continue
      const i = rr * S.COLS + cc
      if (!bunky.has(i)) { bunky.add(i); fronta.push([rr, cc]) }
    }
  }
  return bunky
}
function aktualizujVodu (S, t, dt) {
  if (!voda) return
  voda.bunky = zaplav(S, voda.radky)
}
function kresliVodu (ctx, S, t) {
  const c = S.cell
  ctx.fillStyle = 'rgba(50,130,220,.55)'
  const plna = new Set(voda.bunky)
  for (const i of plna) {
    const x = S.ox + (i % S.COLS) * c; const y = S.oy + Math.floor(i / S.COLS) * c
    const nahore = !plna.has(i - S.COLS)
    const h = nahore ? c * voda.uroven : c
    ctx.fillRect(x, y + c - h, c, h)
    if (nahore) {
      ctx.fillStyle = 'rgba(220,240,255,.7)'
      ctx.fillRect(x, y + c - h + Math.sin(t / 200 + i) * 2, c, 2)
      ctx.fillStyle = 'rgba(50,130,220,.55)'
    }
  }
  // přítok zpoza okrajů
  const r0 = Math.min(...voda.radky); const r1 = Math.max(...voda.radky)
  const h = (r1 - r0 + voda.uroven) * c
  const yb = S.oy + (r1 + 1) * c
  if (plna.has(r1 * S.COLS)) ctx.fillRect(0, yb - h, S.ox, h)
  if (plna.has(r1 * S.COLS + S.COLS - 1)) ctx.fillRect(S.ox + S.COLS * c, yb - h, S.ox + 2, h)
}

// ---------- kreslení postaviček ----------
function kresliSit (ctx, x, y, c, a) {
  ctx.save()
  ctx.globalAlpha = a
  ctx.strokeStyle = 'rgba(255,255,255,.85)'
  ctx.lineWidth = Math.max(1, c * 0.025)
  const sx = x + c / 2; const sy = y + c / 2
  ctx.beginPath()
  for (let n = 0; n < 8; n++) {
    const u = n * Math.PI / 4
    ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(u) * c * 0.5, sy + Math.sin(u) * c * 0.5)
  }
  for (const rr of [0.15, 0.28, 0.42]) {
    for (let n = 0; n <= 8; n++) {
      const u = n * Math.PI / 4
      const px = sx + Math.cos(u) * c * rr; const py = sy + Math.sin(u) * c * rr
      n ? ctx.lineTo(px, py) : ctx.moveTo(px, py)
    }
  }
  ctx.stroke()
  ctx.restore()
}

function kresliMys (ctx, x, y, c, smer, faze, nese) {
  ctx.save(); ctx.translate(x, y); ctx.scale(smer, 1)
  const L = c * 1.1
  ctx.strokeStyle = '#d98c9a'; ctx.lineWidth = Math.max(1.5, c * 0.04)
  ctx.beginPath(); ctx.moveTo(-L * 0.35, -L * 0.12); ctx.quadraticCurveTo(-L * 0.6, -L * 0.05 + Math.sin(faze) * L * 0.08, -L * 0.7, -L * 0.25); ctx.stroke()
  ctx.fillStyle = '#9aa0a8'
  ctx.beginPath(); ctx.ellipse(-L * 0.05, -L * 0.16, L * 0.32, L * 0.17, 0, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.ellipse(L * 0.28, -L * 0.17, L * 0.14, L * 0.11, 0.3, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#f1b6c2'
  ctx.beginPath(); ctx.arc(L * 0.2, -L * 0.33, L * 0.08, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.arc(L * 0.42, -L * 0.15, L * 0.035, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#111'
  ctx.beginPath(); ctx.arc(L * 0.3, -L * 0.21, L * 0.03, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = '#6d7178'; ctx.lineWidth = Math.max(1, c * 0.03)
  ctx.beginPath()
  ctx.moveTo(L * 0.1, -L * 0.02); ctx.lineTo(L * 0.1 + Math.sin(faze) * L * 0.06, 0)
  ctx.moveTo(-L * 0.2, -L * 0.02); ctx.lineTo(-L * 0.2 - Math.sin(faze) * L * 0.06, 0)
  ctx.stroke()
  if (nese) { ctx.fillStyle = '#fff'; ctx.fillRect(L * 0.38, -L * 0.22, L * 0.18, L * 0.18) }
  ctx.restore()
}

function kresliSlimaka (ctx, x, y, c, smer, faze) {
  ctx.save(); ctx.translate(x, y); ctx.scale(smer, 1)
  const L = c * 1.1
  ctx.fillStyle = '#c9b98a'
  ctx.beginPath()
  ctx.moveTo(-L * 0.4, 0); ctx.lineTo(L * 0.35, 0)
  ctx.quadraticCurveTo(L * 0.45, -L * 0.15, L * 0.3, -L * 0.18)
  ctx.lineTo(-L * 0.4, -L * 0.08); ctx.fill()
  ctx.strokeStyle = '#c9b98a'; ctx.lineWidth = Math.max(1.5, c * 0.035)
  const k = Math.sin(faze * 0.5) * L * 0.03
  ctx.beginPath(); ctx.moveTo(L * 0.3, -L * 0.15); ctx.lineTo(L * 0.4 + k, -L * 0.42); ctx.moveTo(L * 0.25, -L * 0.15); ctx.lineTo(L * 0.28, -L * 0.4); ctx.stroke()
  ctx.fillStyle = '#333'
  ctx.beginPath(); ctx.arc(L * 0.4 + k, -L * 0.43, L * 0.035, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#a0662f'
  ctx.beginPath(); ctx.arc(-L * 0.05, -L * 0.28, L * 0.25, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = '#6e4220'; ctx.lineWidth = Math.max(1.5, c * 0.035)
  ctx.beginPath()
  for (let u = 0; u < Math.PI * 4; u += 0.2) {
    const rr = L * 0.22 * (1 - u / (Math.PI * 4.4))
    const px = -L * 0.05 + Math.cos(u) * rr; const py = -L * 0.28 + Math.sin(u) * rr
    u ? ctx.lineTo(px, py) : ctx.moveTo(px, py)
  }
  ctx.stroke()
  ctx.restore()
}

function kresliDatla (ctx, x, y, c, smer, klove, mava) {
  ctx.save(); ctx.translate(x, y); ctx.scale(smer, 1)
  const L = c * 1.2
  if (mava !== null) {
    ctx.fillStyle = '#222'
    ctx.beginPath(); ctx.ellipse(-L * 0.05, -L * 0.2 - Math.sin(mava) * L * 0.2, L * 0.28, L * 0.1, -0.4 * Math.sin(mava), 0, Math.PI * 2); ctx.fill()
  }
  ctx.fillStyle = '#222'
  ctx.beginPath(); ctx.ellipse(0, 0, L * 0.16, L * 0.3, 0.15, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.beginPath(); ctx.ellipse(L * 0.06, L * 0.04, L * 0.08, L * 0.2, 0.15, 0, Math.PI * 2); ctx.fill()
  const hx = L * 0.12 + klove * L * 0.08
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(hx, -L * 0.32, L * 0.13, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.arc(hx - L * 0.02, -L * 0.42, L * 0.08, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx + L * 0.04, -L * 0.33, L * 0.035, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#555'
  ctx.beginPath(); ctx.moveTo(hx + L * 0.1, -L * 0.36); ctx.lineTo(hx + L * 0.32, -L * 0.31); ctx.lineTo(hx + L * 0.1, -L * 0.27); ctx.fill()
  ctx.restore()
}

function kresliPavouka (ctx, x, y, c, faze) {
  const L = c * 0.5
  ctx.strokeStyle = '#222'; ctx.lineWidth = Math.max(1.5, c * 0.035)
  ctx.beginPath()
  for (const s of [-1, 1]) {
    for (let n = 0; n < 4; n++) {
      const u = -0.6 + n * 0.4
      const k = Math.sin(faze + n) * 0.15
      ctx.moveTo(x, y)
      ctx.lineTo(x + s * L * 0.5, y + (u + k) * L * 0.6)
      ctx.lineTo(x + s * L * 0.75, y + (u + k) * L * 0.6 + L * 0.3)
    }
  }
  ctx.stroke()
  ctx.fillStyle = '#2b2b2b'
  ctx.beginPath(); ctx.arc(x, y, L * 0.28, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.arc(x, y + L * 0.32, L * 0.16, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.beginPath(); ctx.arc(x - L * 0.06, y + L * 0.36, L * 0.04, 0, Math.PI * 2); ctx.arc(x + L * 0.06, y + L * 0.36, L * 0.04, 0, Math.PI * 2); ctx.fill()
}

// ---------- jednotliví škůdci ----------
const zraneneDrevo = S => vsechny(S, (k, i) => {
  if (k.t !== 'drevo') return false
  const r = Math.floor(i / S.COLS); const c = i % S.COLS
  const pod = blok(S, r + 1, c)
  return !!pod && MEKKE.has(pod.t)
})
const lucernaBlizko = (S, i, d) => blizko(S, i, 'lucerna', d)
const vychozi = { kresli () {} }

const AKCE = {
  // 🐭 MYŠ
  mys: {
    lze: S => S.mrizka.some(k => k?.t === 'cukr'),
    start (S, t, a) {
      // myš přijde z té strany, odkud se ke cukru dostane (když vůbec)
      const kCukru = (r, c) => blok(S, r, c - 1)?.t === 'cukr' || blok(S, r, c + 1)?.t === 'cukr' || blok(S, r + 1, c)?.t === 'cukr'
      const strany = [true, false].sort(() => Math.random() - 0.5)
      const dobra = strany.find(z => { const w = novyChodec(S, z); return w && prvniKrok(S, w.r, w.c, kCukru, (r, c) => !pevna(S, r - 1, c)) })
      a.w = novyChodec(S, dobra ?? strany[0])
      if (!a.w) return false
      S.zvuk('pisk')
    },
    krok (S, t, dt, a) {
      const w = a.w
      if (a.odchod) return odchazej(S, w, dt, 2.6)
      if (!pohyb(w, dt, 2.4)) return false
      if (w.vchazi) w.vchazi = false
      for (const [r, c] of [[w.r, w.c - 1], [w.r, w.c + 1], [w.r + 1, w.c]]) {
        const k = blok(S, r, c)
        if (k?.t === 'cukr') {
          k.hp = (k.hp ?? 10) - 4
          if (k.hp <= 0) S.mrizka[r * S.COLS + c] = null
          a.nese = true; a.odchod = true
          S.zvuk('pisk')
          S.zprava('🐭 Myš ukradla cukr! Dej cukr do domku s malými dvířky.')
          S.zmena()
          return false
        }
      }
      // myš je velká – nízkými dvířky (strop hned nad hlavou) se neprotáhne
      const projde = (r, c) => !pevna(S, r - 1, c)
      const krok = prvniKrok(S, w.r, w.c, (r, c) => blok(S, r, c - 1)?.t === 'cukr' || blok(S, r, c + 1)?.t === 'cukr' || blok(S, r + 1, c)?.t === 'cukr', projde)
      if (krok) { w.tr = krok[0]; w.tc = krok[1]; return false }
      // cesta ke cukru není – zeď vydržela
      a.odchod = true
      S.zprava('🛡️ Myš se ke cukru nedostala! +1 🪙')
      S.odmena(w.c + 0.5, w.r, '')
      return false
    },
    kresli (ctx, S, t, a) {
      const w = a.w
      kresliMys(ctx, S.ox + w.x * S.cell, S.oy + (w.y + 1) * S.cell, S.cell, w.smer || 1, w.faze || 0, a.nese)
    }
  },

  // 🔥 OHEŇ – suchý blesk zapálí dřevo nebo listí
  ohen: {
    lze: S => vsechny(S, (k, i) => HORLAVE.has(k.t) && nadNicNeni(S, Math.floor(i / S.COLS), i % S.COLS)).length > 0,
    start (S, t, a) {
      const cile = vsechny(S, (k, i) => HORLAVE.has(k.t) && nadNicNeni(S, Math.floor(i / S.COLS), i % S.COLS))
      if (!cile.length) return false
      const i = nahodny(cile)
      S.blesk((i % S.COLS) + 0.5, Math.floor(i / S.COLS) + 0.5)
      ohne.set(i, 0)
    },
    krok: () => true,
    ...vychozi
  },

  // 🐛 TERMITI – žerou dřevo, které stojí na měkké zemi
  termiti: {
    lze: S => zraneneDrevo(S).length > 0,
    start (S, t, a) {
      const cile = zraneneDrevo(S)
      if (!cile.length) return false
      a.i = nahodny(cile); a.cas = 0; a.snedeno = 0
      S.zvuk('krtek')
    },
    krok (S, t, dt, a) {
      if (S.mrizka[a.i]?.t !== 'drevo') return true
      a.cas += dt
      const r = Math.floor(a.i / S.COLS); const c = a.i % S.COLS
      if (Math.random() < dt * 4) S.prachG(c + 0.5, r + 0.8, '#c08a4f', 1)
      if (a.cas < 6) return false
      S.mrizka[a.i] = null
      S.prachG(c + 0.5, r + 0.5, '#c08a4f', 14)
      S.zvuk('bourat')
      a.snedeno++
      S.zmena()
      if (a.snedeno < 3 && blok(S, r - 1, c)?.t === 'drevo') { a.i -= S.COLS; a.cas = 0; return false }
      S.zprava('🐛 Termiti snědli dřevo! Příště dej pod dřevo kámen.')
      return true
    },
    kresli (ctx, S, t, a) {
      const c = S.cell
      const x = S.ox + (a.i % S.COLS) * c; const y = S.oy + Math.floor(a.i / S.COLS) * c
      ctx.fillStyle = `rgba(40,20,5,${Math.min(0.55, a.cas / 8)})`
      for (let n = 0; n < 6; n++) {
        const hx = x + c * ((n * 0.37 + 0.1) % 0.85); const hy = y + c * ((n * 0.53 + 0.15) % 0.85)
        ctx.beginPath(); ctx.arc(hx + c * 0.06, hy + c * 0.06, c * 0.06 * Math.min(1, a.cas / 3), 0, Math.PI * 2); ctx.fill()
      }
      ctx.fillStyle = '#f3e2b5'
      for (let n = 0; n < 7; n++) {
        const u = t / 400 + n * 0.9
        const tx = x + c * 0.5 + Math.cos(u) * c * 0.42; const ty = y + c * 0.5 + Math.sin(u * 1.3) * c * 0.42
        ctx.beginPath(); ctx.ellipse(tx, ty, c * 0.07, c * 0.035, u, 0, Math.PI * 2); ctx.fill()
      }
    }
  },

  // 🐦 DATEL – kluje listí a dřevo, bojí se strašáka
  datel: {
    lze: S => S.mrizka.some(k => k?.t === 'listi' || k?.t === 'drevo'),
    start (S, t, a) {
      const listi = vsechny(S, k => k.t === 'listi')
      const cile = listi.length ? listi : vsechny(S, k => k.t === 'drevo')
      if (!cile.length) return false
      a.i = nahodny(cile)
      a.x = Math.random() < 0.5 ? -2 : S.COLS + 2; a.y = 0
      a.faze = 'leti'; a.cas = 0; a.snedeno = 0
    },
    krok (S, t, dt, a) {
      const r = Math.floor(a.i / S.COLS); const c = a.i % S.COLS
      if (a.faze === 'pryc') {
        a.x += a.smer * 7 * dt; a.y -= 4 * dt
        return a.y < -3
      }
      const strana = a.x < c + 0.5 ? -1 : 1
      const cx = c + 0.5 + strana * 0.75; const cy = r + 0.6
      if (a.faze === 'leti') {
        const dx = cx - a.x; const dy = cy - a.y; const d = Math.hypot(dx, dy)
        a.smer = Math.sign(dx) || 1
        if (blizko(S, a.i, 'strasak', 4) && d < 4) {
          a.faze = 'pryc'; a.smer = -a.smer
          S.zprava('🛡️ Datel se lekl strašáka! +1 🪙')
          S.odmena(c + 0.5, r, '')
          return false
        }
        if (d < 0.1) { a.faze = 'kluje'; a.cas = 0; a.smer = -strana } else { a.x += dx / d * Math.min(d, 7 * dt); a.y += dy / d * Math.min(d, 7 * dt) }
        return false
      }
      // kluje
      if (!S.mrizka[a.i] || !['listi', 'drevo'].includes(S.mrizka[a.i].t)) { a.faze = 'pryc'; return false }
      if (blizko(S, a.i, 'strasak', 4)) {
        a.faze = 'pryc'; a.smer = -a.smer
        S.zprava('🛡️ Datel se lekl strašáka! +1 🪙')
        S.odmena(c + 0.5, r, '')
        return false
      }
      const pred = a.cas
      a.cas += dt
      if (Math.floor(a.cas / 0.35) > Math.floor(pred / 0.35)) { S.zvuk('tuk'); S.prachG(c + 0.5 + a.smer * -0.4, r + 0.6, S.mrizka[a.i].t === 'listi' ? '#43a047' : '#c08a4f', 2) }
      if (a.cas < 3.5) return false
      S.mrizka[a.i] = null
      S.prachG(c + 0.5, r + 0.5, '#43a047', 12)
      a.snedeno++
      S.zmena()
      const dalsiCil = [[r, c - 1], [r, c + 1], [r + 1, c], [r - 1, c]].find(([rr, cc]) => ['listi', 'drevo'].includes(blok(S, rr, cc)?.t))
      if (a.snedeno < 3 && dalsiCil) { a.i = dalsiCil[0] * S.COLS + dalsiCil[1]; a.faze = 'leti'; return false }
      S.zprava('🐦 Datel ničil strom! Postav k němu strašáka.')
      a.faze = 'pryc'; a.smer = a.smer || 1
      return false
    },
    kresli (ctx, S, t, a) {
      const klove = a.faze === 'kluje' ? Math.max(0, Math.sin(t / 55)) : 0
      kresliDatla(ctx, S.ox + a.x * S.cell, S.oy + a.y * S.cell, S.cell, a.smer || 1, klove, a.faze === 'kluje' ? null : t / 70)
    }
  },

  // 🐌 SLIMÁK – žere trávu a listí, přes písek nepoleze
  slimak: {
    lze: S => S.mrizka.some(k => k?.t === 'trava' || k?.t === 'listi'),
    start (S, t, a) {
      a.w = novyChodec(S)
      if (!a.w) return false
      a.jist = 0
    },
    krok (S, t, dt, a) {
      const w = a.w
      if (a.odchod) return odchazej(S, w, dt, 0.9)
      if (t - a.t0 > 28000) { a.odchod = true; return false }
      if (!pohyb(w, dt, 0.45)) return false
      if (w.vchazi) w.vchazi = false
      // jí, na čem stojí, a listí vedle sebe
      a.jist += dt
      if (a.jist < 1.2) return false
      a.jist = 0
      const pod = blok(S, w.r + 1, w.c)
      if (pod?.t === 'trava') { pod.t = 'hlina'; S.prachG(w.c + 0.5, w.r + 1, '#4caf50', 5); S.zmena() }
      for (const cc of [w.c - 1, w.c + 1]) {
        const k = blok(S, w.r, cc)
        if (k?.t === 'listi' && Math.random() < 0.5) { S.mrizka[w.r * S.COLS + cc] = null; S.prachG(cc + 0.5, w.r + 0.5, '#43a047', 8); S.zmena() }
      }
      // další krok – přes písek ne
      const vse = sousede(S, w.r, w.c)
      const ok = vse.filter(([r, c]) => blok(S, r + 1, c)?.t !== 'pisek')
      if (ok.length < vse.length && !a.pisekHlasen) {
        a.pisekHlasen = true
        S.zprava('🛡️ Slimák se bojí písku! +1 🪙')
        S.odmena(w.c + 0.5, w.r, '')
      }
      if (!ok.length) { w.smer = -(w.smer || 1); return false }
      const volba = ok.find(([, c]) => Math.sign(c - w.c) === w.smer) || nahodny(ok)
      w.tr = volba[0]; w.tc = volba[1]
      return false
    },
    kresli (ctx, S, t, a) {
      const w = a.w
      kresliSlimaka(ctx, S.ox + w.x * S.cell, S.oy + (w.y + 1) * S.cell, S.cell, w.smer || 1, w.faze || 0)
    }
  },

  // 🕷️ PAVOUK – síť na cestě mravenců, bojí se lucerny
  pavouk: {
    lze: S => vsichniMravenci().length > 0,
    start (S, t, a) {
      const cesty = []
      for (let r = 0; r < S.ROWS; r++) {
        for (let c = 0; c < S.COLS; c++) {
          const i = r * S.COLS + c
          if (volna(S, r, c) && pevna(S, r + 1, c) && !S.mrizka[i] && !site.has(i)) cesty.push(i)
        }
      }
      const tma = cesty.filter(i => !lucernaBlizko(S, i, 2))
      if (!tma.length) {
        if (!cesty.length) return false
        S.zprava('🛡️ Pavouk se bojí světla! +1 🪙')
        S.odmena(S.COLS / 2, 2, '')
        a.hotovo = true
        return
      }
      const kryte = tma.filter(i => kryta(S, Math.floor(i / S.COLS), i % S.COLS))
      // radši tam, kudy mravenci chodí – mezi mraveništěm a cukrem
      a.i = nahodny(kryte.length ? kryte : tma)
      const r = Math.floor(a.i / S.COLS)
      let strop = -1
      for (let rr = r - 1; rr >= 0; rr--) if (pevna(S, rr, a.i % S.COLS)) { strop = rr; break }
      a.strop = strop + 1
      a.y = a.strop - 1; a.faze = 'dolu'; a.cas = 0
    },
    krok (S, t, dt, a) {
      if (a.hotovo) return true
      const cil = Math.floor(a.i / S.COLS) + 0.35
      if (a.faze === 'dolu') {
        a.y += 2.5 * dt
        if (a.y >= cil) { a.y = cil; a.faze = 'prede' }
      } else if (a.faze === 'prede') {
        a.cas += dt
        if (a.cas > 2.5) {
          if (!S.mrizka[a.i]) {
            site.add(a.i)
            S.zprava('🕷️ Pavouk upředl síť! Smeť ji koštětem 🧹.')
          }
          a.faze = 'nahoru'
        }
      } else {
        a.y -= 2.5 * dt
        if (a.y < a.strop - 1.2) return true
      }
      return false
    },
    kresli (ctx, S, t, a) {
      if (a.hotovo) return
      const c = S.cell
      const x = S.ox + ((a.i % S.COLS) + 0.5) * c
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(x, S.oy + a.strop * c); ctx.lineTo(x, S.oy + a.y * c); ctx.stroke()
      if (a.faze === 'prede') kresliSit(ctx, S.ox + (a.i % S.COLS) * c, S.oy + Math.floor(a.i / S.COLS) * c, c, Math.min(1, a.cas / 2.5))
      kresliPavouka(ctx, x, S.oy + a.y * c, c, t / 80)
    }
  },

  // 🌊 POVODEŇ – voda přiteče zpoza okrajů po zemi
  povoden: {
    lze: S => S.mrizka.some(k => k && (k.t === 'mraveniste' || k.t === 'cukr')),
    start (S, t, a) {
      const r0 = S.ROWS - 3
      const radky = Math.random() < 0.5 ? [r0] : [r0, r0 - 1]
      voda = { radky, uroven: 0, bunky: zaplav(S, radky) }
      a.skoda = false
      S.zvuk('hrom')
    },
    krok (S, t, dt, a) {
      const d = (t - a.t0) / 1000
      if (d < 2.5) voda.uroven = d / 2.5
      else if (d < 7) {
        voda.uroven = 1
        if (!a.zasah || t > a.dalsiPodemleti) {
          const prvni = !a.zasah
          a.zasah = true
          a.dalsiPodemleti = t + 600
          let skoda = 0
          for (const i of voda.bunky) {
            const k = S.mrizka[i]
            if (k?.t === 'mraveniste') { S.mrizka[i] = null; skoda++ }
            const r = Math.floor(i / S.COLS); const c = i % S.COLS
            for (const [rr, cc] of [[r, c - 1], [r, c + 1], [r + 1, c], [r - 1, c]]) {
              const s = blok(S, rr, cc)
              if (!s) continue
              const vlastni = rr < S.ROWS - 2
              if (s.t === 'cukr' || (vlastni && (s.t === 'hlina' || s.t === 'pisek'))) {
                S.mrizka[rr * S.COLS + cc] = null; skoda++
                S.prachG(cc + 0.5, rr + 0.5, '#8bc4ff', 8)
              }
            }
          }
          if (prvni && !voda.bunky.size) { S.zprava('🛡️ Hráz vydržela! +1 🪙'); S.odmena(S.COLS / 2, 2, '') }
          if (skoda) { a.skoda = true; S.zprava('🌊 Voda vzala, co bylo dole! Hráz stav z kamene.'); S.zmena() }
        }
      } else if (d < 9.5) voda.uroven = Math.max(0, 1 - (d - 7) / 2.5)
      else { voda = null; return true }
      return false
    },
    ...vychozi
  },

  // ❄️ MRÁZ – sklo praská, mravenci venku zmrznou
  mraz: {
    lze: S => S.mrizka.some(k => k?.t === 'sklo') || vsichniMravenci().length > 0,
    start (S, t, a) { a.vločky = Array.from({ length: 60 }, (_, n) => ({ x: Math.random(), y: Math.random(), v: 0.04 + Math.random() * 0.06, f: n })) },
    krok (S, t, dt, a) {
      const d = (t - a.t0) / 1000
      for (const v of a.vločky) { v.y += v.v * dt; if (v.y > 1) v.y -= 1 }
      if (d > 3 && !a.zasah) {
        a.zasah = true
        for (const i of vsechny(S, k => k.t === 'sklo' && !k.z)) if (!lucernaBlizko(S, i, 2)) S.mrizka[i].z = true
        let teplo = 0; let zima = 0
        for (const m of vsichniMravenci()) {
          if (m.doma) { teplo++; continue }
          const i = m.r * S.COLS + m.c
          if (kryta(S, m.r, m.c) && lucernaBlizko(S, i, 3)) teplo++
          else { m.zmrzly = true; zima++ }
        }
        a.teplo = teplo; a.zima = zima
        S.zvuk('led')
        S.zmena()
      }
      if (d > 10) {
        for (const m of vsichniMravenci()) m.zmrzly = false
        if (a.zima) S.zprava('🥶 Mravenci zmrzli! Dej jim do domu lucernu.')
        else { S.zprava(`🔥 Mravenci v teple! +${Math.max(1, a.teplo)} 🪙`); for (let n = 0; n < Math.max(1, a.teplo); n++) S.odmena(S.COLS / 2, 2, '') }
        return true
      }
      return false
    },
    kresli (ctx, S, t, a) {
      const d = (t - a.t0) / 1000
      const sila = Math.min(1, d / 1.5, Math.max(0, (10 - d) / 1.5))
      ctx.fillStyle = `rgba(170,210,255,${0.22 * sila})`
      ctx.fillRect(0, 0, S.w, S.h)
      // jinovatka na horních hranách kostek
      ctx.fillStyle = `rgba(255,255,255,${0.85 * sila})`
      const c = S.cell
      S.mrizka.forEach((k, i) => {
        if (!k) return
        const r = Math.floor(i / S.COLS)
        if (blok(S, r - 1, i % S.COLS)) return
        ctx.fillRect(S.ox + (i % S.COLS) * c, S.oy + r * c, c, Math.max(2, c * 0.1))
      })
      ctx.fillStyle = `rgba(255,255,255,${0.9 * sila})`
      for (const v of a.vločky) {
        const x = (v.x + Math.sin(t / 900 + v.f) * 0.02) * S.w
        ctx.beginPath(); ctx.arc(x, v.y * S.h, 2.5, 0, Math.PI * 2); ctx.fill()
      }
    }
  }
}
