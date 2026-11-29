import { klidny, pomaleji } from './nastaveni.js'
import { mravenec as kresliMravenecTelo, dravec as kresliDravce } from './postavy.js'
// 🐜 Mravenci – chodí po kostkách, nosí cukr domů a při bouřce se schovávají pod střechu.
// Vylezou jen o jednu kostku nahoru, na vyšší zeď potřebují schody nebo dveře.

const RYCHLOST = 1.7 // buněk za sekundu
const MAX_CELKEM = 40
const CUKR_KOUSKU = 10

let mravenci = []
let ptak = null // dravý pták, který loví mravence venku
let dalsiPtak = 0
const casLihnuti = new Map() // index mraveniště -> čas posledního mravence
const doneseno = new Map() // index mraveniště -> donesené kousky
const zasoby = new Map() // index mraveniště -> zásoba cukru na líhnutí
let hlad = 0
let donesenoCelkem = 0 // jak dlouho není ve světě cukr

// mraveniště spadlo jinam – mravenci se stěhují s ním
export function presunDomov (stary, novy) {
  for (const m of mravenci) if (m.domov === stary) m.domov = novy
  for (const mapa of [casLihnuti, doneseno, zasoby]) if (mapa.has(stary)) { mapa.set(novy, mapa.get(stary)); mapa.delete(stary) }
}

export function smazMravence () {
  mravenci = []
  ptak = null
  dalsiPtak = 0
  casLihnuti.clear()
  doneseno.clear()
  zasoby.clear()
  hlad = 0
}

// ---------- Mapa světa pro mravence ----------
// S.ROWS = řady nad zemí a povrch, S.VSE = i s podzemím (chodby pod trávou)
const nehmotne = t => t === 'mraveniste'
const dno = S => S.VSE || S.ROWS
export function pevna (S, r, c) {
  if (c < 0 || c >= S.COLS || r >= dno(S)) return true
  if (r < 0) return false
  const k = S.mrizka[r * S.COLS + c]
  return !!k && !nehmotne(k.t)
}
export const volna = (S, r, c) => c >= 0 && c < S.COLS && r >= 0 && r < dno(S) && !pevna(S, r, c)
export function dopad (S, r, c) {
  while (r < dno(S) - 1 && !pevna(S, r + 1, c)) r++
  return r
}
// v zemi (od trávy dolů) se mravenec drží stěn chodby – leze nahoru i dolů
const vZemi = (S, r) => r >= S.ROWS - 2
// mraveniště nad dírou je brána do podzemí – mravenec v něm stojí a leze jím nahoru i dolů
const jeHnizdo = (S, r, c) => r >= 0 && r < dno(S) && c >= 0 && c < S.COLS && S.mrizka[r * S.COLS + c]?.t === 'mraveniste'
export function drzi (S, r, c) {
  return pevna(S, r + 1, c) || jeHnizdo(S, r, c) || (vZemi(S, r) && (pevna(S, r, c - 1) || pevna(S, r, c + 1)))
}
// pod zemí je mravenec v bezpečí – před žlunou, deštěm i mrazem
export const podZemi = (S, r) => r >= S.ROWS - 1
export function kryta (S, r, c) {
  if (podZemi(S, r)) return true
  for (let rr = r - 1; rr >= 0; rr--) if (pevna(S, rr, c)) return true
  return false
}
const jeCukr = (S, r, c) => c >= 0 && c < S.COLS && r >= 0 && r < dno(S) && S.mrizka[r * S.COLS + c]?.t === 'cukr'
const vedleCukru = (S, r, c) => jeCukr(S, r, c - 1) || jeCukr(S, r, c + 1) || jeCukr(S, r + 1, c)

export function sousede (S, r, c) {
  const out = []
  for (const d of [-1, 1]) {
    const nc = c + d
    if (volna(S, r, nc)) out.push([drzi(S, r, nc) ? r : dopad(S, r, nc), nc]) // dál po rovině nebo dolů
    else if (pevna(S, r, nc) && volna(S, r - 1, nc) && volna(S, r - 1, c)) out.push([r - 1, nc]) // schod nahoru
  }
  // šplhání v chodbě nahoru a dolů
  if ((vZemi(S, r - 1) || jeHnizdo(S, r - 1, c)) && volna(S, r - 1, c) && drzi(S, r - 1, c)) out.push([r - 1, c])
  if ((vZemi(S, r) || jeHnizdo(S, r, c)) && volna(S, r + 1, c)) out.push([drzi(S, r + 1, c) ? r + 1 : dopad(S, r + 1, c), c])
  return out
}

// hledání cesty do šířky; vrací první krok k nejbližšímu cíli
export function prvniKrok (S, r0, c0, jeCil, smiSem = null) {
  const klic = (r, c) => r * S.COLS + c
  const start = klic(r0, c0)
  const odkud = new Map([[start, -1]])
  const fronta = [[r0, c0]]
  while (fronta.length) {
    const [r, c] = fronta.shift()
    const k = klic(r, c)
    if (jeCil(r, c)) {
      let cur = k
      while (odkud.get(cur) !== start && odkud.get(cur) !== -1) cur = odkud.get(cur)
      return [Math.floor(cur / S.COLS), cur % S.COLS]
    }
    for (const [nr, nc] of sousede(S, r, c)) {
      if (smiSem && !smiSem(nr, nc)) continue
      const nk = klic(nr, nc)
      if (!odkud.has(nk)) { odkud.set(nk, k); fronta.push([nr, nc]) }
    }
  }
  return null
}

// ---------- Chování ----------
const nebezpeci = S => S.bourka || (ptak && ptak.faze !== 'odlet')

function rozhodni (S, m) {
  if (!drzi(S, m.r, m.c)) { m.tr = dopad(S, m.r, m.c); m.tc = m.c; return }

  let cil = null
  if (nebezpeci(S)) {
    if (kryta(S, m.r, m.c)) { m.ceka = 0.4; return }
    cil = (r, c) => kryta(S, r, c)
  } else if (m.nese) {
    cil = (r, c) => r * S.COLS + c === m.domov
  } else if (S.mrizka.some(k => k?.t === 'cukr')) {
    cil = (r, c) => vedleCukru(S, r, c)
  }

  if (cil) {
    const krok = prvniKrok(S, m.r, m.c, cil)
    if (krok) {
      if (krok[0] === m.r && krok[1] === m.c) { dorazil(S, m); return }
      m.tr = krok[0]; m.tc = krok[1]
      m.smer = Math.sign(m.tc - m.c) || m.smer
      return
    }
  }

  // toulání
  const n = sousede(S, m.r, m.c)
  if (!n.length) { m.ceka = 0.5; m.smer = -m.smer; return }
  let volba = n.find(([, c]) => Math.sign(c - m.c) === m.smer)
  if (!volba || Math.random() < 0.12) volba = n[Math.floor(Math.random() * n.length)]
  m.tr = volba[0]; m.tc = volba[1]
  m.smer = Math.sign(m.tc - m.c) || m.smer
}

function dorazil (S, m) {
  if (nebezpeci(S)) { m.ceka = 0.4; return }
  if (m.nese && m.r * S.COLS + m.c === m.domov) {
    m.nese = false
    m.doma = true
    m.ceka = 1.2
    doneseno.set(m.domov, (doneseno.get(m.domov) || 0) + 1)
    zasoby.set(m.domov, (zasoby.get(m.domov) || 0) + 1)
    // zlaťák jen za každý třetí donesený kousek – cukr se vyplatí chránit, ne rozhazovat
    donesenoCelkem++
    const placeno = donesenoCelkem % 3 === 0
    S.odmena(m.c + 0.5, m.r, placeno ? '+1 🪙 🍬' : '🍬', !placeno)
    return
  }
  if (!m.nese) {
    for (const [r, c] of [[m.r, m.c - 1], [m.r, m.c + 1], [m.r + 1, m.c]]) {
      if (jeCukr(S, r, c)) {
        const i = r * S.COLS + c
        const k = S.mrizka[i]
        // ukousnou jen kousíček a chvíli hryžou – kostka cukru vydrží dvakrát déle
        k.hp = (k.hp ?? CUKR_KOUSKU) - 0.5
        if (k.hp <= 0) { S.mrizka[i] = null; S.snezeno(c + 0.5, r + 0.5) }
        m.nese = true
        m.ceka = 1.4
        m.smer = Math.sign(c - m.c) || m.smer
        return
      }
    }
  }
  m.ceka = 0.3
}

// ---------- Aktualizace ----------
export function aktualizujMravence (S, t, dt) {
  // mravenci, kterým zmizelo mraveniště, zmizí s obláčkem
  mravenci = mravenci.filter(m => {
    if (S.mrizka[m.domov]?.t === 'mraveniste' || S.padaMraveniste?.(m.domov)) return true
    S.poof(m.x, m.y + 0.8)
    return false
  })

  // líhnutí z mravenišť: první 3 zadarmo, každý další stojí 2 kousky cukru ze zásob
  S.mrizka.forEach((k, i) => {
    if (k?.t !== 'mraveniste') return
    const pocet = mravenci.filter(m => m.domov === i).length
    const zas = zasoby.get(i) || 0
    const zadarmo = pocet < 3
    const zeZasob = !zadarmo && pocet < 8 && zas >= 2
    const prodleva = zadarmo ? 4000 : 2500
    if ((zadarmo || zeZasob) && mravenci.length < MAX_CELKEM && t - (casLihnuti.get(i) || -1e9) > prodleva) {
      casLihnuti.set(i, t)
      if (zeZasob) zasoby.set(i, zas - 2)
      const r = Math.floor(i / S.COLS); const c = i % S.COLS
      mravenci.push({ r, c, tr: r, tc: c, x: c + 0.5, y: r, domov: i, smer: Math.random() < 0.5 ? -1 : 1, ceka: 0.3, nese: false, doma: false, faze: Math.random() * 10, posun: (Math.random() - 0.5) * 0.3 })
    }
  })

  // hlad: bez cukru mravenci postupně odcházejí (aspoň 3 zůstanou)
  if (S.mrizka.some(k => k?.t === 'cukr') || mravenci.some(m => m.nese)) hlad = 0
  else {
    hlad += dt
    if (hlad > 30 * pomaleji() && mravenci.length > 3) {
      hlad = 0
      const odchazi = mravenci.find(m => !m.doma) || mravenci[0]
      mravenci = mravenci.filter(m => m !== odchazi)
      S.poof(odchazi.x, odchazi.y + 0.8)
      S.zprava('🐜 Mravenec odešel – nemá co jíst. Polož cukr!')
    }
  }

  for (const m of mravenci) {
    // někdo položil kostku přímo na mravence → vyleze nahoru
    if (!volna(S, m.r, m.c)) {
      let r = m.r
      while (r > 0 && !volna(S, r, m.c)) r--
      m.r = m.tr = r; m.tc = m.c; m.y = r; m.x = m.c + 0.5
    }
    if (m.tr !== m.r || m.tc !== m.c) {
      if (!volna(S, m.tr, m.tc)) { m.tr = m.r; m.tc = m.c } // cíl mezitím zastavěn
    }
    m.mokry = S.bourka && !kryta(S, m.r, m.c)
    // pavučina, voda, mráz – mravenec se nehne
    const bunka = m.r * S.COLS + m.c
    m.uvizl = !m.doma && !!S.jeSit?.(bunka)
    m.plave = !m.doma && !!S.jeVoda?.(bunka)
    if (m.uvizl) {
      // mravenec se po chvíli sám vyprostí a síť roztrhne
      m.vSiti = (m.vSiti || 0) + dt
      if (m.vSiti > 6) { m.vSiti = 0; S.roztrhniSit?.(bunka, m.x, m.y) } else { m.faze += dt * 22; continue }
    } else m.vSiti = 0
    if (m.plave || m.zmrzly) continue

    if (m.ceka > 0 && !(nebezpeci(S) && !m.doma && !kryta(S, m.r, m.c))) { m.ceka -= dt; continue }
    m.ceka = 0
    m.doma = false

    const cx = m.tc + 0.5 + m.posun; const cy = m.tr
    const dx = cx - m.x; const dy = cy - m.y
    const vzd = Math.hypot(dx, dy)
    const padá = dy > 0 && Math.abs(dx) < 0.6
    const v = (padá ? 5 : RYCHLOST * (nebezpeci(S) ? 1.7 : 1)) * dt
    if (vzd <= v) {
      m.x = cx; m.y = cy; m.r = m.tr; m.c = m.tc
      rozhodni(S, m)
    } else {
      m.x += dx / vzd * v
      m.y += dy / vzd * v
      m.faze += dt * 14
    }
  }
}

// ---------- Dravý pták ----------
export const ptakVaruje = () => !!ptak && ptak.faze === 'varovani'
// kde je žluna (sloupec) – pro šipku na kraji obrazovky
export const ptakPoloha = () => (ptak && ptak.faze !== 'odlet') ? (ptak.cil ? ptak.cil.x : ptak.x) : null

// víc mravenců = častější pták (rovnováha)
function pristiPtak (t) {
  const n = mravenci.length
  const zaklad = n <= 3 ? 40000 : Math.max(12000, 38000 - (n - 3) * 2600)
  return t + (zaklad + Math.random() * 8000) * (klidny() ? 1.8 : 1)
}

export function aktualizujPtaka (S, t, dt) {
  if (!dalsiPtak) dalsiPtak = t + (klidny() ? 60000 : 20000)
  if (!ptak) {
    if (t < dalsiPtak || S.bourka) return
    // ohleduplnost: malou kolonii pták nechá být
    if (mravenci.length <= 2) { dalsiPtak = t + 8000; return }
    const venku = mravenci.filter(m => !m.doma && !kryta(S, m.r, m.c))
    if (!venku.length) { dalsiPtak = t + 5000; return }
    // velká kolonie láká dravce, který loví dvakrát
    ptak = { faze: 'varovani', t0: t, x: -2, y: 1, cil: null, zbyva: mravenci.length >= 10 && !klidny() ? 2 : 1 }
    S.zvuk('zluna')
    return
  }
  const d = (t - ptak.t0) / 1000
  if (ptak.faze === 'varovani') {
    // krouží nahoře 2,5 s – mravenci mají čas utéct
    ptak.x = Math.min(S.COLS / 2 + Math.sin(d * 2) * S.COLS * 0.3, -2 + d * 12)
    ptak.y = 1 + Math.sin(d * 4) * 0.3
    if (d > 2.5) {
      const venku = mravenci.filter(m => !m.doma && !kryta(S, m.r, m.c))
      if (!venku.length) {
        ptak.faze = 'odlet'; ptak.t0 = t
        S.zprava('🛡️ Všichni schovaní! +1 🪙')
        S.odmena(S.COLS / 2, 2, '')
        return
      }
      ptak.cil = venku[Math.floor(Math.random() * venku.length)]
      ptak.faze = 'utok'; ptak.t0 = t
      S.zvuk('zluna')
    }
  } else if (ptak.faze === 'utok') {
    const m = ptak.cil
    const tx = m.x; const ty = m.y + 0.5
    const dx = tx - ptak.x; const dy = ty - ptak.y
    const vzd = Math.hypot(dx, dy)
    const v = 9 * dt
    ptak.smer = Math.sign(dx) || ptak.smer || 1
    if (vzd <= v || !mravenci.includes(m)) {
      if (mravenci.includes(m) && !m.doma && !kryta(S, m.r, m.c)) {
        mravenci = mravenci.filter(x => x !== m)
        ptak.nese = true
        S.zprava('😢 Žluna chytila mravence! Postav mu úkryt.')
        S.zvuk('smutek')
      } else {
        S.zprava('🛡️ Mravenec se schoval! +1 🪙')
        S.odmena(tx, ty - 0.5, '')
      }
      ptak.zbyva--
      if (ptak.zbyva > 0) { ptak.faze = 'varovani'; ptak.t0 = t - 1200; ptak.y = Math.min(ptak.y, 1) } else { ptak.faze = 'odlet'; ptak.t0 = t }
    } else {
      ptak.x += dx / vzd * v
      ptak.y += dy / vzd * v
    }
  } else {
    ptak.x += (ptak.smer || 1) * 6 * dt
    ptak.y -= 5 * dt
    if (ptak.y < -3) { ptak = null; dalsiPtak = pristiPtak(t) }
  }
}

export function kresliPtaka (ctx, S, t) {
  if (!ptak) return
  const px = S.ox + ptak.x * S.cell
  const py = S.oy + ptak.y * S.cell
  const L = Math.max(44, S.cell * 1.9)
  const utok = ptak.faze === 'utok'
  // stín na zemi při útoku – je vidět, kam pták míří
  if (ptak.faze === 'utok' && ptak.cil) {
    const sx = S.ox + ptak.cil.x * S.cell
    const sy = S.oy + (ptak.cil.y + 1) * S.cell
    const blizko = Math.max(0.2, 1 - Math.abs(sy - py) / (S.cell * 8))
    ctx.fillStyle = `rgba(0,0,0,${0.25 * blizko})`
    ctx.beginPath(); ctx.ellipse(sx, sy - 2, L * 0.45 * blizko + 6, L * 0.1, 0, 0, Math.PI * 2); ctx.fill()
  }
  ctx.save()
  ctx.translate(px, py)
  ctx.scale(ptak.smer || 1, 1)
  kresliDravce(ctx, L, { mav: utok ? 0.15 : Math.sin(t / 90), utok, nese: ptak.nese, t })
  ctx.restore()
}

export function vSuchu (S) {
  return mravenci.filter(m => m.doma || kryta(S, m.r, m.c)).length
}
export const pocetMravencu = () => mravenci.length
export const vsichniMravenci = () => mravenci

// ---------- Kreslení ----------
export function kresliMravence (ctx, S, t) {
  const L = Math.max(14, S.cell * 0.6)
  for (const m of mravenci) {
    if (m.doma) continue
    const px = S.ox + m.x * S.cell
    const py = S.oy + (m.y + 1) * S.cell - (m.plave ? S.cell * (0.35 + Math.sin(t / 250 + m.faze) * 0.06) : 0)
    ctx.save()
    ctx.translate(px, py)
    ctx.scale(m.smer || 1, 1)
    kresliMravenecTelo(ctx, L, { faze: m.faze, nese: m.nese, t, id: m.posun * 100 })
    ctx.restore()
    // zmrzlý mravenec – kostka ledu
    if (m.zmrzly) {
      ctx.fillStyle = 'rgba(190,230,255,.55)'
      ctx.strokeStyle = 'rgba(255,255,255,.9)'
      ctx.lineWidth = 1.5
      ctx.fillRect(px - L * 0.5, py - L * 0.6, L, L * 0.62)
      ctx.strokeRect(px - L * 0.5, py - L * 0.6, L, L * 0.62)
    }
    // mokrý mravenec – kapka nad hlavou
    if (m.mokry) {
      ctx.fillStyle = '#7cc8ff'
      ctx.beginPath()
      const ky = py - L * 0.75 + Math.sin(t / 120 + m.faze) * 2
      ctx.arc(px, ky, L * 0.09, 0, Math.PI * 2)
      ctx.moveTo(px - L * 0.09, ky)
      ctx.lineTo(px, ky - L * 0.2)
      ctx.lineTo(px + L * 0.09, ky)
      ctx.fill()
    }
  }
}
