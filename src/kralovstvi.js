// 🏰 Království kostek – stavění a opravování na jedné obrazovce
// Bez knihoven: textury kostek se kreslí přímo v kódu (pixel art 16×16).

import * as P from './postavy.js'
import { textura, praskliny } from './textury.js'
import { nastavDen, denniCas, kresliKrajinu, aktualizujObdobi, kresliObdobi, kresliSvetlusky } from './krajina.js'
import { klidny, pomaleji, uroven, bleskNe, dilnaVidena } from './nastaveni.js'
import { rada, nastavKresleniFandy, otevriDilnu } from './napoveda.js'
import { urovenIdx, nastavStav, zlato, zmenZlato, rok, objev, udalost, obdobi, aktualniUkol, otevriAtlas, hvezdy, maTitul } from './atlas.js'
import { posunStromy, zizalaAktivni, aktualizujPrirodu, kresliPrirodu, dohnatCas, smazPrirodu, ulozPrirodu, nactiPrirodu, novyStrom } from './priroda.js'
import { zvuk, prostredi, nastavNaladu, nastavAktivni, prepniRezim, ikonaZvuku } from './zvuky.js'
import { skudcePoloha, aktivniSkudce, spustSkudce as spustSkudceTyp, aktualizujSkudce, kresliSkudce, smazSkudce, horiNeco, roztrhniSit, casSiti, varovani as skudceVarovani, jeSit, jeVoda, odstranSit, uhas, zabijTermity, spustSkudce } from './skudci.js'
import { krtekPoloha, aktualizujKrtka, kresliKrtka, krtekVaruje, smazKrtka } from './krtek.js'
import { ptakPoloha, vsichniMravenci, presunDomov, aktualizujMravence, kresliMravence, vSuchu, smazMravence, pocetMravencu, aktualizujPtaka, kresliPtaka, ptakVaruje } from './mravenci.js'

const COLS = 40 // široký svět – posouvá se
const STARE_COLS = 16 // starší uložení měla jen 16 sloupců
const POSUN = 12 // starý svět se vloží doprostřed nového
const ROWS = 12 // nebe a povrch (dvě spodní řady jsou tráva a hlína)
const HLOUBKA = 15 // řady pod zemí – dá se v nich kopat chodby
const STARA_HLOUBKA = 6 // první verze podzemí
const VSE = ROWS + HLOUBKA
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
const PODLE_ID = Object.fromEntries([...KOSTKY, { id: 'suche', nazev: 'Suché listí', barva: '#cf7a22', ton: 380 }].map(k => [k.id, k]))
// speciální věci se kupují za zlaťáky; cukr a mraveniště jsou zdarma, když žádné nemáš
const CENY = { cukr: 4, lucerna: 3, strasak: 4, mraveniste: 15 }
function cena (typ) {
  const pocet = mrizka.filter(k => k?.t === typ).length
  // mraveniště: první zdarma, každé další o 10 🪙 dráž
  if (typ === 'mraveniste') return pocet === 0 ? 0 : CENY.mraveniste + 10 * (pocet - 1)
  // cukr: zdarma jen když žádný není a není na něj – aby se hra nezasekla
  if (typ === 'cukr' && pocet === 0 && mince < CENY.cukr) return 0
  return CENY[typ] || 0
}
// ceny v paletě podle toho, co už stojí
function obnovCeny () {
  for (const el of document.querySelectorAll('.slot .cena')) {
    const c = cena(el.closest('.slot').dataset.id)
    el.textContent = c
    el.hidden = c === 0
  }
}
const VYLEPSITELNE = new Set(['drevo', 'kamen', 'cihla', 'sklo', 'strecha', 'lucerna'])
const NASTROJE = [
  { id: 'krumpac', ikona: '⛏️', nazev: 'Kopat chodbu' },
  { id: 'kladivo', ikona: '🔨', nazev: 'Opravit' },
  { id: 'kybl', ikona: '💧', nazev: 'Hasit' },
  { id: 'guma', ikona: '🧹', nazev: 'Zbourat' }
]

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
let den = { f: 0, noc: 0, mlha: 0 }
let duhaDo = 0
let dalsiMraz = 0
// když se 10 minut nehraje, království se vrátí úplně na začátek
const NECINNOST = 10 * 60 * 1000
let posledniDotyk = Date.now()
let novyDenZprava = false
let zobrazeniMravenci = -1
let mravenciEl

const idx = (r, c) => r * COLS + c
const KOPATELNE = new Set(['hlina', 'trava', 'pisek'])

function vychoziSvet () {
  mrizka = new Array(VSE * COLS).fill(null)
  const dej = (r, c, t) => { mrizka[idx(r, c)] = { t, z: false, p: true } }
  smazPrirodu()
  for (let c = 0; c < COLS; c++) { dej(ROWS - 1, c, 'hlina'); dej(ROWS - 2, c, 'trava') }
  for (let r = ROWS; r < VSE; r++) for (let c = 0; c < COLS; c++) dej(r, c, 'hlina')
  kamenyVZemi()
  // stromy
  for (const sc of [POSUN + 2, 33]) {
    novyStrom(sc)
    dej(ROWS - 3, sc, 'drevo'); dej(ROWS - 4, sc, 'drevo')
    for (const c of [sc - 1, sc, sc + 1]) { dej(ROWS - 5, c, 'listi'); dej(ROWS - 6, c, 'listi') }
    dej(ROWS - 7, sc, 'listi')
  }
  // kamínky
  dej(ROWS - 3, POSUN + 12, 'kamen'); dej(ROWS - 3, POSUN + 13, 'kamen'); dej(ROWS - 4, POSUN + 13, 'kamen')
  dej(ROWS - 3, 5, 'kamen'); dej(ROWS - 3, 6, 'kamen')
  dej(ROWS - 3, POSUN + 5, 'mraveniste')
  mrizka[idx(ROWS - 3, POSUN + 9)] = { t: 'cukr', z: false }
  zakladPodzemi()
  mince = 10
}

// 🪨 kameny v hlíně (krumpáčem se nevykopou) – hlouběji jich je víc
function kamenyVZemi () {
  for (let r = ROWS + 3; r < VSE; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = Math.sin(r * 12.9898 + c * 78.233) * 43758.5453
      const hsh = x - Math.floor(x)
      if (hsh < 0.03 + (r - ROWS) * 0.005 && mrizka[idx(r, c)]?.t === 'hlina') mrizka[idx(r, c)] = { t: 'kamen', z: false, p: true }
    }
  }
}

// 🕳️ malý základ podzemí na začátek: díra v zemi a nad ní mraveniště (do díry tak neprší),
// pod ní krátká šachta a malá chodbička. Hráč pak krumpáčem kope dál.
function zakladPodzemi () {
  const i = mrizka.findIndex((k, j) => k?.t === 'mraveniste' && j < (ROWS - 2) * COLS)
  if (i < 0) return
  const r = Math.floor(i / COLS); const nc = i % COLS
  // jen když mraveniště stojí na trávě; na stavbě si díru hráč vykope sám
  if (r !== ROWS - 3 || nc < 1 || nc > COLS - 2 || !['trava', 'hlina'].includes(mrizka[idx(ROWS - 2, nc)]?.t)) return
  const kopej = (rr, c) => { if (c >= 0 && c < COLS && rr < VSE && mrizka[idx(rr, c)]?.t !== 'kamen') mrizka[idx(rr, c)] = null }
  for (let rr = ROWS - 2; rr <= ROWS + 1; rr++) kopej(rr, nc) // díra a šachta
  for (const c of [nc - 2, nc - 1, nc + 1, nc + 2]) kopej(ROWS + 1, c) // chodbička
}

// 💧 vlhkost pod zemí: cukr v zemi vždycky časem zvlhne a rozmočí se – sklad cukru patří nahoru do domečku.
// Kámen, cihla nebo dřevo pod cukrem a lucerna u něj to jen zpomalí.
// Když prší do odkryté díry v zemi, vlhne všechno pod zemí třikrát rychleji – nad vchod patří domeček se střechou.
const SUCHA_PODLAHA = new Set(['kamen', 'cihla', 'drevo', 'zlato', 'sklo'])
let vlhkoHlaseno = 0
let dalsiKapka = 0
// díry v zemi (vchody do podzemí), do kterých prší – nic nad nimi není
function otevreneVchody () {
  const out = []
  for (let c = 0; c < COLS; c++) {
    if (mrizka[idx(ROWS - 2, c)] || mrizka[idx(ROWS - 1, c)]) continue
    if (nadNicNeni(idx(ROWS - 2, c))) out.push(c)
  }
  return out
}
function vlhkostPodZemi (t, dt) {
  const lucerna = (r, c) => { for (let rr = r - 2; rr <= r + 2; rr++) for (let cc = c - 2; cc <= c + 2; cc++) if (rr >= 0 && rr < VSE && cc >= 0 && cc < COLS && mrizka[idx(rr, cc)]?.t === 'lucerna') return true; return false }
  const prsi = bourkaTma(t) > 0.4
  const vchody = prsi ? otevreneVchody() : []
  if (vchody.length) {
    // kapky padají do díry
    if (t > dalsiKapka) {
      dalsiKapka = t + 60
      const c = vchody[Math.floor(Math.random() * vchody.length)]
      castice.push({ x: ox + (c + 0.2 + Math.random() * 0.6) * cell, y: oy + (ROWS - 2) * cell, vx: 0, vy: 160, g: 300, zivot: 0.6, max: 0.6, vel: Math.max(3, cell * 0.07), barva: '#8fd0ff' })
    }
    rada({ id: 'prsi-do-diry', text: 'Prší nám do díry v zemi! 🌧️ Pod zemí je teď mokro. Dej na díru mraveniště, nebo nad ni postav domeček se střechou – dovnitř pak nezateče.', zvyrazni: 'strecha', opakovat: 180 })
  }
  const dest = vchody.length ? 3 : 1
  for (let i = (ROWS - 1) * COLS; i < VSE * COLS; i++) {
    const k = mrizka[i]
    if (k?.t !== 'cukr') continue
    const r = Math.floor(i / COLS); const c = i % COLS
    const pod = r + 1 < VSE ? mrizka[idx(r + 1, c)] : { t: 'hlina' }
    const podlaha = pod && SUCHA_PODLAHA.has(pod.t)
    const sucho = lucerna(r, c)
    k.vlhky = true
    // hlouběji je vlhčeji; na hlíně se kostka rozmočí asi za 4–6 minut, na kameni a u lucerny později
    const hloubka = 1 + (r - ROWS + 1) * 0.12
    const ochrana = (podlaha ? 0.5 : 1) * (sucho ? 0.5 : 1)
    k.hp = (k.hp ?? 10) - dt * hloubka * dest * ochrana / (30 * pomaleji())
    if (Math.random() < dt * 0.6 * ochrana) castice.push({ x: ox + (c + 0.2 + Math.random() * 0.6) * cell, y: oy + (r + 0.1) * cell, vx: 0, vy: 10, g: 120, zivot: 0.7, max: 0.7, vel: Math.max(3, cell * 0.07), barva: '#8fd0ff' })
    if (t > vlhkoHlaseno) {
      vlhkoHlaseno = t + 90000
      rada({ id: 'vlhkost', text: 'Pod zemí je vlhko 💧 – cukr tam časem zplesniví a rozmočí se. Sklad cukru postav nahoře v domečku se střechou. Do země ať mravenci jen chodí a schovávají se.', zvyrazni: 'strecha', opakovat: 240 })
    }
    if (k.hp <= 0) {
      mrizka[i] = null
      prach(ox + (c + 0.5) * cell, oy + (r + 0.5) * cell, '#cfe8ff', 12)
      zprava = { t, text: '💧 Vlhkost rozmočila cukr! Cukr skladuj nahoře v domečku.' }
      zvuk('neuspech')
      zmena()
    }
  }
}

function nacti () {
  try {
    const d = JSON.parse(localStorage.getItem(KLIC))
    const stary = !d?.cas || Date.now() - d.cas > NECINNOST
    if (stary && d) novyDenZprava = true
    if (d && !stary && Array.isArray(d.m) && d.m.length === ROWS * STARE_COLS) {
      // starý úzký svět → doprostřed širokého, po stranách přírodní louka
      const m = new Array(ROWS * COLS).fill(0)
      for (let c = 0; c < COLS; c++) { m[(ROWS - 1) * COLS + c] = 'hlina~'; m[(ROWS - 2) * COLS + c] = 'trava~' }
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < STARE_COLS; c++) m[r * COLS + c + POSUN] = d.m[r * STARE_COLS + c]
      d.m = m
      nactiPrirodu(d.priroda); posunStromy(POSUN); d.priroda = undefined
    }
    if (d && !stary && Array.isArray(d.m) && d.m.length === ROWS * COLS) {
      d.m = d.m.concat(new Array(HLOUBKA * COLS).fill('hlina~')) // dřív bez podzemí
      d.zaklad = true
    } else if (d && !stary && Array.isArray(d.m) && d.m.length === (ROWS + STARA_HLOUBKA) * COLS) {
      // první podzemí mělo velkou síť chodeb – zasypat a začít malou dírou
      d.m = d.m.slice(0, ROWS * COLS)
      for (let c = 0; c < COLS; c++) {
        if (!d.m[(ROWS - 1) * COLS + c]) d.m[(ROWS - 1) * COLS + c] = 'hlina~'
        if (!d.m[(ROWS - 2) * COLS + c]) d.m[(ROWS - 2) * COLS + c] = 'trava~'
      }
      d.m = d.m.concat(new Array(HLOUBKA * COLS).fill('hlina~'))
      d.zaklad = true
    }
    if (d && !stary && Array.isArray(d.m) && d.m.length === VSE * COLS) {
      mrizka = d.m.map(v => {
        if (!v) return null
        let t = v; let z = false; let p = false
        while (t.endsWith('!') || t.endsWith('~')) { if (t.endsWith('!')) z = true; else p = true; t = t.slice(0, -1) }
        return PODLE_ID[t] ? { t, z, p } : null
      })
      if (d.priroda) nactiPrirodu(d.priroda)
      if (d.zaklad) { kamenyVZemi(); zakladPodzemi() }
      dohnatCas({ mrizka, ROWS, COLS, VSE }, Date.now() - d.cas)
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

const kodKostky = k => (k && !k.rezervace) ? k.t + (k.z ? '!' : '') + (k.p ? '~' : '') : 0
let casUlozeni = null
function uloz () {
  clearTimeout(casUlozeni)
  casUlozeni = setTimeout(() => {
    try {
      localStorage.setItem(KLIC, JSON.stringify({
        m: mrizka.map(kodKostky),
        mince,
        mravenci: true,
        priroda: ulozPrirodu(),
        cas: Date.now()
      }))
    } catch {}
  }, 300)
}

// ---------- Rozložení ----------
let canvas, ctx, paletaEl, minceEl
let w = 0, h = 0, cell = 32, ox = 0, oy = 0
let mraky = [], ptaci = []

// ---------- 🗺️ Kamera: svět je širší než obrazovka, dá se přiblížit a oddálit ----------
let kamera = null
let cilKamera = 0
let kameraY = 0 // o kolik je svět posunutý nahoru (pod zem)
let zaklad = 32 // velikost kostky bez přiblížení
let zoom = 1
let nahoreY = 0, doleY = 0 // volné místo mezi horní lištou a paletou
const ZOOM_MAX = 2.5
function mezeKamery (k) {
  const max = COLS * cell - w
  return max <= 0 ? max / 2 : Math.max(0, Math.min(max, k))
}
function nastavKameru (k, hned = false) {
  cilKamera = mezeKamery(k)
  if (hned || kamera === null) kamera = cilKamera
  ox = Math.round(-kamera)
}
function nastavKameruY (k) {
  const vys = VSE * cell; const okno = doleY - nahoreY
  // menší svět než okno: sedí dole nad paletou
  kameraY = vys <= okno ? vys - okno : Math.max(0, Math.min(vys - okno, k))
  oy = Math.round(nahoreY - kameraY)
}
const nejmensiCell = () => Math.min(zaklad, Math.max(12, w / COLS))
// přiblížení kolem bodu na obrazovce (sx, sy) – to, co je pod prsty, zůstane pod prsty
function priblizKolem (novyCell, sx, sy, wx = (sx - ox) / cell, wy = (sy - oy) / cell) {
  cell = Math.round(Math.max(nejmensiCell(), Math.min(zaklad * ZOOM_MAX, novyCell)))
  zoom = cell / zaklad
  nastavKameru(wx * cell - sx, true)
  nastavKameruY(wy * cell - (sy - nahoreY))
}
function centrujNaMraveniste (hned = false) {
  const i = mrizka.findIndex(k => k?.t === 'mraveniste')
  const c = i >= 0 ? (i % COLS) + 0.5 : COLS / 2
  nastavKameru(c * cell - w / 2, hned)
}
function pohniKamerou (dt) {
  if (kamera === null) return
  cilKamera = mezeKamery(cilKamera)
  kamera += (cilKamera - kamera) * Math.min(1, dt * 8)
  if (Math.abs(cilKamera - kamera) < 0.5) kamera = cilKamera
  ox = Math.round(-kamera)
  const max = COLS * cell - w
  document.getElementById('vlevo')?.classList.toggle('skryt', kamera <= 1 || max <= 0)
  document.getElementById('vpravo')?.classList.toggle('skryt', kamera >= max - 1 || max <= 0)
}

function prizpusob () {
  const dpr = window.devicePixelRatio || 1
  w = window.innerWidth
  h = window.innerHeight
  canvas.width = Math.round(w * dpr)
  canvas.height = Math.round(h * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  nahoreY = document.querySelector('.hra-horni').getBoundingClientRect().bottom + 10
  doleY = paletaEl.getBoundingClientRect().top - 10
  const prvni = kamera === null
  const stredX = prvni ? 0 : (kamera + w / 2) / cell // sloupec uprostřed obrazovky
  const stredY = prvni ? 0 : (kameraY + (doleY - nahoreY) / 2) / cell
  // bez přiblížení je vidět celé nebe a kousek podzemí
  zaklad = Math.max(12, Math.floor(Math.min(w / 10, (doleY - nahoreY) / (ROWS + 2.6))))
  cell = Math.round(Math.max(nejmensiCell(), Math.min(zaklad * ZOOM_MAX, zaklad * zoom)))
  if (prvni) { nastavKameruY(0); centrujNaMraveniste(true) } else {
    nastavKameru(stredX * cell - w / 2, true)
    nastavKameruY(stredY * cell - (doleY - nahoreY) / 2)
  }
  if (!mraky.length) {
    for (let i = 0; i < 5; i++) mraky.push({ x: Math.random() * w, y: 0.12 + Math.random() * 0.18, s: 0.6 + Math.random() * 0.7, v: 6 + Math.random() * 14 })
    for (let i = 0; i < 3; i++) ptaci.push({ x: Math.random() * w, y: 0.15 + Math.random() * 0.12, v: 30 + Math.random() * 25, f: Math.random() * 6 })
  }
}

// ---------- Pomocné kreslení ----------
function mix (a, b, t) {
  // umí #rrggbb i rgb(...), aby šlo míchání vnořovat
  const ch = s => s[0] === '#' ? [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)] : s.match(/\d+/g).map(Number)
  const [r1, g1, b1] = ch(a); const [r2, g2, b2] = ch(b)
  return `rgb(${Math.round(r1 + (r2 - r1) * t)},${Math.round(g1 + (g2 - g1) * t)},${Math.round(b1 + (b2 - b1) * t)})`
}
const easeOutBack = p => { const c1 = 1.70158; const c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2) }

function bourkaTma (t) {
  if (!bourka) return 0
  const p = (t - bourka.start) / bourka.dur
  return Math.max(0, Math.min(1, p / 0.15, (1 - p) / 0.2)) * (bourka.dest ? 0.7 : 1)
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
  if (r >= ROWS - 1) return true // pod zemí neprší
  for (let rr = r - 1; rr >= 0; rr--) {
    const k = mrizka[idx(rr, c)]
    if (k && k.t !== 'mraveniste') return true
  }
  return false
}

const MATERIAL_ZEM = new Set(['hlina', 'trava'])
const nepruhledne = k => k && k.t !== 'sklo' && k.t !== 'lucerna' && k.t !== 'mraveniste' && k.t !== 'strasak'

const vzory = new Map()
function vzorListi (typ, i) {
  const v = (i * 2654435761 >>> 0) % 3
  const klic = typ + v + ':' + cell + ':' + ox + ':' + oy
  if (!vzory.has(klic)) {
    if (vzory.size > 40) vzory.clear()
    const vz = ctx.createPattern(textura(typ, v), 'repeat')
    try { vz.setTransform(new DOMMatrix().translate(ox, oy).scale(cell / 32)) } catch {}
    vzory.set(klic, vz)
  }
  return vzory.get(klic)
}

// ---------- Hlavní kreslení ----------
function kresli (t) {
  const tma = bourkaTma(t)
  ctx.imageSmoothingEnabled = false

  // krajina kolem Skorkova: nebe, den a noc, kopce s kostelem, Jizera, borovice, mlha, duha
  den = denniCas(t)
  const ob = obdobi()
  const zem = oy + (ROWS - 2) * cell
  const duha = duhaDo > t ? Math.min(1, (duhaDo - t) / 3000, (t - (duhaDo - 15000)) / 1500) : 0
  kresliKrajinu(ctx, { w, h, cell, zem, t, tma, noc: den.noc, mlha: den.mlha, obdobi: ob, duha, den })

  // mraky
  const barvaMraku = mix(mix('#ffffff', '#a3abb8', tma), '#56607c', den.noc * 0.6)
  for (const m of mraky) kresliMrak(m.x, m.y * h, m.s * Math.max(0.8, cell / 40), barvaMraku)

  // ptáci
  if (tma < 0.4 && den.noc < 0.3) {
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
  const travaNahore = [] // [x, y] horních hran trávy pro stébla
  for (let c = odC; c < doC; c++) {
    const x = ox + c * cell
    if (c < 0 || c >= COLS) {
      ctx.drawImage(textura('trava', c * 7), x, oy + (ROWS - 2) * cell, cell, cell)
      ctx.drawImage(textura('hlina', c * 5), x, oy + (ROWS - 1) * cell, cell, cell)
      travaNahore.push([x, oy + (ROWS - 2) * cell, c, true])
    }
    // pod světem (a po stranách i podzemí) jen ozdobná hlína
    const odY = c < 0 || c >= COLS ? oy + ROWS * cell : oy + VSE * cell
    for (let y = odY, n = 0; y < h; y += cell, n++) ctx.drawImage(textura('hlina', c * 3 + n), x, y, cell, cell)
  }

  // 🕳️ vykopané chodby a díry v zemi – tmavá hlína uvnitř
  for (let r = ROWS - 2; r < VSE; r++) {
    const y = oy + r * cell
    if (y > h || y + cell < 0) continue
    for (let c = Math.max(0, odC); c < Math.min(COLS, doC); c++) {
      if (mrizka[idx(r, c)]) continue
      const x = ox + c * cell
      ctx.fillStyle = '#3a2414'
      ctx.fillRect(x, y, cell + 0.5, cell + 0.5)
      // stín u stěn chodby
      const st = cell * 0.18
      ctx.fillStyle = 'rgba(0,0,0,.28)'
      if (r > 0 && mrizka[idx(r - 1, c)]) ctx.fillRect(x, y, cell, st)
      if (c > 0 && mrizka[idx(r, c - 1)]) ctx.fillRect(x, y, st, cell)
      if (c < COLS - 1 && mrizka[idx(r, c + 1)]) ctx.fillRect(x + cell - st, y, st, cell)
      // pár kamínků a kořínků, ať chodba žije
      const hsh = ((r * 131 + c * 31) * 2654435761 >>> 0) / 4294967295
      ctx.fillStyle = 'rgba(120,80,45,.55)'
      ctx.beginPath(); ctx.arc(x + cell * (0.2 + hsh * 0.6), y + cell * 0.82, cell * 0.06, 0, Math.PI * 2); ctx.fill()
    }
  }

  // zaoblení volných rohů (nic nad/vedle) – kostky nejsou tak hranaté
  const R = cell * 0.2
  const rohy = (r, c) => {
    const nad = r > 0 && mrizka[idx(r - 1, c)]; const pod = r < VSE - 1 && mrizka[idx(r + 1, c)]
    const l = c > 0 && mrizka[idx(r, c - 1)]; const p = c < COLS - 1 && mrizka[idx(r, c + 1)]
    return [!nad && !l ? R : 0, !nad && !p ? R : 0, !pod && !p ? R : 0, !pod && !l ? R : 0]
  }
  const zaobli = (x, y, s, rr) => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, s, s, rr); else ctx.rect(x, y, s, s) }
  const LISTY = new Set(['listi', 'suche'])
  const VEKTOR = new Set(['mraveniste', 'strasak'])

  // stíny kostek na pozadí (hloubka)
  ctx.fillStyle = 'rgba(10,20,40,.16)'
  const sv = Math.max(2, cell * 0.08)
  for (let i = 0; i < ROWS * COLS; i++) {
    const k = mrizka[i]
    if (!k || k.t === 'sklo' || VEKTOR.has(k.t) || LISTY.has(k.t) || (k.t === 'drevo' && k.p)) continue
    const r = Math.floor(i / COLS); const c = i % COLS
    zaobli(ox + c * cell + sv, oy + r * cell + sv, cell, rohy(r, c)); ctx.fill()
  }

  // kostky
  const lucerny = []
  const kladiva = []
  const listi = []
  const vektory = []
  for (let r = 0; r < VSE; r++) {
    if (oy + r * cell > h || oy + (r + 1) * cell < 0) continue
    for (let c = Math.max(0, odC); c < Math.min(COLS, doC); c++) {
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
      if (k.z) {
        const d = k.zDoba || 0
        kladiva.push([x + s / 2, y, d > 35])
      }
      if (LISTY.has(k.t)) { listi.push({ i, k, x, y, s }); continue }
      if (VEKTOR.has(k.t)) { vektory.push({ i, k, x, y, s }); continue }
      // tráva pod jinou kostkou zhnědne na hlínu
      let typ = k.t
      if (typ === 'trava' && r > 0 && nepruhledne(mrizka[idx(r - 1, c)])) typ = 'hlina'
      if (typ === 'trava' && s === cell) travaNahore.push([x, y, i])
      if (k.t === 'drevo' && k.p) {
        // kmen stromu: užší, s kůrou a kořeny u země
        const sir = s * 0.6; const kx = x + (s - sir) / 2
        const dole = r < ROWS - 1 && mrizka[idx(r + 1, c)] && !(mrizka[idx(r + 1, c)].t === 'drevo' && mrizka[idx(r + 1, c)].p)
        ctx.save(); ctx.beginPath()
        if (dole) { ctx.moveTo(kx, y); ctx.lineTo(kx + sir, y); ctx.lineTo(kx + sir, y + s * 0.7); ctx.quadraticCurveTo(kx + sir + s * 0.12, y + s * 0.95, kx + sir + s * 0.2, y + s); ctx.lineTo(kx - s * 0.2, y + s); ctx.quadraticCurveTo(kx - s * 0.12, y + s * 0.95, kx, y + s * 0.7); ctx.closePath() } else ctx.rect(kx, y, sir, s)
        ctx.clip()
        ctx.drawImage(textura('kmen', i), x - s * 0.2, y, s * 1.4, s)
        ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(kx + sir * 0.75, y, sir * 0.25, s)
        ctx.restore()
        if (k.z) ctx.drawImage(praskliny((k.zDoba || 0) < 15 ? 0 : (k.zDoba || 0) < 30 ? 1 : 2), x, y, s, s)
        continue
      }
      const rr = s === cell && k.t !== 'sklo' ? rohy(r, c) : [0, 0, 0, 0]
      const zaobleno = rr.some(v => v)
      if (zaobleno) { ctx.save(); zaobli(x, y, s, rr); ctx.clip() }
      ctx.drawImage(textura(typ, (i * 2654435761) >>> 0), x, y, s, s)
      // světlo a stín na hranách: světlá horní hrana pod širým nebem, tmavší hrany do prázdna
      if (s === cell && k.t !== 'sklo') {
        const lem = Math.max(1.5, cell * 0.05)
        const nad = r > 0 ? mrizka[idx(r - 1, c)] : null
        // stejný materiál vedle sebe splyne, jiný materiál dostane jemný přechod
        const jiny = b => b && b.t !== k.t && !(MATERIAL_ZEM.has(b.t) && MATERIAL_ZEM.has(k.t))
        if (!nad || nad.t === 'sklo') { ctx.fillStyle = 'rgba(255,255,240,.22)'; ctx.fillRect(x, y, s, lem) } else if (jiny(nad)) { ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.fillRect(x, y, s, lem * 1.4) }
        if (c > 0 && !mrizka[idx(r, c - 1)]) { ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fillRect(x, y, lem, s) }
        if (c < COLS - 1 && !mrizka[idx(r, c + 1)]) { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x + s - lem, y, lem, s) }
        if (r < VSE - 1 && !mrizka[idx(r + 1, c)]) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x, y + s - lem, s, lem) }
      }
      if (k.z) {
        const d = k.zDoba || 0
        ctx.drawImage(praskliny(d < 15 ? 0 : d < 30 ? 1 : 2), x, y, s, s)
        if (d > 35) { ctx.fillStyle = `rgba(120,0,0,${0.12 + 0.1 * Math.sin(t / 150)})`; ctx.fillRect(x, y, s, s) }
      }
      if (zaobleno) ctx.restore()
      // vlhký cukr – modravé mokré skvrny
      if (k.t === 'cukr' && k.vlhky) {
        ctx.fillStyle = `rgba(90,160,230,${0.18 + 0.5 * (1 - Math.max(0, k.hp ?? 10) / 10)})`
        ctx.fillRect(x, y + s * 0.45, s, s * 0.55)
        ctx.fillStyle = 'rgba(120,190,255,.8)'
        for (const q of [0.25, 0.6, 0.8]) { ctx.beginPath(); ctx.arc(x + s * q, y + s * (0.6 + 0.15 * Math.sin(q * 9)), s * 0.05, 0, Math.PI * 2); ctx.fill() }
      }
      const lvl = VYLEPSITELNE.has(k.t) ? uroven(k.t) : 1
      if (lvl >= 2 && s === cell && !(k.t === 'drevo' && k.p)) {
        const lesk = ctx.createLinearGradient(x, y, x + s, y + s)
        lesk.addColorStop(0, 'rgba(255,255,255,.22)'); lesk.addColorStop(0.45, 'rgba(255,255,255,0)'); lesk.addColorStop(1, 'rgba(0,0,0,.12)')
        ctx.fillStyle = lesk; ctx.fillRect(x, y, s, s)
        if (lvl >= 3) {
          const d = s * 0.22; const tl = Math.max(2, s * 0.06)
          ctx.fillStyle = '#3c3f44'
          for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + s, y, -1, 1], [x, y + s, 1, -1], [x + s, y + s, -1, -1]]) {
            ctx.fillRect(sx > 0 ? cx : cx - d, sy > 0 ? cy : cy - tl, d, tl)
            ctx.fillRect(sx > 0 ? cx : cx - tl, sy > 0 ? cy : cy - d, tl, d)
          }
          ctx.fillStyle = '#c9ccd1'
          for (const [cx, cy] of [[x + s * 0.11, y + s * 0.11], [x + s * 0.89, y + s * 0.11], [x + s * 0.11, y + s * 0.89], [x + s * 0.89, y + s * 0.89]]) { ctx.beginPath(); ctx.arc(cx, cy, Math.max(1.2, s * 0.03), 0, Math.PI * 2); ctx.fill() }
        }
      }
      if (k.t === 'lucerna') lucerny.push([x + s / 2, y + s / 2, lvl])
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

  // 🌱 stébla trávy na horních hranách – vlní se ve větru
  ctx.lineCap = 'round'
  const BARVY_TRAVY = [['#3f8f2a', '#6cc94a', '#a8e872'], ['#2f7d22', '#4caf3a', '#7ccf55'], ['#7a7a2a', '#a8973a', '#c9a84a'], null][ob]
  for (const [x, y, sid] of (BARVY_TRAVY ? travaNahore : [])) {
    for (let n = 0; n < 6; n++) {
      const hsh = ((sid * 31 + n * 17) * 2654435761 >>> 0) / 4294967295
      const bx = x + cell * (0.08 + n * 0.16 + hsh * 0.06)
      const vys = cell * (0.1 + hsh * 0.14)
      const kyv = Math.sin(t / 650 + bx * 0.05) * cell * 0.05
      ctx.strokeStyle = BARVY_TRAVY[n % 3]
      ctx.lineWidth = Math.max(1.2, cell * 0.035)
      ctx.beginPath(); ctx.moveTo(bx, y + cell * 0.08); ctx.quadraticCurveTo(bx + kyv * 0.4, y - vys * 0.4, bx + kyv, y - vys); ctx.stroke()
    }
  }
  ctx.lineCap = 'butt'

  // 🌳 oblé koruny stromů – chomáče listí, které do sebe splývají
  if (listi.length) {
    const chomace = ({ i, x, y, s }) => {
      const sc = s / cell
      const cx = x + s / 2 + Math.sin(t / 1300 + i) * cell * 0.02; const cy = y + s / 2
      const hsh = n => (((i * 7 + n) * 2654435761) >>> 0) / 4294967295
      return [[0, 0, 0.6], [-0.3 + hsh(1) * 0.1, -0.22, 0.42], [0.28, -0.2 + hsh(2) * 0.1, 0.4], [0.06, 0.26, 0.42], [-0.26, 0.18, 0.34]]
        .map(([dx, dy, rr]) => [cx + dx * cell * sc, cy + dy * cell * sc, rr * cell * sc])
    }
    const obrysy = listi.map(chomace)
    // tmavý obrys celé koruny
    for (let n = 0; n < listi.length; n++) {
      ctx.fillStyle = listi[n].k.t === 'suche' ? '#4a2208' : '#123a10'
      ctx.beginPath(); for (const [x, y, rr] of obrysy[n]) { ctx.moveTo(x + rr + cell * 0.05, y); ctx.arc(x, y, rr + cell * 0.05, 0, Math.PI * 2) } ctx.fill()
    }
    // listí s texturou
    for (let n = 0; n < listi.length; n++) {
      const { i, k } = listi[n]
      const vzor = vzorListi(ob === 2 && k.t === 'listi' ? 'suche' : k.t, i)
      ctx.fillStyle = vzor
      ctx.beginPath(); for (const [x, y, rr] of obrysy[n]) { ctx.moveTo(x + rr, y); ctx.arc(x, y, rr, 0, Math.PI * 2) } ctx.fill()
    }
    // světlo shora zleva na každém chomáči
    for (let n = 0; n < listi.length; n++) {
      for (const [x, y, rr] of obrysy[n]) {
        const g = ctx.createRadialGradient(x - rr * 0.35, y - rr * 0.4, rr * 0.1, x, y, rr)
        g.addColorStop(0, 'rgba(255,255,200,.2)'); g.addColorStop(0.7, 'rgba(255,255,200,0)'); g.addColorStop(1, 'rgba(0,30,0,.08)')
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill()
      }
      const { k, x, y, s, i } = listi[n]
      if (ob === 0 && k.t === 'listi') {
        // jarní květy
        for (let q = 0; q < 5; q++) {
          const hq = (((i * 13 + q * 7) * 2654435761) >>> 0) / 4294967295
          const fx = x + s * (0.15 + ((hq * 7) % 1) * 0.7); const fy = y + s * (0.15 + hq * 0.7)
          ctx.fillStyle = q % 2 ? '#ffd1e0' : '#ffffff'
          for (let pp = 0; pp < 5; pp++) { const u = pp * 1.2566; ctx.beginPath(); ctx.arc(fx + Math.cos(u) * s * 0.035, fy + Math.sin(u) * s * 0.035, s * 0.03, 0, Math.PI * 2); ctx.fill() }
          ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(fx, fy, s * 0.018, 0, Math.PI * 2); ctx.fill()
        }
      }
      if (k.z) ctx.drawImage(praskliny((k.zDoba || 0) < 15 ? 0 : (k.zDoba || 0) < 30 ? 1 : 2), x, y, s, s)
    }
  }

  // ❄️ v zimě sníh na všem, co je pod širým nebem
  if (ob === 3) {
    ctx.fillStyle = '#f7fbff'
    const cepice = (x, y, sirka, i) => {
      ctx.beginPath()
      ctx.moveTo(x - cell * 0.04, y + cell * 0.06)
      for (let q = 0; q <= 4; q++) ctx.lineTo(x + sirka * q / 4, y - cell * (0.06 + 0.04 * Math.sin(i * 3 + q * 1.7)))
      ctx.lineTo(x + sirka + cell * 0.04, y + cell * 0.06)
      ctx.closePath(); ctx.fill()
    }
    for (let i = 0; i < ROWS * COLS; i++) {
      const k = mrizka[i]
      if (!k || k.t === 'strasak') continue
      const r = Math.floor(i / COLS); const c = i % COLS
      if (r > 0 && mrizka[idx(r - 1, c)]) continue
      const y = oy + r * cell + (k.t === 'mraveniste' ? cell * 0.2 : LISTY.has(k.t) ? -cell * 0.08 : 0)
      cepice(ox + c * cell + (k.t === 'mraveniste' ? cell * 0.15 : 0), y, cell * (k.t === 'mraveniste' ? 0.7 : 1), i)
    }
    for (const [x, y, sid, venku] of travaNahore) if (venku) cepice(x, y, cell, sid)
  }

  // 🐜 mraveniště a 🧑‍🌾 strašák – kreslené, ne kostičkové
  for (const { i, k, x, y, s } of vektory) {
    ctx.save()
    ctx.translate(x + s / 2, y + s)
    if (k.t === 'mraveniste') P.mraveniste(ctx, s, { seed: i, t })
    else P.strasak(ctx, s, { t })
    ctx.restore()
    if (k.z) ctx.drawImage(praskliny(1), x, y, s, s)
  }

  // padající kusy a žížaly
  kresliPady()
  kresliPrirodu(ctx, svet(), t)

  // ⬇️ pod zemí je šero – čím hlouběji, tím tmavěji
  const zemY = oy + ROWS * cell
  if (zemY < h) {
    const g = ctx.createLinearGradient(0, zemY, 0, oy + VSE * cell)
    g.addColorStop(0, 'rgba(20,10,0,.1)'); g.addColorStop(1, 'rgba(20,10,0,.55)')
    ctx.fillStyle = g
    ctx.fillRect(0, zemY, w, h - zemY)
  }

  // bouřkové a noční ztmavení
  if (tma > 0) {
    ctx.fillStyle = `rgba(15,20,40,${tma * 0.35})`
    ctx.fillRect(0, 0, w, h)
  }
  if (den.noc > 0) {
    ctx.fillStyle = `rgba(6,12,38,${den.noc * 0.42})`
    ctx.fillRect(0, 0, w, h)
  }

  // záře luceren
  if (lucerny.length) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    for (const [x, y, lvl] of lucerny) {
      const rr = cell * (1.8 + (lvl - 1) * 0.7 + 0.08 * Math.sin(t / 180 + x))
      const g = ctx.createRadialGradient(x, y, 0, x, y, rr)
      g.addColorStop(0, `rgba(255,200,80,${0.35 + Math.max(tma * 0.3, den.noc * 0.4)})`)
      g.addColorStop(1, 'rgba(255,200,80,0)')
      ctx.fillStyle = g
      ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2)
    }
    ctx.restore()
  }

  // světlušky v letní noci a lístky / sníh ročních období
  if (kresliSvetlusky(ctx, { w, h, noc: den.noc, obdobi: ob, t })) objevit('svetluska')
  kresliObdobi(ctx, { cell })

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
  for (const [x, y, brzy] of kladiva) {
    const bob = Math.sin(t / 220 + x) * cell * 0.1
    const ky = Math.max(cell * 0.45, y - cell * 0.45 + bob)
    const kr = Math.max(13, cell * 0.42)
    ctx.beginPath()
    ctx.arc(x, ky, kr, 0, Math.PI * 2)
    ctx.fillStyle = brzy ? 'rgba(255,225,225,.95)' : 'rgba(255,255,255,.92)'
    ctx.fill()
    ctx.lineWidth = brzy ? 3 : 2
    ctx.strokeStyle = brzy ? '#e53935' : '#ffb938'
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
      ctx.beginPath(); ctx.arc(p.x, p.y, p.vel * (0.35 + 0.25 * a), 0, Math.PI * 2); ctx.fill()
    }
  }
  ctx.globalAlpha = 1

  // mravenci (nad kostkami, ať jsou vidět i za bouřky)
  kresliMravence(ctx, svet(), t)
  kresliPtaka(ctx, svet(), t)
  kresliKrtka(ctx, svet(), t)

  // ⚠️ šipky k nebezpečí mimo obrazovku
  indikatory = []
  const hrozby = [[ptakPoloha(), '🐦'], [krtekPoloha(), '🕳️'], [skudcePoloha(), { mys: '🐭', datel: '🐦', slimak: '🐌', pavouk: '🕷️', termiti: '🪲' }[aktivniSkudce()] || '🔥']]
  for (const [sl, ikona] of hrozby) {
    if (sl === null || sl === undefined) continue
    const x = ox + sl * cell
    if (x > -cell * 0.3 && x < w + cell * 0.3) continue
    const vlevo = x < 0
    const ix = vlevo ? 34 : w - 34; const iy = h * 0.42 + indikatory.length * 64
    const puls = 1 + 0.08 * Math.sin(t / 150)
    ctx.save(); ctx.translate(ix, iy); ctx.scale(puls, puls)
    ctx.fillStyle = 'rgba(229,57,53,.9)'
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.moveTo(vlevo ? -34 : 34, 0); ctx.lineTo(vlevo ? -20 : 20, -12); ctx.lineTo(vlevo ? -20 : 20, 12); ctx.closePath(); ctx.fill()
    ctx.font = '26px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText(ikona, 0, 2)
    ctx.restore()
    indikatory.push({ x: ix, y: iy, sl })
  }

  // velká zpráva uprostřed
  let hlaska = null
  if (zprava && t - zprava.t < 3500) hlaska = zprava.text
  else if (ptakVaruje()) hlaska = '🐦 Pozor, žluna! Schovej mravence!'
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
    const y = Math.max(nahoreY + vel, oy + cell * 1.2) + Math.sin(t / 300) * 4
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
    const by = doleY - 40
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
    const y = Math.max(nahoreY + 40, oy + cell * 2) + Math.sin(t / 300) * 6
    ctx.strokeText('Vyber kostku dole a ťukej ✨', w / 2, y)
    ctx.fillText('Vyber kostku dole a ťukej ✨', w / 2, y)
  }
}

// ---------- Svět pro mravence ----------
function svet () {
  return {
    mrizka, COLS, ROWS, VSE, cell, ox, oy,
    bourka: !!bourka && bourkaTma(performance.now()) > 0.3,
    odmena: (fx, fy, text, bezMince = false) => {
      if (!bezMince) mince++
      if (text) textCastice(ox + fx * cell, oy + fy * cell, text)
      if (text && text.includes('🍬')) ukol('cukr')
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
      if (/^🛡️ (Mravenec se schoval|Všichni schovaní)/u.test(text)) ukol('zluna')
      if (/^🛡️|^🔨/u.test(text)) ukol('obrana')
      if (/^🔥 Mravenci v teple/u.test(text)) ukol('teplo')
      if (/^🛡️|^🔨|^🔥 Mravenci v teple|^🌧️/u.test(text)) zvuk('uspech')
      else if (/^😢|^🐭 Myšice ukradla|^🕳️ Krtek rozhrabal|^🪲 Kůrovec sežral|^🐦 Strakapoud ničil|^🌊 Voda vzala|^🥶/u.test(text)) zvuk('neuspech')
    },
    prachG: (fx, fy, barva, n) => prach(ox + fx * cell, oy + fy * cell, barva, n),
    kour: (fx, fy, n = 1) => {
      for (let k = 0; k < n; k++) castice.push({ x: ox + fx * cell + (Math.random() - 0.5) * cell * 0.5, y: oy + fy * cell, vx: (Math.random() - 0.5) * 20, vy: -30 - Math.random() * 30, g: -10, zivot: 1.2, max: 1.2, vel: Math.max(4, cell * 0.16), barva: 'rgba(110,110,110,.55)' })
    },
    blesk: (fx, fy) => bleskNa(ox + fx * cell, oy + fy * cell),
    jeSit, jeVoda, w, h,
    udalost: typ => ukol(typ),
    obdobi: obdobi(),
    noc: den.noc,
    barva: typ => PODLE_ID[typ]?.barva || '#888',
    maMravence: i => vsichniMravenci().some(m => m.domov === i),
    prsi: bourkaTma(performance.now()) > 0.4,
    // když se nehraje, příroda zrychlí (po 2 minutách bez dotyku 4×)
    zrychleni: Date.now() - posledniDotyk > (klidny() ? 240000 : 120000) ? 4 : 1,
    list: (fx, fy) => castice.push({ x: ox + fx * cell, y: oy + fy * cell, vx: (Math.random() - 0.5) * 60, vy: 20, g: 40, zivot: 1.6, max: 1.6, vel: Math.max(4, cell * 0.14), barva: '#d98a2b' }),
    roztrhniSit: (i, fx, fy) => roztrhniSit(svet(), i, fx, fy),
    padaMraveniste: i => padajici.some(p => p.bunky.some(b => b.k.t === 'mraveniste' && idx(b.r, b.c) === i)),
    zmena,
    zvuk
  }
}

function otevriDilnuHry () {
  otevriDilnu({
    mince: () => mince,
    utrat: c => { if (mince < c) return false; mince -= c; zvuk('uspech'); zmena(); return true },
    kresliKostku: (id, g) => { g.imageSmoothingEnabled = false; g.drawImage(textura(id), 0, 0, 64, 64) },
    zmenaRezimu: () => { zvuk('klik') }
  })
}

// 🐜 rady mravence Fandy – co dělat a čím
let dalsiRada = 0
let dalsiPovoden = 0
let bezCukru = 0
const TIP_UROVNE = [
  ['Úroveň 1 – Zahrádka ve Skorkově 🌱: postarej se o mraveniště. Polož 🍬 cukr kousek od něj, ať se vylíhne 5 mravenců.', 'cukr'],
  ['Úroveň 2 – Louka u Podbrah 🌼: potřebujeme zásoby! Nos nám cukr a postav k němu cestu – vylezeme jen o jednu kostku.', 'cukr'],
  ['Úroveň 3 – Borový les u Otradovic 🌲: přijde bouřka! Postav domek se střechou, ať se aspoň 3 z nás schovají v suchu.', 'strecha'],
  ['Úroveň 4 – Břeh Jizery 🌊: Jizera se rozvodní! Postav na krajích hráz z kamene, ať voda nezaplaví mraveniště.', 'kamen'],
  ['Úroveň 5 – Skorkovská alej 🌳: žluny číhají na cestě. Postav nad cestu ke cukru stříšky.', 'strecha'],
  ['Úroveň 6 – Lesní bouřka ⛈️: bouřky přijdou častěji. Všichni mravenci musí být v suchu – střechu nad mraveniště i nad cestu!', 'strecha'],
  ['Úroveň 7 – Zima ve Skorkově ❄️: nos zásoby a postav domek s 🏮 lucernou, ať nezmrzneme.', 'lucerna'],
  ['Úroveň 8 – Jarní probuzení 🌸: vybuduj celé království – 12 mravenců a ochrana před škůdci!', 'cukr']
]
function rady (t) {
  if (t < dalsiRada || document.querySelector('.uvod-okno')) return
  dalsiRada = t + 1000
  hlidejCukr(t)
  const ob = obdobi()
  if (t > 2500) rada({ id: 'uvod', text: 'Ahoj Slavčyku! Já jsem mravenec Fanda 🐜. Polož kousek od mraveniště 🍬 cukr – my ho odneseme domů a ty dostaneš 🪙.', zvyrazni: 'cukr' })
  if (t > 9000) rada({ id: 'priblizeni', text: 'Dvěma prsty svět posouváš 🗺️. Roztáhni prsty – přiblížíš, stáhni – oddálíš. Když se něco děje mimo obrazovku, ukáže se červená šipka.' })
  if (t > 25000) rada({ id: 'podzemi', text: 'Pod mraveništěm je díra do země! ⛏️ Krumpáčem kopej chodby a komůrky – až 15 kostek hluboko. Pod zemí nás žluna, déšť ani mráz nenajdou.', zvyrazni: 'krumpac' })
  const ui = urovenIdx()
  if (t > 4000) rada({ id: `uroven-${rok()}-${ui}`, text: TIP_UROVNE[ui][0], zvyrazni: TIP_UROVNE[ui][1] })
  // stavový úkol: kolik je mravenců
  zpracujUroven(nastavStav('mravenci', pocetMravencu()))
  // úroveň 4: Jizera se určitě rozvodní
  if (ui === 3 && pocetMravencu() > 0 && !aktivniSkudce()) {
    if (!dalsiPovoden) dalsiPovoden = t + 40000
    if (t > dalsiPovoden && spustSkudceTyp('povoden', svet(), t)) dalsiPovoden = t + 70000 * (klidny() ? 1.3 : 1)
  }
  if (ob === 3 && pocetMravencu() > 0 && !mrizka.some(k => k?.t === 'lucerna')) rada({ id: 'zima-lucerna', text: 'Brr, je zima! Bez 🏮 lucerny pod střechou zmrzneme. Lucerna stojí 3 🪙.', zvyrazni: 'lucerna', opakovat: 75 })
  bezCukru = mrizka.some(k => k?.t === 'cukr') ? 0 : bezCukru + 1
  if (bezCukru > 20 && pocetMravencu() > 0) rada({ id: 'bez-cukru', text: 'Došel nám cukr! Polož nový 🍬 kousek od mraveniště.', zvyrazni: 'cukr', opakovat: 120 })
  if (mrizka.some(k => k?.z && !k.p)) rada({ id: 'prasklina', text: 'Některá kostka praskla 🔨. Vyber kladivo a ťukni na ni – opravíš ji a dostaneš 🪙. Neopravená se časem rozpadne.', zvyrazni: 'kladivo' })
  if (horiNeco()) rada({ id: 'ohen', text: 'Hoří! 🔥 Vyber 💧 kýbl a ťukni na oheň.', zvyrazni: 'kybl', opakovat: 120 })
  if (casSiti(t).length) rada({ id: 'sit', text: 'Křižák upředl síť 🕸️. Smeť ji 🧹 koštětem, ať nás nechytí.', zvyrazni: 'guma' })
  if (krtekVaruje()) rada({ id: 'krtek', text: 'Krtek hrabe k mraveništi! 🕳️ Příště dej mraveniště na kámen – tam se nedostane.', zvyrazni: 'kamen' })
  if (ptakVaruje()) rada({ id: 'zluna', text: 'Žluna nás loví! 🐦 Postav stříšku na sloupcích – pod střechou jsme v bezpečí.', zvyrazni: 'strecha' })
  if (bourka && mrizka.some((k, i) => k?.t === 'cukr' && nadNicNeni(i))) rada({ id: 'dest-cukr', text: 'Prší a déšť rozpouští cukr! 🌧️ Postav nad cukr stříšku – pod střechou se nerozpustí.', zvyrazni: 'strecha', opakovat: 150 })
  const sk = aktivniSkudce()
  const TIP_SKUDCE = {
    mys: ['Myšice jde krást cukr! 🐭 Dej cukr do domku s malými dvířky.', 'cukr'],
    termiti: ['Kůrovec žere dřevo! 🪲 Ťukni na něj kladivem. Dřevo stav na kámen.', 'kladivo'],
    datel: ['Strakapoud kluje strom! Postav kousek od stromu 🧑‍🌾 strašáka.', 'strasak'],
    slimak: ['Plzák žere trávu! 🐌 Přes písek nepoleze.', 'pisek'],
    povoden: ['Povodeň! 🌊 Na kraje postav hráz z kamene.', 'kamen']
  }
  if (sk && TIP_SKUDCE[sk]) rada({ id: 'skudce-' + sk, text: TIP_SKUDCE[sk][0], zvyrazni: TIP_SKUDCE[sk][1] })
  if (t > 60000 && mince >= 15 && !dilnaVidena()) rada({ id: 'dilna', text: 'Máš už dost zlaťáků! 🪙 V 🔧 dílně (dole v paletě) vylepšíš materiál – kostky pak vydrží déle.', zvyrazni: 'dilna' })
}
const nadNicNeni = i => { if (i >= (ROWS - 1) * COLS) return false; for (let r = Math.floor(i / COLS) - 1; r >= 0; r--) if (mrizka[idx(r, i % COLS)]) return false; return true }

let znameZlato = null
function obnovZlato () {
  const el = document.getElementById('zasobaZlata')
  const n = zlato()
  if (el) { el.textContent = '×' + n; el.closest('.slot').classList.toggle('prazdne', n < 1) }
  if (znameZlato !== null && n > znameZlato) {
    rada({ id: 'zlato-' + n + '-' + Date.now(), text: `Dostal jsi vzácnou zlatou kostku 🥇! Je nezničitelná – nestárne a nic ji nerozbije. Je jich málo, tak ji dej tam, kde je to nejdůležitější: pod mraveniště nebo nad cukr.`, zvyrazni: 'zlato', opakovat: 1 })
  }
  znameZlato = n
}

// 📖 objev do atlasu: kartička, hvězdička a 3 zlaťáky
const objeveno = new Set()
function objevit (id) {
  if (objeveno.has(id)) return
  objeveno.add(id)
  const z = objev(id)
  if (!z) return
  mince += 2
  obnovZlato()
  zprava = { t: performance.now(), text: `📖 Nová kartička: ${z.nazev}! +⭐ +2 🪙` }
  zvuk('objev')
  const b = document.getElementById('atlasBtn')
  if (b) { b.classList.remove('puls'); void b.offsetWidth; b.classList.add('puls') }
  zmena()
}

// událost pro úkoly ročního období
function ukol (typ) {
  if (pocetMravencu() === 0) return // bez mravenců se úkoly nepočítají
  zpracujUroven(udalost(typ))
}
function zpracujUroven (zmenaUrovne) {
  obnovUkol()
  obnovZlato()
  if (!zmenaUrovne) return
  const { bylo, cislo, nove, noveCislo, titul } = zmenaUrovne
  zprava = { t: performance.now(), text: titul ? `🎉 ${bylo.ikona} ${bylo.nazev} splněno! Celý rok je za tebou! 🏅` : `🎉 Úroveň ${cislo} splněna! Další: ${nove.ikona} ${nove.nazev} (${noveCislo}/8). +3 ⭐${cislo === 4 ? ' +1 🥇 vzácná zlatá kostka!' : ''}` }
  zvuk('uspech')
  for (let n = 0; n < 4; n++) setTimeout(() => jiskry(w * (0.2 + Math.random() * 0.6), h * 0.3), n * 200)
  if (titul) setTimeout(ukazTitul, 2500)
}
function obnovUkol () {
  const el = document.getElementById('ukol')
  if (!el) return
  const { ob, u, hotovo } = aktualniUkol()
  el.innerHTML = `<b>${ob.ikona}</b> ${u.ikona} ${hotovo}/${u.n}<span> · ${u.text}</span>`
}
function ukazTitul () {
  const o = document.createElement('div')
  o.className = 'titul-okno'
  o.innerHTML = '<div><div class="medaile">🏅</div><h2>Čestný strážce přírody Skorkova</h2><p>Slavčyk prošel všech 8 úrovní kolem Skorkova a jeho mravenčí království vydrželo jaro, léto, podzim i zimu!</p><button>Hrát dál</button></div>'
  o.addEventListener('click', () => o.remove())
  document.body.append(o)
  zvuk('uspech')
}

// 📜 krátký úvod – jak se hraje; zmizí ťuknutím kamkoli
function ukazUvod () {
  document.querySelector('.uvod-okno')?.remove()
  const o = document.createElement('div')
  o.className = 'uvod-okno'
  o.innerHTML = `<div role="dialog" aria-label="Jak se hraje"><h2>🏰 Jak se hraje</h2><ul>
    <li><span>👇</span>Vyber dole kostku a ťukni do světa – postavíš ji.</li>
    <li><span>🍬</span>Polož cukr kousek od mraveniště 🐜. Mravenci ho nosí domů a ty dostáváš 🪙.</li>
    <li><span>⛏️</span>Mraveniště stojí nad dírou do země. Krumpáčem kopej chodby – pod zemí jsou mravenci v bezpečí.</li>
    <li><span>🏠</span>Do odkryté díry prší – zakryj ji mraveništěm nebo domečkem. Cukr skladuj nahoře, v zemi se rozmočí.</li>
    <li><span>🔨</span>Prasklé kostky oprav kladivem, oheň uhas 💧 kýblem.</li>
    <li><span>✌️</span>Dvěma prsty svět posouváš, roztažením přiblížíš, stažením oddálíš.</li>
  </ul><p class="hraj">Ťukni kamkoli a hraj!</p></div>`
  o.addEventListener('pointerdown', e => {
    e.preventDefault()
    o.classList.add('pryc')
    setTimeout(() => o.remove(), 250)
    zvuk('klik')
  })
  document.body.append(o)
}
let uvodUkazan = false

let drziSipku = 0
function novyDen () {
  dalsiDest = 0
  vychoziSvet()
  padajici = []
  bourka = null
  smazMravence()
  smazKrtka()
  smazSkudce()
  napovedaPryc = false
  posledniDotyk = Date.now()
  zprava = { t: performance.now(), text: '🌿 Příroda vrátila království do původního stavu.' }
  centrujNaMraveniste()
  zmena()
}

// ---------- Aktualizace ----------
function aktualizuj (t, dt) {
  if (Date.now() - posledniDotyk > NECINNOST) novyDen()
  if (drziSipku) nastavKameru(cilKamera + drziSipku * cell * 12 * dt)
  pohniKamerou(dt)
  aktualizujPady(t, dt)
  vlhkostPodZemi(t, dt)
  rady(t)
  aktualizujObdobi(dt, { w, h, obdobi: obdobi(), noc: den.noc })
  if (t > 5000) { objevit('borovice'); objevit('jablon') }
  if (den.noc > 0.3) objevit('kostel')
  if (t > 40000) objevit('zamek')
  if (pocetMravencu() > 0) objevit('mravenec')
  if (ptakVaruje()) objevit('zluna')
  if (krtekVaruje()) objevit('krtek')
  if (zizalaAktivni()) objevit('zizala')
  if (bourka) objevit('bourka')
  if (duhaDo > t) objevit('duha')
  const sk = aktivniSkudce()
  if (sk) objevit({ mys: 'mysice', datel: 'strakapoud', pavouk: 'krizak', slimak: 'plzak', termiti: 'kurovec', povoden: 'jizera', mraz: 'mraz' }[sk] || '')
  const S = svet()
  aktualizujPrirodu(S, t, dt)
  aktualizujMravence(S, t, dt)
  aktualizujPtaka(S, t, dt)
  aktualizujKrtka(S, t, dt)
  aktualizujSkudce(S, t, dt)
  const nebezpeci = !!bourka || ptakVaruje() || krtekVaruje() || !!skudceVarovani()
  nastavNaladu(nebezpeci ? 'napeti' : 'klid')
  prostredi(dt, { tma: bourkaTma(t), ohen: horiNeco(), klid: !nebezpeci, noc: den.noc, obdobi: obdobi() })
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
      const bylDest = bourka.dest
      bourka = null
      if (bylDest) {
        // přeháňka: bez odměny, jen případně duha
        planujDest(t)
        if (den.noc < 0.3 && Math.random() < 0.5) duhaDo = t + 15000
        return
      }
      const vsuchu = vSuchu(svet())
      if (pocetMravencu() > 0) {
        mince += Math.ceil(vsuchu / 3)
        zprava = { t, text: vsuchu ? `🏠 ${vsuchu} 🐜 v suchu! +${Math.ceil(vsuchu / 3)} 🪙` : '💧 Mravenci zmokli – postav jim střechu!' }
        if (vsuchu) { zvuk('opravit'); jiskry(w / 2, oy + cell * 2) }
        zmena()
      }
      dalsiBourka = t + (Math.max(35000, 80000 - postaveno() * 800) * (obdobi() === 1 ? 0.6 : 1) * (urovenIdx() === 5 ? 0.5 : 1) + Math.random() * 20000) * (klidny() ? 1.7 : 1)
      const vsichni = pocetMravencu()
      if (vsuchu >= 3) ukol('vsuchu')
      if (vsichni > 0 && vsuchu >= vsichni) ukol('vsichni')
      if (den.noc < 0.3) duhaDo = t + 15000 // po bouřce za dne duha
    }
  } else if (obdobi() === 3) {
    // v zimě místo bouřek mrzne
    dalsiBourka = t + 20000
    if (!dalsiMraz) dalsiMraz = t + 30000
    if (t > dalsiMraz && spustSkudceTyp('mraz', svet(), t)) dalsiMraz = t + (55000 + Math.random() * 20000) * (klidny() ? 1.6 : 1)
  } else if (dalsiDest && t > dalsiDest) {
    spustDest(t)
  } else if (t > dalsiBourka) {
    let postaveno = 0
    for (let i = 0; i < idx(ROWS - 2, 0); i++) if (mrizka[i]) postaveno++
    if (postaveno >= 10 || urovenIdx() === 2 || urovenIdx() === 5) spustBourku(t)
    else dalsiBourka = t + 10000
  }
}

// 🌧️ přeháňky: krátký déšť bez blesků – rozpouští cukr pod širým nebem.
// Když venku leží hodně cukru, příroda se vyrovná a déšť přijde dřív.
let dalsiDest = 0
function planujDest (t) {
  dalsiDest = t + (klidny() ? 60000 : 42000) * (0.8 + Math.random() * 0.5)
}
function cukruVenku () {
  let n = 0
  mrizka.forEach((k, i) => { if (k?.t === 'cukr' && nadNicNeni(i)) n++ })
  return n
}
function spustDest (t) {
  if (bourka) return
  bourka = { start: t, dur: 12000, udery: [], dest: true }
  zprava = { t, text: cukruVenku() ? '🌧️ Prší! Cukr pod širým nebem se rozpustí – schovej ho pod střechu.' : '🌧️ Přišla přeháňka.' }
}
function hlidejCukr (t) {
  if (!dalsiDest) planujDest(t)
  if (!bourka && obdobi() !== 3 && cukruVenku() >= 3 && dalsiDest - t > 15000) dalsiDest = t + 15000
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
      if (k) { if (!k.z && k.t !== 'mraveniste' && k.t !== 'cukr' && !bleskNe(k.t) && k.t !== 'zlato') vrcholy.push(idx(r, c)); break }
    }
  }
  vrcholy.sort(() => Math.random() - 0.5)
  const cile = vrcholy.slice(0, klidny() ? 1 : 1 + Math.floor(Math.random() * 3))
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
let posledniPolozeni = null
let posledniKopani = null // co první prst vykopal těsně před tím, než přišel druhý
let tah = false
let posledniBunka = -1

function akce (e) {
  const c = Math.floor((e.clientX - ox) / cell)
  const r = Math.floor((e.clientY - oy) / cell)
  if (c < 0 || c >= COLS || r < 0 || r >= VSE) return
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
  if (vybrano === 'krumpac') {
    // ⛏️ kope jen hlínu, trávu a písek – vznikne chodba pro mravence
    if (k && KOPATELNE.has(k.t)) {
      mrizka[i] = null
      posledniKopani = { i, k, cas: Date.now() }
      prach(cx, cy, '#8b5a2b', 10)
      zvuk('bourat', 'hlina')
      zmena()
    } else if (k) { zvuk('tuk'); polozeno.set(i, performance.now() - 150) }
    return
  }
  if (vybrano === 'guma' && !k && odstranSit(i)) {
    prach(cx, cy, '#ffffff', 10)
    zvuk('bourat')
    return
  }
  if (vybrano === 'guma') {
    if (k) {
      if (k.t === 'zlato') { zmenZlato(1); textCastice(cx, cy - cell * 0.4, '+1 🥇'); obnovZlato() }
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
    if (vybrano === 'zlato') {
      if (zlato() < 1) {
        zprava = { t: performance.now(), text: '🥇 Zlato je vzácné – dostaneš ho za 4. a 8. úroveň a za celý atlas 📖. Když zlatou kostku smeteš koštětem, vrátí se ti.' }
        zvuk('smutek')
        return
      }
      zmenZlato(-1); obnovZlato()
    }
    const kolik = cena(vybrano)
    if (kolik > mince) {
      zprava = { t: performance.now(), text: `🪙 ${PODLE_ID[vybrano].nazev} stojí ${kolik} 🪙 – máš ${mince}. Sbírej zlaťáky!` }
      zvuk('smutek')
      minceEl.classList.remove('puls'); void minceEl.offsetWidth; minceEl.classList.add('puls')
      return
    }
    if (kolik) { mince -= kolik; textCastice(cx, cy - cell * 0.5, `−${kolik} 🪙`) }
    mrizka[i] = { t: vybrano, z: false }
    posledniPolozeni = { i, t: vybrano, cena: kolik, cas: Date.now() }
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
  const opora = new Uint8Array(VSE * COLS)
  const fronta = []
  for (let c = 0; c < COLS; c++) { const i = idx(ROWS - 1, c); if (mrizka[i]) { opora[i] = 1; fronta.push(i) } }
  // podzemí: přírodní hlína a kámen drží vždy, dno taky
  for (let i = ROWS * COLS; i < VSE * COLS; i++) if (mrizka[i] && (mrizka[i].p || i >= (VSE - 1) * COLS)) { opora[i] = 1; fronta.push(i) }
  // písek drží jen nahoru, ostatní kostky se drží i bokem (stromy, střechy)
  const sir = () => { while (fronta.length) {
    const i = fronta.pop()
    const r = Math.floor(i / COLS); const c = i % COLS
    const jePisek = mrizka[i].t === 'pisek'
    for (const [rr, cc] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
      if (rr < 0 || rr >= VSE || cc < 0 || cc >= COLS) continue
      const j = idx(rr, cc)
      if (opora[j] || !mrizka[j]) continue
      const nahoru = rr === r - 1
      if (!nahoru && (jePisek || mrizka[j].t === 'pisek')) continue
      opora[j] = 1; fronta.push(j)
    }
  } }
  sir()
  // mraveniště nad dírou drží, když má zem vlevo i vpravo pod sebou
  for (let i = 0; i < VSE * COLS; i++) {
    if (mrizka[i]?.t !== 'mraveniste' || opora[i]) continue
    const r = Math.floor(i / COLS); const c = i % COLS
    if (r + 1 < VSE && c > 0 && c < COLS - 1 && opora[idx(r + 1, c - 1)] && opora[idx(r + 1, c + 1)]) { opora[i] = 1; fronta.push(i) }
  }
  sir()
  const volne = []
  for (let i = 0; i < VSE * COLS; i++) if (mrizka[i] && !opora[i]) volne.push(i)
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
        if (rr < 0 || rr >= VSE || cc < 0 || cc >= COLS) continue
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
    // samotné listí bez opory nepadá jako kostky – rozletí se jako padající lístky
    if (kus.every(i => mrizka[i].t === 'listi' || mrizka[i].t === 'suche')) {
      for (const i of kus) {
        const barva = mrizka[i].t === 'suche' || obdobi() === 2 ? '#d98a2b' : '#4caf50'
        for (let n = 0; n < 4; n++) castice.push({ x: ox + (i % COLS + Math.random()) * cell, y: oy + (Math.floor(i / COLS) + Math.random()) * cell, vx: (Math.random() - 0.5) * 50, vy: 15 + Math.random() * 20, g: 30, zivot: 1.8, max: 1.8, vel: Math.max(4, cell * 0.14), barva })
        mrizka[i] = null
      }
      continue
    }
    const bunky = kus.map(i => ({ k: mrizka[i], r: Math.floor(i / COLS), c: i % COLS }))
    for (const i of kus) mrizka[i] = null
    let d = 0
    while (bunky.every(b => b.r + d + 1 < VSE && !mrizka[idx(b.r + d + 1, b.c)])) d++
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
      if (p.d >= 3 && ['kamen', 'cihla', 'drevo', 'strecha', 'lucerna'].includes(k.t)) k.z = true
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
      if (b.k.z) ctx.drawImage(praskliny(1), x, y, cell, cell)
    }
  }
}

let indikatory = []
let posledniMince = null
function zmena () {
  stabilitaSpinava = true
  obnovCeny()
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
    ic.width = ic.height = 64
    const ig = ic.getContext('2d')
    if (k.id === 'mraveniste') { ig.translate(32, 58); P.mraveniste(ig, 34, { seed: 3 }) } else if (k.id === 'strasak') { ig.translate(32, 62); P.strasak(ig, 48, {}) } else { ig.imageSmoothingEnabled = false; ig.drawImage(textura(k.id), 0, 0, 64, 64) }
    b.append(ic)
    if (CENY[k.id]) {
      const c = document.createElement('span')
      c.className = 'cena'
      c.textContent = CENY[k.id]
      b.append(c)
    }
    if (k.id === 'zlato') {
      const c = document.createElement('span')
      c.className = 'zasoba'
      c.id = 'zasobaZlata'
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
  const dilna = document.createElement('button')
  dilna.className = 'slot nastroj dilna-btn'
  dilna.type = 'button'
  dilna.dataset.id = 'dilna'
  dilna.setAttribute('aria-label', 'Dílna – vylepšení materiálů')
  dilna.title = 'Dílna'
  dilna.textContent = '🔧'
  paletaEl.append(dilna)
  paletaEl.addEventListener('click', e => {
    const b = e.target.closest('.slot')
    if (!b) return
    if (b.dataset.id === 'dilna') { zvuk('klik'); otevriDilnuHry(); return }
    vyber(b.dataset.id)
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
  nacti()
  if (novyDenZprava) { zprava = { t: performance.now(), text: '🌿 Příroda vrátila království do původního stavu.' }; novyDenZprava = false }
  postavPaletu()
  zmena()

  paletaEl.addEventListener('pointerdown', () => { posledniDotyk = Date.now() })
  // dva prsty: posouvání do všech stran a roztažením / stažením přibližování
  const prsty = new Map()
  let stisk = null
  const dvaPrsty = () => {
    const [a, b] = [...prsty.values()]
    return { mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) }
  }
  canvas.addEventListener('pointerdown', e => {
    posledniDotyk = Date.now()
    try { canvas.setPointerCapture(e.pointerId) } catch {}
    prsty.set(e.pointerId, { x: e.clientX, y: e.clientY })
    // ťuknutí na červenou šipku nebezpečí → přesun tam
    const ind = indikatory.find(d => Math.hypot(d.x - e.clientX, d.y - e.clientY) < 36)
    if (ind && prsty.size === 1) { nastavKameru(ind.sl * cell - w / 2); zvuk('klik'); return }
    if (prsty.size >= 2) {
      // co položil nebo vykopal první prst před chvilkou, se vrátí
      if (posledniPolozeni && Date.now() - posledniPolozeni.cas < 350 && mrizka[posledniPolozeni.i]?.t === posledniPolozeni.t) {
        mrizka[posledniPolozeni.i] = null
        mince += posledniPolozeni.cena
        if (posledniPolozeni.t === 'zlato') { zmenZlato(1); obnovZlato() }
        zmena()
      }
      if (posledniKopani && Date.now() - posledniKopani.cas < 350 && !mrizka[posledniKopani.i]) {
        mrizka[posledniKopani.i] = posledniKopani.k
        zmena()
      }
      posledniPolozeni = null
      posledniKopani = null
      tah = false
      const p = dvaPrsty()
      stisk = { ...p, cell, wx: (p.mx - ox) / cell, wy: (p.my - oy) / cell }
      return
    }
    tah = true
    posledniBunka = -1
    akce(e)
  })
  canvas.addEventListener('pointermove', e => {
    if (prsty.has(e.pointerId)) prsty.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (stisk && prsty.size >= 2) {
      const p = dvaPrsty()
      priblizKolem(stisk.cell * p.d / stisk.d, p.mx, p.my, stisk.wx, stisk.wy)
      return
    }
    if (tah) akce(e)
  })
  const konec = e => {
    prsty.delete(e.pointerId)
    if (prsty.size < 2) stisk = null
    if (prsty.size === 0) { tah = false; posledniBunka = -1 }
  }
  canvas.addEventListener('pointerup', konec)
  canvas.addEventListener('pointercancel', konec)
  // myš a touchpad: kolečko posouvá, s Ctrl (sevření na touchpadu) přibližuje
  canvas.addEventListener('wheel', e => {
    e.preventDefault()
    posledniDotyk = Date.now()
    if (e.ctrlKey) { priblizKolem(cell * Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY); return }
    const dx = e.shiftKey ? e.deltaY : e.deltaX; const dy = e.shiftKey ? 0 : e.deltaY
    nastavKameru(cilKamera + dx, true)
    nastavKameruY(kameraY + dy)
  }, { passive: false })
  // Safari na Macu: sevření touchpadem
  let gestoCell = 0
  canvas.addEventListener('gesturestart', e => { e.preventDefault(); gestoCell = cell })
  canvas.addEventListener('gesturechange', e => { e.preventDefault(); if (!prsty.size) priblizKolem(gestoCell * e.scale, e.clientX, e.clientY) })
  // šipky ◀ ▶ – držením se svět posouvá
  for (const [id, smer] of [['vlevo', -1], ['vpravo', 1]]) {
    const b = document.getElementById(id)
    b.addEventListener('pointerdown', e => { e.preventDefault(); drziSipku = smer; posledniDotyk = Date.now(); nastavKameru(cilKamera + smer * cell * 2) })
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => { drziSipku = 0 })
  }

  document.getElementById('bourka').addEventListener('click', () => spustBourku(performance.now()))
  document.getElementById('jakHrat').addEventListener('click', () => { zvuk('klik'); ukazUvod() })
  const btnZvuk = document.getElementById('zvuk')
  btnZvuk.textContent = ikonaZvuku()
  btnZvuk.addEventListener('click', () => {
    prepniRezim()
    btnZvuk.textContent = ikonaZvuku()
    zvuk('klik')
  })
  const nakresliIkonu = (id, g, W, H) => {
    g.save(); g.translate(W / 2, H * 0.78)
    const c = H * 0.6
    const kresba = {
      mravenec: () => { g.translate(-c * 0.1, 0); P.mravenec(g, c * 1.3, { t: 0, faze: 1 }) },
      zluna: () => { g.translate(0, -c * 0.45); P.dravec(g, c * 1.25, { mav: 0.5 }) },
      strakapoud: () => { g.translate(0, -c * 0.5); P.datel(g, c * 0.95, {}) },
      krtek: () => { g.translate(0, -c * 0.3); P.krtek(g, c * 0.95, {}) },
      mysice: () => P.mys(g, c * 1.2, { faze: 1 }),
      krizak: () => { g.translate(0, -c * 0.45); P.pavouk(g, c * 0.75, {}) },
      plzak: () => P.slimak(g, c * 1.15, {}),
      kurovec: () => { g.translate(0, -c * 0.3); P.termit(g, c * 0.9, -0.3) }
    }[id]
    if (kresba) kresba()
    g.restore()
  }
  nastavKresleniFandy(g => P.mravenec(g, 90, { t: performance.now(), faze: 1, id: 3 }))
  document.getElementById('atlasBtn').addEventListener('click', () => {
    otevriAtlas({ kresliIkonu: nakresliIkonu, novySvet: () => { if (confirm('Začít úplně nový svět? Tohle království zmizí (atlas zůstane).')) novyDen() } })
  })
  document.getElementById('ukol').addEventListener('click', () => document.getElementById('atlasBtn').click())
  obnovUkol()
  obnovZlato()
  window.addEventListener('resize', () => { if (bezi) prizpusob() })
  const ulozHned = () => {
    try {
      localStorage.setItem(KLIC, JSON.stringify({ m: mrizka.map(kodKostky), mince, mravenci: true, priroda: ulozPrirodu(), cas: Date.now() }))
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
window.__indikatory = () => indikatory
window.__kamera = () => ({ x: kamera, y: kameraY, cell, zoom })
window.__bunka = (r, c) => ({ x: ox + (c + 0.5) * cell, y: oy + (r + 0.5) * cell })
window.__ROWS = ROWS
window.__dejMince = n => { mince += n; zmena() }
window.__mravenciPod = () => vsichniMravenci().filter(m => m.r >= ROWS - 1).length
window.__den = f => nastavDen(performance.now(), f)
window.__novyStrom = c => novyStrom(c, 'roste')
window.__site = () => casSiti(performance.now())
window.__mravenci = () => vsichniMravenci()

export function spustHru () {
  if (!pripraveno) priprav()
  prizpusob()
  if (!uvodUkazan) { uvodUkazan = true; ukazUvod() }
  bezi = true
  nastavAktivni(true)
  posledni = performance.now()
  if (!dalsiBourka) dalsiBourka = posledni + (klidny() ? 90000 : 30000)
  cancelAnimationFrame(rafId)
  rafId = requestAnimationFrame(smycka)
}

export function zastavHru () {
  bezi = false
  nastavAktivni(false)
  cancelAnimationFrame(rafId)
  uloz()
}
