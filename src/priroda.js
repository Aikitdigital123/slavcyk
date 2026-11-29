import { pomaleji, odolnost, zizalyNe } from './nastaveni.js'
// 🍂 Příroda – přírodní koloběh a samovyrovnání.
// Postavené kostky stárnou a bez opravy se rozpadnou, strom roste/stárne/usychá,
// díry v zemi zarostou, žížaly podrývají kámen. Mapa se tak sama vrací do přírodního stavu.

// průměrná doba (s), než neopravovaná kostka praskne
const ZIVOT = {
  listi: 90, drevo: 150, strasak: 180, strecha: 240, cukr: 240, pisek: 140, hlina: 200,
  sklo: 300, lucerna: 300, cihla: 420, kamen: 600, zlato: 900, trava: 200, mraveniste: 120, suche: 40
}
const ROZPAD = 45 // s od prasknutí do rozpadu
const MOKNE = new Set(['hlina', 'pisek', 'drevo', 'cukr', 'listi', 'strasak', 'kamen'])

let stromy = [] // { c, faze: 'roste'|'dospely'|'stary'|'opada'|'hnije', cas }
let dalsiStrom = 0
let dalsiTik = 0
let dalsiZizala = 0
let zizala = null
const diry = new Map() // index -> jak dlouho je díra v zemi
let napovezeno = false

// pořadí růstu: kmen, střed koruny, boky – každý kus se drží předchozího
const TVAR = (r0, c) => [[r0, c], [r0 - 1, c], [r0 - 2, c], [r0 - 2, c - 1], [r0 - 2, c + 1], [r0 - 3, c], [r0 - 3, c - 1], [r0 - 3, c + 1], [r0 - 4, c]]
const blok = (S, r, c) => (r >= 0 && r < S.ROWS && c >= 0 && c < S.COLS) ? S.mrizka[r * S.COLS + c] : null
const nadNic = (S, r, c) => { for (let rr = r - 1; rr >= 0; rr--) if (blok(S, rr, c)) return false; return true }
const stromovy = k => k?.p && (k.t === 'drevo' || k.t === 'listi' || k.t === 'suche')

export const zizalaAktivni = () => !!zizala
export function smazPrirodu () { stromy = []; dalsiStrom = 0; diry.clear(); zizala = null; dalsiZizala = 0 }
export function ulozPrirodu () { return { stromy } }
export function nactiPrirodu (d) { stromy = Array.isArray(d?.stromy) ? d.stromy : [] }
export function posunStromy (o) { for (const s of stromy) s.c += o }
export function novyStrom (c, faze = 'dospely') { stromy.push({ c, faze, cas: 0 }) }

// ---------- každou sekundu ----------
export function aktualizujPrirodu (S, t, dt) {
  if (zizala) zizala.cas += dt
  if (t < dalsiTik) return
  dalsiTik = t + 1000
  starnuti(S)
  zem(S)
  zivotStromu(S, t)
  zizaly(S, t)
}

function starnuti (S) {
  S.mrizka.forEach((k, i) => {
    if (!k || k.rezervace || i >= S.ROWS * S.COLS) return // pod zemí nic nestárne
    const r = Math.floor(i / S.COLS); const c = i % S.COLS
    if (k.z) {
      k.zDoba = (k.zDoba || 0) + 1
      if (k.zDoba > ROZPAD * pomaleji()) {
        S.mrizka[i] = null
        S.prachG(c + 0.5, r + 0.5, S.barva(k.t), 12)
        S.zvuk('bourat', k.t)
        if (!k.p) S.zprava('🍂 Neopravená kostka se rozpadla.')
        S.zmena()
      }
      return
    }
    if (k.p) return // přírodní kostky mají vlastní koloběh
    if (k.t === 'zlato') return // zlato je nezničitelné
    if (k.t === 'mraveniste' && S.maMravence(i)) return // mravenci se o mraveniště starají
    let sance = (S.zrychleni || 1) / ((ZIVOT[k.t] || 300) * odolnost(k.t) * pomaleji())
    if (S.prsi && MOKNE.has(k.t) && nadNic(S, r, c)) sance *= 3
    if (Math.random() < sance) {
      k.z = true; k.zDoba = 0
      if (!napovezeno) { napovezeno = true; S.zprava('🔨 Kostky stárnou – oprav je kladivem, jinak se rozpadnou.') }
    }
  })
}

// díry v zemi se zasypou hlínou, tráva zaroste sama
// vchod do podzemí: pod dírou je vykopaná chodba
const vchod = (S, c) => S.VSE > S.ROWS && !S.mrizka[S.ROWS * S.COLS + c]
function zem (S) {
  for (const r of [S.ROWS - 1, S.ROWS - 2]) {
    for (let c = 0; c < S.COLS; c++) {
      const i = r * S.COLS + c
      if (S.mrizka[i] || vchod(S, c)) { diry.delete(i); continue }
      const doba = (diry.get(i) || 0) + 1
      diry.set(i, doba)
      // spodní řada dřív, aby se zasypávalo zdola
      if (doba > (r === S.ROWS - 1 ? 15 : 25)) {
        S.mrizka[i] = { t: 'hlina', z: false, p: true }
        diry.delete(i)
        S.prachG(c + 0.5, r + 0.5, '#8b5a2b', 6)
        S.zmena()
      }
    }
  }
}

function zivotStromu (S, t) {
  for (const s of stromy) {
    s.cas++
    const r0 = S.ROWS - 3
    if (s.faze === 'roste') {
      // každých 5 s přiroste kus stromu
      if (s.cas % 5 === 0) {
        const kroky = TVAR(r0, s.c)
        const n = s.cas / 5 - 1
        if (n >= kroky.length) { s.faze = 'dospely'; s.cas = 0; continue }
        const [r, c] = kroky[n]
        if (c >= 0 && c < S.COLS && r >= 0 && !blok(S, r, c)) {
          S.mrizka[r * S.COLS + c] = { t: n < 2 ? 'drevo' : 'listi', z: false, p: true }
          S.prachG(c + 0.5, r + 0.5, n < 2 ? '#c08a4f' : '#43a047', 5)
          S.zmena()
        }
      }
    } else if (s.faze === 'dospely') {
      if (s.cas > 300) { s.faze = 'stary'; s.cas = 0; S.zprava('🍂 Strom stárne – listí žloutne.') }
    } else if (s.faze === 'stary') {
      // listí postupně zežloutne
      if (s.cas % 3 === 0) {
        const i = najdi(S, s.c, k => k.t === 'listi')
        if (i < 0) { s.faze = 'opada'; s.cas = 0 } else S.mrizka[i].t = 'suche'
      }
    } else if (s.faze === 'opada') {
      if (s.cas % 2 === 0) {
        const i = najdi(S, s.c, k => k.t === 'suche' || k.t === 'listi')
        if (i < 0) { s.faze = 'hnije'; s.cas = 0 } else {
          S.mrizka[i] = null
          S.list((i % S.COLS) + 0.5, Math.floor(i / S.COLS) + 0.5)
          S.zmena()
        }
      }
    } else if (s.faze === 'hnije') {
      const i = najdi(S, s.c, k => k.t === 'drevo' && !k.z)
      if (i >= 0 && s.cas % 4 === 0) { S.mrizka[i].z = true; S.mrizka[i].zDoba = ROZPAD - 12 }
      if (najdi(S, s.c, () => true) < 0) s.mrtvy = true
    }
  }
  const pred = stromy.length
  stromy = stromy.filter(s => !s.mrtvy)
  if (stromy.length < pred) dalsiStrom = t + 25000
  // nový strom vyroste ze semínka
  if (stromy.length < 2 && t > dalsiStrom) {
    dalsiStrom = t + 20000
    const mista = []
    for (let c = 1; c < S.COLS - 1; c++) {
      if (stromy.some(s => Math.abs(s.c - c) < 4)) continue
      const r0 = S.ROWS - 3
      const pod = blok(S, r0 + 1, c)
      if (pod?.t !== 'trava') continue
      if (TVAR(r0, c).every(([r, cc]) => !blok(S, r, cc))) mista.push(c)
    }
    if (mista.length) {
      const c = mista[Math.floor(Math.random() * mista.length)]
      stromy.push({ c, faze: 'roste', cas: 0 })
      S.zprava('🌱 Vyrůstá nový strom!')
    }
  }
}

function najdi (S, c, f) {
  for (let r = 0; r < S.ROWS; r++) {
    for (let cc = c - 1; cc <= c + 1; cc++) {
      const k = blok(S, r, cc)
      if (stromovy(k) && f(k)) return r * S.COLS + cc
    }
  }
  return -1
}

// 🪱 žížaly podrývají kameny a cihly stojící na hlíně
function zizaly (S, t) {
  if (zizala) {
    if (zizala.cas > 6) {
      const k = S.mrizka[zizala.cil]
      if (k && !k.z) { k.z = true; k.zDoba = 0 }
      zizala = null
    }
    return
  }
  if (!dalsiZizala) dalsiZizala = t + 40000
  if (t < dalsiZizala) return
  dalsiZizala = t + (35000 + Math.random() * 25000) * pomaleji()
  const cile = []
  S.mrizka.forEach((k, i) => {
    if (!k || i >= (S.ROWS - 2) * S.COLS || k.p || k.z || !['kamen', 'cihla'].includes(k.t) || zizalyNe(k.t)) return
    const pod = S.mrizka[i + S.COLS]
    if (pod && (pod.t === 'hlina' || pod.t === 'trava')) cile.push(i)
  })
  if (!cile.length) return
  const cil = cile[Math.floor(Math.random() * cile.length)]
  zizala = { cil, pod: cil + S.COLS, cas: 0 }
  S.zprava('🪱 Žížaly podrývají kámen! Oprav ho kladivem.')
  S.zvuk('slimak')
}

export function kresliPrirodu (ctx, S, t) {
  if (!zizala) return
  const c = S.cell
  const x = S.ox + (zizala.pod % S.COLS) * c; const y = S.oy + Math.floor(zizala.pod / S.COLS) * c
  ctx.fillStyle = 'rgba(30,15,5,.45)'
  ctx.fillRect(x, y, c, c)
  for (let n = 0; n < 2; n++) {
    ctx.strokeStyle = n ? '#f4a3b0' : '#c9707f'
    ctx.lineWidth = Math.max(3, c * (n ? 0.08 : 0.13)); ctx.lineCap = 'round'
    ctx.beginPath()
    for (let k = 0; k <= 10; k++) {
      const px = x + c * (0.12 + k * 0.076); const py = y + c * (0.45 + Math.sin(t / 180 + k * 0.8) * 0.12 + (n ? -0.01 : 0))
      k ? ctx.lineTo(px, py) : ctx.moveTo(px, py)
    }
    ctx.stroke()
  }
  ctx.lineCap = 'butt'
}

// ---------- když se nehrálo: dopočítat, co příroda mezitím udělala ----------
export function dohnatCas (S, ms) {
  const s = Math.min(ms / 1000, 3 * 24 * 3600)
  if (s < 30) return
  S.mrizka.forEach((k, i) => {
    if (!k || k.p || k.t === 'zlato' || i >= S.ROWS * S.COLS) return
    const zivot = (ZIVOT[k.t] || 300) + ROZPAD
    if (Math.random() > Math.exp(-s / zivot)) S.mrizka[i] = null
    else if (Math.random() < 1 - Math.exp(-s / (ZIVOT[k.t] || 300))) { k.z = true; k.zDoba = Math.floor(Math.random() * 20) }
  })
  // díry v zemi zarostly
  for (const r of [S.ROWS - 1, S.ROWS - 2]) {
    for (let c = 0; c < S.COLS; c++) {
      const i = r * S.COLS + c
      if (!S.mrizka[i] && !vchod(S, c)) S.mrizka[i] = { t: r === S.ROWS - 2 && s > 120 ? 'trava' : 'hlina', z: false, p: true }
    }
  }
  // stromy mezitím zestárly
  for (const st of stromy) {
    if (st.faze === 'roste') { if (s > 50) { for (const [r, c] of TVAR(S.ROWS - 3, st.c)) if (c >= 0 && c < S.COLS && !blok(S, r, c)) S.mrizka[r * S.COLS + c] = { t: r >= S.ROWS - 4 && c === st.c ? 'drevo' : 'listi', z: false, p: true }; st.faze = 'dospely'; st.cas = 0 } } else st.cas += Math.floor(s)
  }
}
