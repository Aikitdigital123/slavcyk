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

export function smazMravence () {
  mravenci = []
  ptak = null
  casLihnuti.clear()
  doneseno.clear()
}

// ---------- Mapa světa pro mravence ----------
const nehmotne = t => t === 'mraveniste'
export function pevna (S, r, c) {
  if (c < 0 || c >= S.COLS || r >= S.ROWS) return true
  if (r < 0) return false
  const k = S.mrizka[r * S.COLS + c]
  return !!k && !nehmotne(k.t)
}
export const volna = (S, r, c) => c >= 0 && c < S.COLS && r >= 0 && r < S.ROWS && !pevna(S, r, c)
export function dopad (S, r, c) {
  while (r < S.ROWS - 1 && !pevna(S, r + 1, c)) r++
  return r
}
export function kryta (S, r, c) {
  for (let rr = r - 1; rr >= 0; rr--) if (pevna(S, rr, c)) return true
  return false
}
const jeCukr = (S, r, c) => c >= 0 && c < S.COLS && r >= 0 && r < S.ROWS && S.mrizka[r * S.COLS + c]?.t === 'cukr'
const vedleCukru = (S, r, c) => jeCukr(S, r, c - 1) || jeCukr(S, r, c + 1) || jeCukr(S, r + 1, c)

export function sousede (S, r, c) {
  const out = []
  for (const d of [-1, 1]) {
    const nc = c + d
    if (volna(S, r, nc)) out.push([dopad(S, r, nc), nc]) // dál po rovině nebo dolů
    else if (pevna(S, r, nc) && volna(S, r - 1, nc) && volna(S, r - 1, c)) out.push([r - 1, nc]) // schod nahoru
  }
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
  if (!pevna(S, m.r + 1, m.c)) { m.tr = dopad(S, m.r, m.c); m.tc = m.c; return }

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
    S.odmena(m.c + 0.5, m.r, '+1 🪙 🍬')
    return
  }
  if (!m.nese) {
    for (const [r, c] of [[m.r, m.c - 1], [m.r, m.c + 1], [m.r + 1, m.c]]) {
      if (jeCukr(S, r, c)) {
        const i = r * S.COLS + c
        const k = S.mrizka[i]
        k.hp = (k.hp ?? CUKR_KOUSKU) - 1
        if (k.hp <= 0) { S.mrizka[i] = null; S.snezeno(c + 0.5, r + 0.5) }
        m.nese = true
        m.ceka = 0.5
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
    if (S.mrizka[m.domov]?.t === 'mraveniste') return true
    S.poof(m.x, m.y + 0.8)
    return false
  })

  // líhnutí z mravenišť
  S.mrizka.forEach((k, i) => {
    if (k?.t !== 'mraveniste') return
    const limit = Math.min(8, 3 + Math.floor((doneseno.get(i) || 0) / 3))
    const pocet = mravenci.filter(m => m.domov === i).length
    if (pocet < limit && mravenci.length < MAX_CELKEM && t - (casLihnuti.get(i) || -1e9) > 2200) {
      casLihnuti.set(i, t)
      const r = Math.floor(i / S.COLS); const c = i % S.COLS
      mravenci.push({ r, c, tr: r, tc: c, x: c + 0.5, y: r, domov: i, smer: Math.random() < 0.5 ? -1 : 1, ceka: 0.3, nese: false, doma: false, faze: Math.random() * 10, posun: (Math.random() - 0.5) * 0.3 })
    }
  })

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
    if (m.uvizl || m.plave || m.zmrzly) { m.faze += dt * (m.uvizl ? 22 : 0); continue }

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

export function aktualizujPtaka (S, t, dt) {
  if (!dalsiPtak) dalsiPtak = t + 15000
  if (!ptak) {
    if (t < dalsiPtak || S.bourka) return
    const venku = mravenci.filter(m => !m.doma && !kryta(S, m.r, m.c))
    if (!venku.length) { dalsiPtak = t + 5000; return }
    ptak = { faze: 'varovani', t0: t, x: -2, y: 1, cil: null }
    S.zvuk('krik')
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
      S.zvuk('krik')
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
        S.zprava('😢 Pták chytil mravence! Postav mu úkryt.')
        S.zvuk('smutek')
      } else {
        S.zprava('🛡️ Mravenec se schoval! +1 🪙')
        S.odmena(tx, ty - 0.5, '')
      }
      ptak.faze = 'odlet'; ptak.t0 = t
    } else {
      ptak.x += dx / vzd * v
      ptak.y += dy / vzd * v
    }
  } else {
    ptak.x += (ptak.smer || 1) * 6 * dt
    ptak.y -= 5 * dt
    if (ptak.y < -3) { ptak = null; dalsiPtak = t + 20000 + Math.random() * 15000 }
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
  const mav = utok ? 0.15 : Math.sin(t / 90)
  ctx.fillStyle = '#5b3a1e'
  // křídla
  ctx.beginPath()
  ctx.moveTo(-L * 0.1, 0)
  ctx.quadraticCurveTo(-L * 0.3, -L * 0.5 * mav - L * 0.1, -L * 0.65, -L * 0.45 * mav)
  ctx.quadraticCurveTo(-L * 0.3, L * 0.05, L * 0.05, L * 0.05)
  ctx.moveTo(L * 0.05, 0)
  ctx.quadraticCurveTo(L * 0.25, -L * 0.5 * mav - L * 0.1, L * 0.55, -L * 0.45 * mav)
  ctx.quadraticCurveTo(L * 0.25, L * 0.05, -L * 0.05, L * 0.05)
  ctx.fill()
  // tělo, ocas, hlava
  ctx.fillStyle = '#7a4e2a'
  ctx.beginPath(); ctx.ellipse(0, L * 0.05, L * 0.28, L * 0.11, 0, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.moveTo(-L * 0.25, L * 0.02); ctx.lineTo(-L * 0.45, -L * 0.04); ctx.lineTo(-L * 0.45, L * 0.14); ctx.fill()
  ctx.fillStyle = '#f2e6d0'
  ctx.beginPath(); ctx.arc(L * 0.28, 0, L * 0.1, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#f2b51d'
  ctx.beginPath(); ctx.moveTo(L * 0.36, -L * 0.02); ctx.lineTo(L * 0.46, L * 0.03); ctx.lineTo(L * 0.36, L * 0.05); ctx.fill()
  ctx.fillStyle = '#111'
  ctx.beginPath(); ctx.arc(L * 0.31, -L * 0.03, L * 0.025, 0, Math.PI * 2); ctx.fill()
  // ulovený mravenec v drápech
  if (ptak.nese) {
    ctx.fillStyle = '#2b1a10'
    ctx.beginPath(); ctx.ellipse(0, L * 0.22, L * 0.1, L * 0.05, 0, 0, Math.PI * 2); ctx.fill()
  }
  ctx.restore()
}

export function vSuchu (S) {
  return mravenci.filter(m => kryta(S, m.r, m.c)).length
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
    // nohy
    ctx.strokeStyle = '#2b1a10'
    ctx.lineWidth = Math.max(1, L * 0.06)
    ctx.beginPath()
    for (let n = -1; n <= 1; n++) {
      const kmit = Math.sin(m.faze + n * 2) * L * 0.08
      ctx.moveTo(n * L * 0.1, -L * 0.17)
      ctx.lineTo(n * L * 0.18 + kmit, 0)
    }
    // tykadla
    ctx.moveTo(L * 0.3, -L * 0.25)
    ctx.lineTo(L * 0.42, -L * 0.42 + Math.sin(t / 150 + m.faze) * L * 0.03)
    ctx.moveTo(L * 0.28, -L * 0.26)
    ctx.lineTo(L * 0.34, -L * 0.44)
    ctx.stroke()
    // tělo
    ctx.fillStyle = '#2b1a10'
    ctx.beginPath(); ctx.ellipse(-L * 0.26, -L * 0.2, L * 0.2, L * 0.14, -0.2, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.ellipse(0, -L * 0.19, L * 0.11, L * 0.08, 0, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.arc(L * 0.24, -L * 0.22, L * 0.09, 0, Math.PI * 2); ctx.fill()
    // lesk
    ctx.fillStyle = 'rgba(255,255,255,.35)'
    ctx.beginPath(); ctx.arc(-L * 0.3, -L * 0.27, L * 0.05, 0, Math.PI * 2); ctx.fill()
    // kousek cukru
    if (m.nese) {
      ctx.fillStyle = '#ffffff'
      ctx.strokeStyle = '#c9d6e3'
      ctx.lineWidth = 1
      const s = L * 0.2
      ctx.fillRect(L * 0.3, -L * 0.42, s, s)
      ctx.strokeRect(L * 0.3, -L * 0.42, s, s)
    }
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
