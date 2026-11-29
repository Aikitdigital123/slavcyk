// 🏰 Království kostek – stavění a opravování na jedné obrazovce
// Bez knihoven: textury kostek se kreslí přímo v kódu (pixel art 16×16).

import * as P from './postavy.js'
import { zvuk, prostredi, nastavNaladu, nastavAktivni, prepniRezim, ikonaZvuku } from './zvuky.js'
import { aktualizujSkudce, kresliSkudce, smazSkudce, horiNeco, roztrhniSit, casSiti, varovani as skudceVarovani, jeSit, jeVoda, odstranSit, uhas, zabijTermity, spustSkudce } from './skudci.js'
import { aktualizujKrtka, kresliKrtka, krtekVaruje, smazKrtka } from './krtek.js'
import { vsichniMravenci, presunDomov, aktualizujMravence, kresliMravence, vSuchu, smazMravence, pocetMravencu, aktualizujPtaka, kresliPtaka, ptakVaruje } from './mravenci.js'

const COLS = 16
const ROWS = 12
const KLIC = 'slavcyk-kralovstvi-v1'

const KOSTKY = [
  { id: 'mraveniste', nazev: '🐜 Mraveniště', barva: '#9a6a3a', ton: 220 },
  { id: 'cukr', nazev: '🍬 Cukr', barva: '#ffffff', ton: 990 },
  { id: 'trava', nazev: 'Tráva', barva: '#5cb85c', ton: 330 },
  { id: 'hlina', nazev: 'Hlína', barva: '#8b5a2b', ton: 260 },
  { id: 'kamen', nazev: 'Kámen', barva: '#8a8a8a', ton: 200 },
  { id: 'cihla', nazev: 'Cihla', barva: '#b5452f', ton: 240 },
  { id: 'drevo', nazev: 'Dřevo', barva: '#c08a4f', ton: 300 },
  { id: 'sklo', nazev: 'Sklo', barva: '#bfe6ff', ton: 720 },
  { id: 'strecha', nazev: 'Střecha', barva: '#8e2b22', ton: 280 },
  { id: 'listi', nazev: 'Listí', barva: '#43a047', ton: 380 },
  { id: 'pisek', nazev: 'Písek', barva: '#e8d38c', ton: 350 },
  { id: 'strasak', nazev: '🧑‍🌾 Strašák', barva: '#d9b45a', ton: 340 },
  { id: 'lucerna', nazev: 'Lucerna', barva: '#ffd54f', ton: 600 },
  { id: 'zlato', nazev: 'Zlato', barva: '#ffd700', ton: 880 }
]
const PODLE_ID = Object.fromEntries(KOSTKY.map(k => [k.id, k]))
// speciální věci se kupují za zlaťáky; cukr a mraveniště jsou zdarma, když žádné nemáš
const CENY = { cukr: 1, lucerna: 1, strasak: 2, zlato: 2, mraveniste: 5 }
function cena (typ) {
  const c = CENY[typ] || 0
  if ((typ === 'cukr' || typ === 'mraveniste') && !mrizka.some(k => k?.t === typ)) return 0
  return c
}
const NASTROJE = [
  { id: 'kladivo', ikona: '🔨', nazev: 'Opravit' },
  { id: 'kybl', ikona: '💧', nazev: 'Hasit' },
  { id: 'guma', ikona: '🧹', nazev: 'Zbourat' }
]

// ---------- Textury ----------
function nahoda (seed) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => (s = s * 16807 % 2147483647) / 2147483647
}
function hash (t) {
  let h = 7
  for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return h
}

const textury = {}
function textura (id) { return textury[id] || (textury[id] = vyrobTexturu(id)) }

function vyrobTexturu (id) {
  const c = document.createElement('canvas')
  c.width = c.height = 16
  const g = c.getContext('2d')
  const r = nahoda(hash(id))
  const vyber = a => a[Math.floor(r() * a.length)]
  const bod = (x, y, b) => { g.fillStyle = b; g.fillRect(x, y, 1, 1) }
  const kazdy = f => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) f(x, y) }
  const hlina = ['#8b5a2b', '#7a4e25', '#94633a', '#6e4420']

  switch (id) {
    case 'hlina':
      kazdy((x, y) => bod(x, y, r() < 0.06 ? '#a3a3a3' : vyber(hlina)))
      break
    case 'trava':
      kazdy((x, y) => {
        let b = vyber(hlina)
        if (y < 3 || (y < 5 && r() < 0.55)) b = vyber(['#5cb85c', '#4caf50', '#6ccf6c', '#3e9b3e'])
        if (y === 0 && r() < 0.3) b = '#8be08b'
        bod(x, y, b)
      })
      break
    case 'kamen':
      kazdy((x, y) => {
        let b = vyber(['#8a8a8a', '#7d7d7d', '#969696', '#838383'])
        if (x === 0 || y === 0) b = '#a8a8a8'
        if (x === 15 || y === 15) b = '#5f5f5f'
        bod(x, y, b)
      })
      for (let i = 0; i < 3; i++) {
        let x = 2 + Math.floor(r() * 11); let y = 2 + Math.floor(r() * 11)
        for (let k = 0; k < 4; k++) {
          bod(x, y, '#666')
          x = Math.min(14, x + (r() < 0.5 ? 1 : 0))
          y = Math.max(1, Math.min(14, y + (r() < 0.5 ? 1 : -1)))
        }
      }
      break
    case 'cihla':
      kazdy((x, y) => {
        const rada = Math.floor(y / 4)
        const xx = (x + (rada % 2) * 4) % 8
        const spara = y % 4 === 3 || xx === 7
        bod(x, y, spara ? vyber(['#d6ccbf', '#cbbfb0']) : vyber(['#b5452f', '#a63d29', '#c04e36', '#9c3a26']))
      })
      break
    case 'drevo':
      kazdy((x, y) => {
        const prkno = Math.floor(y / 4)
        let b = ['#c08a4f', '#b07a42', '#cc955a', '#b98349'][prkno]
        if (y % 4 === 3) b = '#7a5230'
        else if (r() < 0.12) b = '#9c6a38'
        bod(x, y, b)
      })
      for (let p = 0; p < 4; p++) { bod(1, p * 4 + 1, '#4a4a4a'); bod(14, p * 4 + 1, '#4a4a4a') }
      break
    case 'sklo':
      g.fillStyle = 'rgba(190,230,255,0.35)'
      g.fillRect(0, 0, 16, 16)
      g.fillStyle = 'rgba(235,248,255,0.95)'
      g.fillRect(0, 0, 16, 1); g.fillRect(0, 15, 16, 1); g.fillRect(0, 0, 1, 16); g.fillRect(15, 0, 1, 16)
      for (let i = 0; i < 5; i++) { bod(3 + i, 9 - i, 'rgba(255,255,255,.85)'); bod(7 + i, 12 - i, 'rgba(255,255,255,.55)') }
      break
    case 'strecha':
      kazdy((x, y) => {
        const rada = Math.floor(y / 4)
        const xx = (x + (rada % 2) * 2) % 4
        let b = vyber(['#8e2b22', '#97302a', '#86271f'])
        if (y % 4 === 3) b = '#5e1c16'
        else if (y % 4 === 0 && (xx === 1 || xx === 2)) b = '#b5463a'
        else if (xx === 0) b = '#6f211a'
        bod(x, y, b)
      })
      break
    case 'listi':
      kazdy((x, y) => bod(x, y, r() < 0.1 ? '#1b5e20' : vyber(['#2e7d32', '#388e3c', '#43a047', '#4caf50'])))
      for (let i = 0; i < 4; i++) bod(Math.floor(r() * 16), Math.floor(r() * 16), '#d84343') // jablíčka
      break
    case 'pisek':
      kazdy((x, y) => bod(x, y, r() < 0.05 ? '#c9b26a' : vyber(['#e8d38c', '#dcc67c', '#f0dc98', '#e3cd85'])))
      break
    case 'lucerna':
      g.fillStyle = '#3b2f2f'; g.fillRect(0, 0, 16, 16)
      kazdy((x, y) => { if (x >= 3 && x <= 12 && y >= 3 && y <= 13) bod(x, y, vyber(['#ffd54f', '#ffe082', '#ffca28', '#fff1a8'])) })
      g.fillStyle = '#3b2f2f'; g.fillRect(7, 3, 2, 11); g.fillRect(3, 8, 10, 1)
      g.fillStyle = '#5a4a3a'; g.fillRect(2, 0, 12, 2)
      g.fillStyle = '#fff8d6'; g.fillRect(4, 4, 2, 2)
      break
    case 'strasak':
      g.fillStyle = '#7a5230'; g.fillRect(7, 5, 2, 11)
      g.fillStyle = '#d9b45a'; g.fillRect(1, 7, 14, 2)
      bod(0, 7, '#e8cc7a'); bod(0, 9, '#e8cc7a'); bod(15, 6, '#e8cc7a'); bod(15, 9, '#e8cc7a')
      g.fillStyle = '#3e7cc4'; g.fillRect(5, 8, 6, 5)
      g.fillStyle = '#e9d7a8'; g.fillRect(5, 2, 6, 5)
      bod(6, 4, '#222'); bod(9, 4, '#222'); g.fillStyle = '#b5463a'; g.fillRect(7, 5, 2, 1)
      g.fillStyle = '#5a3a1e'; g.fillRect(3, 1, 10, 1); g.fillRect(5, 0, 6, 1)
      break
    case 'mraveniste':
      // kopeček hlíny s dírou, pozadí průhledné
      for (let y = 5; y < 16; y++) {
        const pul = Math.min(8, 1.5 + (y - 5) * 0.75)
        for (let x = 0; x < 16; x++) {
          if (Math.abs(x + 0.5 - 8) <= pul) bod(x, y, r() < 0.12 ? '#c9a06a' : vyber(['#9a6a3a', '#8b5e33', '#a87545', '#7d5330']))
        }
      }
      g.fillStyle = '#2a1608'; g.fillRect(7, 8, 2, 2)
      g.fillStyle = '#3e9b3e'; g.fillRect(1, 14, 1, 2); g.fillRect(14, 13, 1, 3); g.fillRect(4, 12, 1, 1)
      break
    case 'cukr':
      kazdy((x, y) => {
        let b = vyber(['#ffffff', '#f6f8fb', '#eef2f6', '#fbfcfe'])
        if (x === 0 || y === 0) b = '#ffffff'
        if (x === 15 || y === 15) b = '#c9d3de'
        if (r() < 0.04) b = '#d6e8ff'
        bod(x, y, b)
      });
      [[4, 4], [11, 6], [6, 11]].forEach(([x, y]) => { bod(x, y, '#9fd0ff'); bod(x + 1, y, '#ffffff') })
      break
    case 'zlato':
      kazdy((x, y) => {
        let b = vyber(['#ffd700', '#f5c400', '#ffdf33', '#e6b800'])
        if (x === 0 || y === 0) b = '#fff3a0'
        if (x === 15 || y === 15) b = '#b8860b'
        bod(x, y, b)
      });
      [[3, 3], [4, 3], [3, 4], [11, 10], [12, 11]].forEach(([x, y]) => bod(x, y, '#ffffff'))
      break
  }
  return c
}

function vyrobPraskliny () {
  const c = document.createElement('canvas')
  c.width = c.height = 16
  const g = c.getContext('2d')
  const r = nahoda(99)
  g.fillStyle = 'rgba(30,20,10,.85)'
  const smery = [[1, 1], [-1, 1], [1, -1], [-1, -1]]
  for (const [sx, sy] of smery) {
    let x = 8; let y = 8
    for (let k = 0; k < 8; k++) {
      g.fillRect(x, y, 1, 1)
      if (r() < 0.75) x += sx
      if (r() < 0.75) y += sy
    }
  }
  return c
}

// ---------- Stav ----------
let mrizka = []
let mince = 0
let vybrano = 'cihla'
let napovedaPryc = false
const polozeno = new Map() // index -> čas položení (animace)
let castice = []
let bourka = null
let blesk = null
let dalsiBourka = 0
let zprava = null
// když se 10 minut nehraje, království se vrátí úplně na začátek
const NECINNOST = 10 * 60 * 1000
let posledniDotyk = Date.now()
let novyDenZprava = false
let zobrazeniMravenci = -1
let mravenciEl

const idx = (r, c) => r * COLS + c

function vychoziSvet () {
  mrizka = new Array(ROWS * COLS).fill(null)
  const dej = (r, c, t) => { mrizka[idx(r, c)] = { t, z: false } }
  for (let c = 0; c < COLS; c++) { dej(ROWS - 1, c, 'hlina'); dej(ROWS - 2, c, 'trava') }
  // stromek
  dej(ROWS - 3, 2, 'drevo'); dej(ROWS - 4, 2, 'drevo')
  for (const c of [1, 2, 3]) { dej(ROWS - 5, c, 'listi'); dej(ROWS - 6, c, 'listi') }
  dej(ROWS - 7, 2, 'listi')
  // kamínky
  dej(ROWS - 3, 12, 'kamen'); dej(ROWS - 3, 13, 'kamen'); dej(ROWS - 4, 13, 'kamen')
  dej(ROWS - 3, 5, 'mraveniste')
  dej(ROWS - 3, 9, 'cukr')
  mince = 10
}

function nacti () {
  try {
    const d = JSON.parse(localStorage.getItem(KLIC))
    const stary = !d?.cas || Date.now() - d.cas > NECINNOST
    if (stary && d) novyDenZprava = true
    if (d && !stary && Array.isArray(d.m) && d.m.length === ROWS * COLS) {
      mrizka = d.m.map(v => {
        if (!v) return null
        const z = v.endsWith('!')
        const t = z ? v.slice(0, -1) : v
        return PODLE_ID[t] ? { t, z } : null
      })
      mince = Number(d.mince) || 0
      napovedaPryc = true
      if (!d.mravenci) pridejMravence()
      return
    }
  } catch {}
  vychoziSvet()
}

// starší uložené světy dostanou mraveniště a cukr automaticky
function pridejMravence () {
  if (mrizka.some(k => k?.t === 'mraveniste')) return
  // nejnižší volné místo na zemi, co nejblíž ke sloupci cil
  const polozNaZem = (cil, t) => {
    const mista = []
    for (let c = 0; c < COLS; c++) {
      let r = 0
      while (r < ROWS - 1 && !mrizka[idx(r + 1, c)]) r++
      if (r > 0 && !mrizka[idx(r, c)] && mrizka[idx(r + 1, c)]) mista.push([r, c])
    }
    mista.sort((a, b) => (b[0] - a[0]) || (Math.abs(a[1] - cil) - Math.abs(b[1] - cil)))
    if (mista.length) mrizka[idx(mista[0][0], mista[0][1])] = { t, z: false }
  }
  polozNaZem(5, 'mraveniste')
  // cukr na stejnou rovinu vedle mraveniště, ať k němu mravenci dojdou
  const i = mrizka.findIndex(k => k?.t === 'mraveniste')
  if (i >= 0) {
    const ra = Math.floor(i / COLS); const ca = i % COLS
    for (const d of [3, -3, 2, -2, 4, -4]) {
      const c = ca + d
      if (c < 0 || c >= COLS) continue
      let ok = true
      for (let x = Math.min(ca, c); x <= Math.max(ca, c); x++) {
        if (x === ca) continue
        if (mrizka[idx(ra, x)] || !mrizka[idx(ra + 1, x)]) { ok = false; break }
      }
      if (ok) { mrizka[idx(ra, c)] = { t: 'cukr', z: false }; break }
    }
  }
  uloz()
}

let casUlozeni = null
function uloz () {
  clearTimeout(casUlozeni)
  casUlozeni = setTimeout(() => {
    try {
      localStorage.setItem(KLIC, JSON.stringify({
        m: mrizka.map(k => k ? k.t + (k.z ? '!' : '') : 0),
        mince,
        mravenci: true,
        cas: Date.now()
      }))
    } catch {}
  }, 300)
}

// ---------- Rozložení ----------
let canvas, ctx, paletaEl, minceEl
let w = 0, h = 0, cell = 32, ox = 0, oy = 0
let mraky = [], ptaci = []

function prizpusob () {
  const dpr = window.devicePixelRatio || 1
  w = window.innerWidth
  h = window.innerHeight
  canvas.width = Math.round(w * dpr)
  canvas.height = Math.round(h * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  const nahore = document.querySelector('.hra-horni').getBoundingClientRect().bottom + 10
  const dole = paletaEl.getBoundingClientRect().top - 10
  cell = Math.max(12, Math.floor(Math.min(w / COLS, (dole - nahore) / ROWS)))
  ox = Math.round((w - cell * COLS) / 2)
  oy = Math.round(dole - cell * ROWS)
  if (!mraky.length) {
    for (let i = 0; i < 5; i++) mraky.push({ x: Math.random() * w, y: 0.12 + Math.random() * 0.18, s: 0.6 + Math.random() * 0.7, v: 6 + Math.random() * 14 })
    for (let i = 0; i < 3; i++) ptaci.push({ x: Math.random() * w, y: 0.15 + Math.random() * 0.12, v: 30 + Math.random() * 25, f: Math.random() * 6 })
  }
}

// ---------- Pomocné kreslení ----------
function mix (a, b, t) {
  const pa = parseInt(a.slice(1), 16); const pb = parseInt(b.slice(1), 16)
  const ch = s => [(s >> 16) & 255, (s >> 8) & 255, s & 255]
  const [r1, g1, b1] = ch(pa); const [r2, g2, b2] = ch(pb)
  return `rgb(${Math.round(r1 + (r2 - r1) * t)},${Math.round(g1 + (g2 - g1) * t)},${Math.round(b1 + (b2 - b1) * t)})`
}
const easeOutBack = p => { const c1 = 1.70158; const c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2) }

function bourkaTma (t) {
  if (!bourka) return 0
  const p = (t - bourka.start) / bourka.dur
  return Math.max(0, Math.min(1, p / 0.15, (1 - p) / 0.2))
}

function kresliMrak (x, y, s, barva) {
  ctx.fillStyle = barva
  ctx.beginPath()
  for (const [dx, dy, r] of [[0, 0, 26], [28, -10, 32], [58, 0, 24], [30, 8, 26]]) {
    ctx.moveTo(x + dx * s + r * s, y + dy * s)
    ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2)
  }
  ctx.fill()
}

function kresliKopce (zakladna, amp, frekv, faze, barva) {
  ctx.fillStyle = barva
  ctx.beginPath()
  ctx.moveTo(0, h)
  for (let x = 0; x <= w + 20; x += 20) {
    ctx.lineTo(x, zakladna - amp * (0.5 + 0.5 * Math.sin(x * frekv + faze)))
  }
  ctx.lineTo(w, h)
  ctx.closePath()
  ctx.fill()
}

// je nad buňkou nějaká kostka (střecha)?
function krytaBunka (r, c) {
  for (let rr = r - 1; rr >= 0; rr--) {
    const k = mrizka[idx(rr, c)]
    if (k && k.t !== 'mraveniste') return true
  }
  return false
}

const nepruhledne = k => k && k.t !== 'sklo' && k.t !== 'lucerna' && k.t !== 'mraveniste'

// ---------- Hlavní kreslení ----------
let praskliny
function kresli (t) {
  const tma = bourkaTma(t)
  ctx.imageSmoothingEnabled = false

  // nebe
  const gr = ctx.createLinearGradient(0, 0, 0, h)
  gr.addColorStop(0, mix('#5fb4ff', '#2b3445', tma))
  gr.addColorStop(1, mix('#d4f1ff', '#566070', tma))
  ctx.fillStyle = gr
  ctx.fillRect(0, 0, w, h)

  // slunce s paprsky
  const sx = w * 0.84; const sy = h * 0.2; const sr = Math.max(26, cell * 0.9)
  ctx.save()
  ctx.globalAlpha = 1 - tma * 0.85
  ctx.translate(sx, sy)
  ctx.rotate(t / 6000)
  ctx.fillStyle = 'rgba(255,230,120,.55)'
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6)
    ctx.fillRect(sr * 1.15, -3, sr * 0.5, 6)
  }
  ctx.beginPath(); ctx.arc(0, 0, sr, 0, Math.PI * 2); ctx.fillStyle = '#ffd84a'; ctx.fill()
  ctx.restore()

  // kopce v pozadí
  const zem = oy + (ROWS - 2) * cell
  kresliKopce(zem - cell * 1.2, cell * 3.5, 0.006, 1.3, mix('#a8d8a8', '#4a5a55', tma))
  kresliKopce(zem + cell * 0.2, cell * 2.2, 0.011, 4.1, mix('#86c987', '#3f514a', tma))

  // mraky
  const barvaMraku = mix('#ffffff', '#59606e', tma)
  for (const m of mraky) kresliMrak(m.x, m.y * h, m.s * Math.max(0.8, cell / 40), barvaMraku)

  // ptáci
  if (tma < 0.4) {
    ctx.strokeStyle = 'rgba(40,50,70,.7)'
    ctx.lineWidth = 2
    for (const p of ptaci) {
      const k = Math.sin(t / 120 + p.f) * 5
      const y = p.y * h
      ctx.beginPath()
      ctx.moveTo(p.x - 9, y - k); ctx.lineTo(p.x, y); ctx.lineTo(p.x + 9, y - k)
      ctx.stroke()
    }
  }

  // ozdobná zem po stranách a pod mřížkou
  const odC = -Math.ceil(ox / cell) - 1
  const doC = COLS + Math.ceil((w - ox - COLS * cell) / cell) + 1
  for (let c = odC; c < doC; c++) {
    const x = ox + c * cell
    if (c < 0 || c >= COLS) {
      ctx.drawImage(textura('trava'), x, oy + (ROWS - 2) * cell, cell, cell)
      ctx.drawImage(textura('hlina'), x, oy + (ROWS - 1) * cell, cell, cell)
    }
    for (let y = oy + ROWS * cell; y < h; y += cell) ctx.drawImage(textura('hlina'), x, y, cell, cell)
  }

  // kostky
  const lucerny = []
  const kladiva = []
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const i = idx(r, c)
      const k = mrizka[i]
      if (!k) continue
      let x = ox + c * cell; let y = oy + r * cell; let s = cell
      const start = polozeno.get(i)
      if (start !== undefined) {
        const p = (t - start) / 220
        if (p >= 1) polozeno.delete(i)
        else {
          const sc = 0.3 + 0.7 * easeOutBack(Math.max(0, p))
          s = cell * sc
          x += (cell - s) / 2
          y += cell - s
        }
      }
      // ukousaný cukr se zmenšuje
      if (k.t === 'cukr' && k.hp !== undefined && s === cell) {
        const sc = 0.45 + 0.55 * Math.max(0, k.hp) / 10
        s = cell * sc
        x += (cell - s) / 2
        y += cell - s
      }
      // tráva pod jinou kostkou zhnědne na hlínu
      let typ = k.t
      if (typ === 'trava' && r > 0 && nepruhledne(mrizka[idx(r - 1, c)])) typ = 'hlina'
      ctx.drawImage(textura(typ), x, y, s, s)
      // jemný stín od kostky nad touto
      const nad = r > 0 ? mrizka[idx(r - 1, c)] : null
      if (nad && nad.t !== 'sklo' && s === cell) {
        ctx.fillStyle = 'rgba(0,0,0,.14)'
        ctx.fillRect(x, y, s, Math.max(2, cell * 0.09))
      }
      if (k.z) {
        ctx.drawImage(praskliny, x, y, s, s)
        ctx.fillStyle = 'rgba(0,0,0,.2)'
        ctx.fillRect(x, y, s, s)
        kladiva.push([x + s / 2, y])
      }
      if (k.t === 'lucerna') lucerny.push([x + s / 2, y + s / 2])
      if (k.t === 'zlato') {
        const f = (t / 1400 + i * 0.37) % 1
        if (f < 0.25) {
          const a = Math.sin(f / 0.25 * Math.PI)
          const gx = x + s * (0.2 + 0.6 * ((i * 0.618) % 1)); const gy = y + s * (0.25 + 0.5 * ((i * 0.382) % 1))
          const d = s * 0.22 * a
          ctx.fillStyle = `rgba(255,255,255,${a})`
          ctx.fillRect(gx - d, gy - 1, d * 2, 2)
          ctx.fillRect(gx - 1, gy - d, 2, d * 2)
        }
      }
    }
  }

  // padající kusy
  kresliPady()

  // bouřkové ztmavení
  if (tma > 0) {
    ctx.fillStyle = `rgba(15,20,40,${tma * 0.35})`
    ctx.fillRect(0, 0, w, h)
  }

  // záře luceren
  if (lucerny.length) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    for (const [x, y] of lucerny) {
      const rr = cell * (1.8 + 0.08 * Math.sin(t / 180 + x))
      const g = ctx.createRadialGradient(x, y, 0, x, y, rr)
      g.addColorStop(0, `rgba(255,200,80,${0.35 + tma * 0.3})`)
      g.addColorStop(1, 'rgba(255,200,80,0)')
      ctx.fillStyle = g
      ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2)
    }
    ctx.restore()
  }

  // škůdci (pavučiny, voda, oheň, zvířátka)
  kresliSkudce(ctx, svet(), t)

  // déšť
  if (tma > 0.05) {
    ctx.strokeStyle = `rgba(200,220,255,${0.55 * tma})`
    ctx.lineWidth = 1.5
    ctx.beginPath()
    for (let i = 0; i < 90; i++) {
      const x = ((i * 97.3 + t * 0.12) % (w + 60)) - 30
      const y = (i * 53.7 + t * 0.9) % h
      ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 14)
    }
    ctx.stroke()
  }

  // blesk
  if (blesk) {
    const d = t - blesk.t
    if (d > 400) blesk = null
    else {
      const a = 1 - d / 400
      ctx.fillStyle = `rgba(255,255,255,${a * 0.55})`
      ctx.fillRect(0, 0, w, h)
      ctx.save()
      ctx.strokeStyle = `rgba(255,255,210,${a})`
      ctx.lineWidth = 4
      ctx.shadowColor = '#fff6a0'
      ctx.shadowBlur = 18
      ctx.beginPath()
      blesk.body.forEach(([x, y], n) => n ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
      ctx.stroke()
      ctx.restore()
    }
  }

  // kladívka nad poškozenými kostkami
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `${Math.max(14, cell * 0.5)}px serif`
  for (const [x, y] of kladiva) {
    const bob = Math.sin(t / 220 + x) * cell * 0.1
    const ky = Math.max(cell * 0.45, y - cell * 0.45 + bob)
    const kr = Math.max(13, cell * 0.42)
    ctx.beginPath()
    ctx.arc(x, ky, kr, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255,255,255,.92)'
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = '#ffb938'
    ctx.stroke()
    ctx.fillText('🔨', x, ky + 1)
  }

  // částice
  for (const p of castice) {
    const a = Math.max(0, p.zivot / p.max)
    ctx.globalAlpha = a
    if (p.druh === 'text') {
      ctx.font = `bold ${Math.max(16, cell * 0.55)}px -apple-system, system-ui, sans-serif`
      ctx.fillStyle = '#fff'
      ctx.strokeStyle = 'rgba(0,0,0,.5)'
      ctx.lineWidth = 3
      ctx.strokeText(p.text, p.x, p.y)
      ctx.fillText(p.text, p.x, p.y)
    } else if (p.druh === 'jiskra') {
      ctx.fillStyle = p.barva
      const s = p.vel * a
      ctx.fillRect(p.x - s / 2, p.y - s * 1.5, s, s * 3)
      ctx.fillRect(p.x - s * 1.5, p.y - s / 2, s * 3, s)
    } else {
      ctx.fillStyle = p.barva
      ctx.fillRect(p.x - p.vel / 2, p.y - p.vel / 2, p.vel, p.vel)
    }
  }
  ctx.globalAlpha = 1

  // mravenci (nad kostkami, ať jsou vidět i za bouřky)
  kresliMravence(ctx, svet(), t)
  kresliPtaka(ctx, svet(), t)
  kresliKrtka(ctx, svet(), t)

  // velká zpráva uprostřed
  let hlaska = null
  if (zprava && t - zprava.t < 3500) hlaska = zprava.text
  else if (ptakVaruje()) hlaska = '🦅 Pozor, pták! Schovej mravence!'
  else if (skudceVarovani()) hlaska = skudceVarovani()
  else if (krtekVaruje()) hlaska = '🕳️ Pozor, krtek! Dej mraveniště na kámen!'
  else if (bourka && pocetMravencu() > 0) hlaska = '🐜 Mravenci hledají střechu!'
  else if (napovedaPryc && !mrizka.some(k => k?.t === 'mraveniste')) hlaska = 'Novinka: polož mraveniště 🐜 a cukr 🍬'
  if (hlaska) {
    let vel = Math.max(17, Math.min(28, w / 24))
    ctx.font = `bold ${vel}px -apple-system, system-ui, sans-serif`
    const sirka = ctx.measureText(hlaska).width
    if (sirka > w - 32) {
      vel = Math.max(12, vel * (w - 32) / sirka)
      ctx.font = `bold ${vel}px -apple-system, system-ui, sans-serif`
    }
    ctx.fillStyle = '#fff'
    ctx.strokeStyle = 'rgba(20,40,80,.55)'
    ctx.lineWidth = 4
    const y = oy + cell * 1.2 + Math.sin(t / 300) * 4
    ctx.strokeText(hlaska, w / 2, y)
    ctx.fillText(hlaska, w / 2, y)
  }

  // název právě vybrané kostky nad paletou
  const odVyberu = t - vybranoCas
  if (odVyberu < 1600) {
    const info = PODLE_ID[vybrano]?.nazev || NASTROJE.find(n => n.id === vybrano)?.ikona + ' ' + NASTROJE.find(n => n.id === vybrano)?.nazev
    ctx.globalAlpha = Math.min(1, (1600 - odVyberu) / 300)
    ctx.font = `bold ${Math.max(22, Math.min(34, w / 20))}px -apple-system, system-ui, sans-serif`
    const sirkaTextu = ctx.measureText(info).width
    const by = oy + ROWS * cell - cell * 0.9
    ctx.fillStyle = 'rgba(15,30,60,.75)'
    ctx.beginPath()
    if (ctx.roundRect) ctx.roundRect(w / 2 - sirkaTextu / 2 - 18, by - 26, sirkaTextu + 36, 52, 26)
    else ctx.rect(w / 2 - sirkaTextu / 2 - 18, by - 26, sirkaTextu + 36, 52)
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.fillText(info, w / 2, by + 1)
    ctx.globalAlpha = 1
  }

  // nápověda na začátku
  if (!napovedaPryc && !hlaska) {
    ctx.font = `bold ${Math.max(18, Math.min(30, w / 22))}px -apple-system, system-ui, sans-serif`
    ctx.fillStyle = '#fff'
    ctx.strokeStyle = 'rgba(20,40,80,.5)'
    ctx.lineWidth = 4
    const y = oy + cell * 2 + Math.sin(t / 300) * 6
    ctx.strokeText('Vyber kostku dole a ťukej ✨', w / 2, y)
    ctx.fillText('Vyber kostku dole a ťukej ✨', w / 2, y)
  }
}

// ---------- Svět pro mravence ----------
function svet () {
  return {
    mrizka, COLS, ROWS, cell, ox, oy,
    bourka: !!bourka && bourkaTma(performance.now()) > 0.3,
    odmena: (fx, fy, text) => {
      mince++
      if (text) textCastice(ox + fx * cell, oy + fy * cell, text)
      zvuk('mince')
      zmena()
    },
    snezeno: (fx, fy) => {
      jiskry(ox + fx * cell, oy + fy * cell, '#ffffff')
      zmena()
    },
    poof: (fx, fy) => prach(ox + fx * cell, oy + fy * cell, '#ddd', 6),
    zprava: text => {
      zprava = { t: performance.now(), text }
      if (/^🛡️|^🔨|^🔥 Mravenci v teple|^🌧️/u.test(text)) zvuk('uspech')
      else if (/^😢|^🐭 Myš ukradla|^🕳️ Krtek rozhrabal|^🐛 Termiti snědli|^🐦 Datel ničil|^🌊 Voda vzala|^🥶/u.test(text)) zvuk('neuspech')
    },
    prachG: (fx, fy, barva, n) => prach(ox + fx * cell, oy + fy * cell, barva, n),
    kour: (fx, fy, n = 1) => {
      for (let k = 0; k < n; k++) castice.push({ x: ox + fx * cell + (Math.random() - 0.5) * cell * 0.5, y: oy + fy * cell, vx: (Math.random() - 0.5) * 20, vy: -30 - Math.random() * 30, g: -10, zivot: 1.2, max: 1.2, vel: Math.max(4, cell * 0.16), barva: 'rgba(110,110,110,.55)' })
    },
    blesk: (fx, fy) => bleskNa(ox + fx * cell, oy + fy * cell),
    jeSit, jeVoda, w, h,
    roztrhniSit: (i, fx, fy) => roztrhniSit(svet(), i, fx, fy),
    padaMraveniste: i => padajici.some(p => p.bunky.some(b => b.k.t === 'mraveniste' && idx(b.r, b.c) === i)),
    zmena,
    zvuk
  }
}

function novyDen () {
  vychoziSvet()
  padajici = []
  bourka = null
  smazMravence()
  smazKrtka()
  smazSkudce()
  napovedaPryc = false
  posledniDotyk = Date.now()
  zprava = { t: performance.now(), text: '🌅 Nový den! Království začíná od začátku.' }
  zmena()
}

// praskliny se samy pomalu zahojí (kladivem hned a za zlaťák)
let dalsiHojeni = 0
function hojeni (t) {
  if (t < dalsiHojeni) return
  dalsiHojeni = t + 1000
  mrizka.forEach((k, i) => {
    if (!k?.z) return
    k.zDoba = (k.zDoba || 0) + 1
    if (k.zDoba > 60) {
      k.z = false; k.zDoba = 0
      jiskry(ox + (i % COLS) * cell + cell / 2, oy + Math.floor(i / COLS) * cell + cell / 2, '#ffffff')
      zmena()
    }
  })
}

// ---------- Aktualizace ----------
function aktualizuj (t, dt) {
  if (Date.now() - posledniDotyk > NECINNOST) novyDen()
  hojeni(t)
  aktualizujPady(t, dt)
  const S = svet()
  aktualizujMravence(S, t, dt)
  aktualizujPtaka(S, t, dt)
  aktualizujKrtka(S, t, dt)
  aktualizujSkudce(S, t, dt)
  const nebezpeci = !!bourka || ptakVaruje() || krtekVaruje() || !!skudceVarovani()
  nastavNaladu(nebezpeci ? 'napeti' : 'klid')
  prostredi(dt, { tma: bourkaTma(t), ohen: horiNeco(), klid: !nebezpeci })
  const nm = pocetMravencu()
  if (nm !== zobrazeniMravenci) {
    zobrazeniMravenci = nm
    mravenciEl.textContent = `🐜 ${nm}`
    mravenciEl.hidden = nm === 0
  }
  for (const m of mraky) {
    m.x += m.v * dt * (bourka ? 3 : 1)
    if (m.x > w + 150) { m.x = -150; m.y = 0.1 + Math.random() * 0.2 }
  }
  for (const p of ptaci) {
    p.x += p.v * dt
    if (p.x > w + 30) { p.x = -30; p.y = 0.12 + Math.random() * 0.15 }
  }
  for (const p of castice) {
    p.zivot -= dt
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.vy += (p.g || 0) * dt
  }
  castice = castice.filter(p => p.zivot > 0)

  if (bourka) {
    if (bourkaTma(t) > 0.5) {
      for (let i = 0; i < mrizka.length; i++) {
        const k = mrizka[i]
        if (k?.t !== 'cukr') continue
        const r = Math.floor(i / COLS); const c = i % COLS
        if (krytaBunka(r, c)) continue
        k.hp = (k.hp ?? 10) - dt * 2.5
        const cx = ox + c * cell + cell / 2
        if (Math.random() < dt * 8) castice.push({ x: cx + (Math.random() - 0.5) * cell * 0.6, y: oy + (r + 1) * cell, vx: 0, vy: 30, g: 200, zivot: 0.5, max: 0.5, vel: Math.max(3, cell * 0.08), barva: '#dff1ff' })
        if (!bourka.cukrHlaseno) {
          bourka.cukrHlaseno = true
          zprava = { t, text: '💧 Déšť rozpouští cukr! Postav nad něj stříšku.' }
        }
        if (k.hp <= 0) {
          mrizka[i] = null
          prach(cx, oy + r * cell + cell / 2, '#ffffff', 12)
          zmena()
        }
      }
    }
    for (const u of bourka.udery) {
      if (!u.hotovo && t - bourka.start >= u.cas) {
        u.hotovo = true
        const k = mrizka[u.i]
        if (k) {
          k.z = true
          const r = Math.floor(u.i / COLS); const c = u.i % COLS
          const cx = ox + c * cell + cell / 2; const cy = oy + r * cell + cell / 2
          const body = [[cx + (Math.random() - 0.5) * 80, 0]]
          const kroky = 7
          for (let n = 1; n <= kroky; n++) {
            const p = n / kroky
            body.push([cx + (body[0][0] - cx) * (1 - p) + (n < kroky ? (Math.random() - 0.5) * 40 : 0), cy * p])
          }
          blesk = { t, body }
          prach(cx, cy, '#333', 10)
          jiskry(cx, cy, '#fff6a0')
          zvuk('hrom')
          uloz()
        }
      }
    }
    if (t - bourka.start > bourka.dur) {
      bourka = null
      const vsuchu = vSuchu(svet())
      if (pocetMravencu() > 0) {
        mince += vsuchu
        zprava = { t, text: vsuchu ? `🏠 ${vsuchu} 🐜 v suchu! +${vsuchu} 🪙` : '💧 Mravenci zmokli – postav jim střechu!' }
        if (vsuchu) { zvuk('opravit'); jiskry(w / 2, oy + cell * 2) }
        zmena()
      }
      dalsiBourka = t + Math.max(35000, 80000 - postaveno() * 800) + Math.random() * 20000
    }
  } else if (t > dalsiBourka) {
    let postaveno = 0
    for (let i = 0; i < idx(ROWS - 2, 0); i++) if (mrizka[i]) postaveno++
    if (postaveno >= 10) spustBourku(t)
    else dalsiBourka = t + 10000
  }
}

function bleskNa (cx, cy) {
  const body = [[cx + (Math.random() - 0.5) * 80, 0]]
  const kroky = 7
  for (let n = 1; n <= kroky; n++) {
    const p = n / kroky
    body.push([cx + (body[0][0] - cx) * (1 - p) + (n < kroky ? (Math.random() - 0.5) * 40 : 0), cy * p])
  }
  blesk = { t: performance.now(), body }
  jiskry(cx, cy, '#fff6a0')
  zvuk('hrom')
}

function spustBourku (t) {
  if (bourka) return
  // bouřka zasáhne vždy nejvyšší kostky ve sloupcích
  const vrcholy = []
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS - 2; r++) {
      const k = mrizka[idx(r, c)]
      if (k) { if (!k.z && k.t !== 'mraveniste' && k.t !== 'cukr') vrcholy.push(idx(r, c)); break }
    }
  }
  vrcholy.sort(() => Math.random() - 0.5)
  const cile = vrcholy.slice(0, 1 + Math.floor(Math.random() * 3))
  bourka = { start: t, dur: 6500, udery: cile.map((i, n) => ({ i, cas: 1600 + n * 1400, hotovo: false })) }
}

// ---------- Částice ----------
function prach (x, y, barva, pocet = 8) {
  for (let i = 0; i < pocet; i++) {
    castice.push({ x, y, vx: (Math.random() - 0.5) * 160, vy: -40 - Math.random() * 120, g: 420, zivot: 0.5, max: 0.5, vel: Math.max(3, cell * 0.12), barva })
  }
}
function jiskry (x, y, barva = '#fff3a0') {
  for (let i = 0; i < 14; i++) {
    castice.push({ druh: 'jiskra', x, y, vx: (Math.random() - 0.5) * 260, vy: -60 - Math.random() * 200, g: 300, zivot: 0.7, max: 0.7, vel: Math.max(2, cell * 0.08), barva })
  }
}
function textCastice (x, y, text) {
  castice.push({ druh: 'text', text, x, y, vx: 0, vy: -50, zivot: 1.1, max: 1.1 })
}

// ---------- Ovládání ----------
let tah = false
let posledniBunka = -1

function akce (e) {
  const c = Math.floor((e.clientX - ox) / cell)
  const r = Math.floor((e.clientY - oy) / cell)
  if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return
  const i = idx(r, c)
  if (i === posledniBunka) return
  posledniBunka = i
  const k = mrizka[i]
  const cx = ox + c * cell + cell / 2; const cy = oy + r * cell + cell / 2

  if (vybrano === 'kybl') {
    if (uhas(svet(), i)) { zvuk('syk'); textCastice(cx, cy - cell * 0.4, '💧') } else { prach(cx, cy, '#8bc4ff', 8); zvuk('klik') }
    return
  }
  if (vybrano === 'kladivo' && zabijTermity(svet(), i)) { zvuk('opravit'); return }
  if (vybrano === 'guma' && !k && odstranSit(i)) {
    prach(cx, cy, '#ffffff', 10)
    zvuk('bourat')
    return
  }
  if (vybrano === 'guma') {
    if (k) {
      mrizka[i] = null
      prach(cx, cy, PODLE_ID[k.t].barva, 12)
      zvuk('bourat', k.t)
      zmena()
    }
  } else if (vybrano === 'kladivo') {
    if (k && k.z) {
      k.z = false
      k.zDoba = 0
      mince++
      polozeno.set(i, performance.now() - 100)
      jiskry(cx, cy)
      textCastice(cx, cy - cell * 0.4, '+1 🪙')
      zvuk('opravit')
      zmena()
    } else if (k) {
      zvuk('tuk')
      polozeno.set(i, performance.now() - 150)
    }
  } else if (!k) {
    const kolik = cena(vybrano)
    if (kolik > mince) {
      zprava = { t: performance.now(), text: `🪙 ${PODLE_ID[vybrano].nazev} stojí ${kolik} 🪙 – máš ${mince}. Sbírej zlaťáky!` }
      zvuk('smutek')
      minceEl.classList.remove('puls'); void minceEl.offsetWidth; minceEl.classList.add('puls')
      return
    }
    if (kolik) { mince -= kolik; textCastice(cx, cy - cell * 0.5, `−${kolik} 🪙`) }
    mrizka[i] = { t: vybrano, z: false }
    if (vybrano === 'cukr') mrizka[i].hp = 10
    polozeno.set(i, performance.now())
    prach(cx, cy + cell / 2, PODLE_ID[vybrano].barva, 6)
    zvuk('polozit', vybrano)
    napovedaPryc = true
    zmena()
  } else if (k.z) {
    // poškozenou kostku opraví jen kladivo – připomeneme ho
    const slot = paletaEl.querySelector('[data-id="kladivo"]')
    slot.classList.remove('hop'); void slot.offsetWidth; slot.classList.add('hop')
  }
}

// ---------- Gravitace: co nemá spojení se zemí, spadne ----------
let padajici = []
let stabilitaSpinava = true
let posledniPadZprava = 0
const postaveno = () => { let n = 0; for (let i = 0; i < idx(ROWS - 2, 0); i++) if (mrizka[i]) n++; return n }

function zkontrolujStabilitu (t) {
  stabilitaSpinava = false
  const opora = new Uint8Array(ROWS * COLS)
  const fronta = []
  for (let c = 0; c < COLS; c++) { const i = idx(ROWS - 1, c); if (mrizka[i]) { opora[i] = 1; fronta.push(i) } }
  // písek drží jen nahoru, ostatní kostky se drží i bokem (stromy, střechy)
  while (fronta.length) {
    const i = fronta.pop()
    const r = Math.floor(i / COLS); const c = i % COLS
    const jePisek = mrizka[i].t === 'pisek'
    for (const [rr, cc] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
      if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) continue
      const j = idx(rr, cc)
      if (opora[j] || !mrizka[j]) continue
      const nahoru = rr === r - 1
      if (!nahoru && (jePisek || mrizka[j].t === 'pisek')) continue
      opora[j] = 1; fronta.push(j)
    }
  }
  const volne = []
  for (let i = 0; i < ROWS * COLS; i++) if (mrizka[i] && !opora[i]) volne.push(i)
  if (!volne.length) return
  // nepodepřené kostky seskupit do kusů, které padají spolu
  const vKusu = new Map()
  const kusy = []
  for (const i0 of volne) {
    if (vKusu.has(i0)) continue
    const kus = []; const f = [i0]; vKusu.set(i0, kus)
    while (f.length) {
      const i = f.pop(); kus.push(i)
      const r = Math.floor(i / COLS); const c = i % COLS
      for (const [rr, cc] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
        if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) continue
        const j = idx(rr, cc)
        if (!mrizka[j] || opora[j] || vKusu.has(j)) continue
        if (rr === r && (mrizka[i].t === 'pisek' || mrizka[j].t === 'pisek')) continue
        vKusu.set(j, kus); f.push(j)
      }
    }
    kusy.push(kus)
  }
  // nejdřív padá to, co je níž
  kusy.sort((a, b) => Math.max(...b) - Math.max(...a))
  for (const kus of kusy) {
    const bunky = kus.map(i => ({ k: mrizka[i], r: Math.floor(i / COLS), c: i % COLS }))
    for (const i of kus) mrizka[i] = null
    let d = 0
    while (bunky.every(b => b.r + d + 1 < ROWS && !mrizka[idx(b.r + d + 1, b.c)])) d++
    if (d === 0) { for (const b of bunky) mrizka[idx(b.r, b.c)] = b.k; continue }
    for (const b of bunky) mrizka[idx(b.r + d, b.c)] = { rezervace: true }
    padajici.push({ bunky, d, dy: 0, v: 0 })
  }
  for (const p of padajici) for (const b of p.bunky) if (mrizka[idx(b.r + p.d, b.c)]?.rezervace) mrizka[idx(b.r + p.d, b.c)] = null
  if (t - posledniPadZprava > 8000) {
    posledniPadZprava = t
    const strom = padajici.some(p => p.bunky.some(b => b.k.t === 'listi'))
    zprava = { t, text: strom ? '🌳 Strom spadl! Bez kmene a základu nic nestojí.' : '💥 Spadlo to! Stav od země, nic nevisí ve vzduchu.' }
  }
}

function aktualizujPady (t, dt) {
  if (stabilitaSpinava && !padajici.length) zkontrolujStabilitu(t)
  for (const p of padajici) {
    p.v += 28 * dt
    p.dy = Math.min(p.d, p.dy + p.v * dt)
  }
  const dopadle = padajici.filter(p => p.dy >= p.d)
  if (!dopadle.length) return
  padajici = padajici.filter(p => p.dy < p.d)
  for (const p of dopadle) {
    let rozbito = false
    for (const b of p.bunky) {
      let r = b.r + p.d
      while (r > 0 && mrizka[idx(r, b.c)]) r-- // mezitím tam někdo něco postavil
      const k = b.k
      const cx = ox + b.c * cell + cell / 2; const cy = oy + r * cell + cell / 2
      if (k.t === 'sklo' && p.d >= 2) { prach(cx, cy, '#bfe6ff', 12); rozbito = true; continue }
      if (p.d >= 3 && ['kamen', 'cihla', 'drevo', 'strecha', 'zlato', 'lucerna'].includes(k.t)) k.z = true
      mrizka[idx(r, b.c)] = k
      if (k.t === 'mraveniste') presunDomov(idx(b.r, b.c), idx(r, b.c))
      prach(cx, cy + cell / 2, PODLE_ID[k.t]?.barva || '#888', 4)
    }
    zvuk(rozbito ? 'bourat' : 'polozit', rozbito ? 'sklo' : (p.bunky[0].k.t === 'pisek' ? 'pisek' : 'hlina'))
    if (p.d >= 2) zvuk('hrom-maly')
  }
  stabilitaSpinava = true
  zmena()
}

function kresliPady () {
  for (const p of padajici) {
    for (const b of p.bunky) {
      const x = ox + b.c * cell; const y = oy + (b.r + p.dy) * cell
      ctx.drawImage(textura(b.k.t), x, y, cell, cell)
      if (b.k.z) ctx.drawImage(praskliny, x, y, cell, cell)
    }
  }
}

let posledniMince = null
function zmena () {
  stabilitaSpinava = true
  if (posledniMince !== null && mince > posledniMince) {
    minceEl.classList.remove('puls'); void minceEl.offsetWidth; minceEl.classList.add('puls')
  }
  posledniMince = mince
  minceEl.textContent = `🪙 ${mince}`
  uloz()
}

let vybranoCas = -1e9
function vyber (id) {
  vybrano = id
  vybranoCas = performance.now()
  for (const s of paletaEl.querySelectorAll('.slot')) s.classList.toggle('vybrano', s.dataset.id === id)
  zvuk('klik')
}

function postavPaletu () {
  for (const k of KOSTKY) {
    const b = document.createElement('button')
    b.className = 'slot'
    b.type = 'button'
    b.dataset.id = k.id
    b.setAttribute('aria-label', k.nazev)
    b.title = k.nazev
    const ic = document.createElement('canvas')
    ic.width = ic.height = 16
    ic.getContext('2d').drawImage(textura(k.id), 0, 0)
    b.append(ic)
    if (CENY[k.id]) {
      const c = document.createElement('span')
      c.className = 'cena'
      c.textContent = CENY[k.id]
      b.append(c)
    }
    paletaEl.append(b)
  }
  const del = document.createElement('span')
  del.className = 'oddelovac'
  paletaEl.append(del)
  for (const n of NASTROJE) {
    const b = document.createElement('button')
    b.className = 'slot nastroj'
    b.type = 'button'
    b.dataset.id = n.id
    b.setAttribute('aria-label', n.nazev)
    b.title = n.nazev
    b.textContent = n.ikona
    b.addEventListener('animationend', () => b.classList.remove('hop'))
    paletaEl.append(b)
  }
  paletaEl.addEventListener('click', e => {
    const b = e.target.closest('.slot')
    if (b) vyber(b.dataset.id)
  })
  vyber(vybrano)
}

// ---------- Smyčka ----------
let bezi = false
let rafId = 0
let posledni = 0
let pripraveno = false

function smycka (t) {
  if (!bezi) return
  const dt = Math.min((t - posledni) / 1000, 1 / 20)
  posledni = t
  aktualizuj(t, dt)
  kresli(t)
  rafId = requestAnimationFrame(smycka)
}

function priprav () {
  canvas = document.getElementById('hraCanvas')
  ctx = canvas.getContext('2d')
  paletaEl = document.getElementById('paleta')
  minceEl = document.getElementById('mince')
  mravenciEl = document.getElementById('mravenciPocet')
  minceEl.addEventListener('animationend', () => minceEl.classList.remove('puls'))
  praskliny = vyrobPraskliny()
  nacti()
  if (novyDenZprava) { zprava = { t: performance.now(), text: '🌅 Nový den! Království začíná od začátku.' }; novyDenZprava = false }
  postavPaletu()
  zmena()

  paletaEl.addEventListener('pointerdown', () => { posledniDotyk = Date.now() })
  canvas.addEventListener('pointerdown', e => {
    posledniDotyk = Date.now()
    try { canvas.setPointerCapture(e.pointerId) } catch {}
    tah = true
    posledniBunka = -1
    akce(e)
  })
  canvas.addEventListener('pointermove', e => { if (tah) akce(e) })
  const konec = () => { tah = false; posledniBunka = -1 }
  canvas.addEventListener('pointerup', konec)
  canvas.addEventListener('pointercancel', konec)

  document.getElementById('bourka').addEventListener('click', () => spustBourku(performance.now()))
  const btnZvuk = document.getElementById('zvuk')
  btnZvuk.textContent = ikonaZvuku()
  btnZvuk.addEventListener('click', () => {
    prepniRezim()
    btnZvuk.textContent = ikonaZvuku()
    zvuk('klik')
  })
  document.getElementById('novySvet').addEventListener('click', () => {
    if (confirm('Začít úplně nový svět? Tohle království zmizí.')) {
      novyDen()
    }
  })
  window.addEventListener('resize', () => { if (bezi) prizpusob() })
  const ulozHned = () => {
    try {
      localStorage.setItem(KLIC, JSON.stringify({ m: mrizka.map(k => k ? k.t + (k.z ? '!' : '') : 0), mince, mravenci: true, cas: Date.now() }))
    } catch {}
  }
  window.addEventListener('pagehide', ulozHned)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) ulozHned()
    else if (Date.now() - posledniDotyk > NECINNOST) novyDen()
  })
  pripraveno = true
}

// pro zkoušení: window.__skudce('mys' | 'ohen' | 'termiti' | 'datel' | 'slimak' | 'pavouk' | 'povoden' | 'mraz')
window.__skudce = typ => spustSkudce(typ, svet(), performance.now())
window.__svet = () => mrizka
window.__postavy = P
window.__site = () => casSiti(performance.now())
window.__mravenci = () => vsichniMravenci()

export function spustHru () {
  if (!pripraveno) priprav()
  prizpusob()
  bezi = true
  nastavAktivni(true)
  posledni = performance.now()
  if (!dalsiBourka) dalsiBourka = posledni + 30000
  cancelAnimationFrame(rafId)
  rafId = requestAnimationFrame(smycka)
}

export function zastavHru () {
  bezi = false
  nastavAktivni(false)
  cancelAnimationFrame(rafId)
  uloz()
}
