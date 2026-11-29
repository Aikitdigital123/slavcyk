// 🎨 Postavičky – kreslené kódem (stínování, lesk, oči s odleskem, mrkání, chůze).
// Souřadnice: počátek u nohou (y = 0 je zem), postavička kouká doprava (+x).

const TAU = Math.PI * 2

function stin (ctx, sirka, a = 0.22) {
  ctx.fillStyle = `rgba(0,0,0,${a})`
  ctx.beginPath(); ctx.ellipse(0, 0, sirka, sirka * 0.16, 0, 0, TAU); ctx.fill()
}
function radial (ctx, x, y, r, svetla, tmava) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r * 1.1)
  g.addColorStop(0, svetla); g.addColorStop(1, tmava)
  return g
}
function oko (ctx, x, y, r, t, faze = 0, duhovka = '#111') {
  const mrk = ((t + faze * 997) % 3400) < 130
  if (mrk) {
    ctx.strokeStyle = '#111'; ctx.lineWidth = Math.max(1, r * 0.5)
    ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.stroke()
    return
  }
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill()
  ctx.fillStyle = duhovka; ctx.beginPath(); ctx.arc(x + r * 0.25, y + r * 0.05, r * 0.62, 0, TAU); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + r * 0.05, y - r * 0.3, r * 0.25, 0, TAU); ctx.fill()
}
function obrys (ctx, w = 1) { ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = w; ctx.stroke() }

// ---------- 🐜 MRAVENEC LESNÍ (rezavá hlava a hruď, černý zadeček) ----------
export function mravenec (ctx, L, { faze = 0, nese = false, t = 0, id = 0, cerveny = false } = {}) {
  stin(ctx, L * 0.42)
  const tmava = cerveny ? '#5a1a0c' : '#1c110a'
  const svetla = cerveny ? '#c2502a' : '#7a5232'
  const lw = Math.max(1, L * 0.045)
  // nohy (vzdálené tmavší, pak tělo, pak blízké)
  const noha = (n, blizka) => {
    const kx = (n - 1) * L * 0.07
    const krok = Math.sin(faze + n * Math.PI + (blizka ? Math.PI : 0))
    const zved = Math.max(0, Math.cos(faze + n * Math.PI + (blizka ? Math.PI : 0))) * L * 0.05
    const sx = kx; const sy = -L * 0.19
    const kolX = sx + (n - 1) * L * 0.17 + krok * L * 0.03; const kolY = -L * 0.25
    const nx = sx + (n - 1) * L * 0.26 + krok * L * 0.08; const ny = -zved
    ctx.strokeStyle = blizka ? tmava : '#3a2a1e'
    ctx.lineWidth = lw * 0.85
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(kolX, kolY); ctx.lineTo(nx, ny); ctx.stroke()
  }
  for (let n = 0; n < 3; n++) noha(n, false)
  // zadeček s proužky
  ctx.fillStyle = radial(ctx, -L * 0.3, -L * 0.24, L * 0.2, '#4a3a32', '#0e0806')
  ctx.beginPath(); ctx.ellipse(-L * 0.3, -L * 0.24, L * 0.22, L * 0.16, -0.15, 0, TAU); ctx.fill(); obrys(ctx)
  ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = lw * 0.7
  for (const dx of [-0.36, -0.27]) { ctx.beginPath(); ctx.ellipse(L * dx, -L * 0.24, L * 0.03, L * 0.14, -0.15, -1.2, 1.2); ctx.stroke() }
  // stopka
  ctx.fillStyle = tmava; ctx.beginPath(); ctx.arc(-L * 0.1, -L * 0.21, L * 0.04, 0, TAU); ctx.fill()
  // hruď
  ctx.fillStyle = radial(ctx, 0, -L * 0.22, L * 0.12, '#d0703a', '#6a2410')
  ctx.beginPath(); ctx.ellipse(0, -L * 0.22, L * 0.12, L * 0.075, 0.1, 0, TAU); ctx.fill(); obrys(ctx)
  for (let n = 0; n < 3; n++) noha(n, true)
  ctx.lineJoin = 'miter'; ctx.lineCap = 'butt'
  // hlava
  ctx.fillStyle = radial(ctx, L * 0.22, -L * 0.27, L * 0.11, '#c8622f', '#5a1e0c')
  ctx.beginPath(); ctx.ellipse(L * 0.22, -L * 0.27, L * 0.11, L * 0.1, 0, 0, TAU); ctx.fill(); obrys(ctx)
  oko(ctx, L * 0.27, -L * 0.3, L * 0.035, t, id)
  // kusadla
  ctx.strokeStyle = tmava; ctx.lineWidth = lw
  ctx.beginPath(); ctx.moveTo(L * 0.3, -L * 0.22); ctx.quadraticCurveTo(L * 0.38, -L * 0.2, L * 0.36, -L * 0.16); ctx.stroke()
  // tykadla s loktem
  const kyv = Math.sin(t / 160 + id) * L * 0.03
  ctx.lineWidth = lw * 0.8
  ctx.beginPath()
  ctx.moveTo(L * 0.24, -L * 0.36); ctx.lineTo(L * 0.28, -L * 0.52); ctx.lineTo(L * 0.42, -L * 0.5 + kyv)
  ctx.moveTo(L * 0.2, -L * 0.36); ctx.lineTo(L * 0.2, -L * 0.5); ctx.lineTo(L * 0.33, -L * 0.55 - kyv)
  ctx.stroke()
  // lesk
  ctx.fillStyle = 'rgba(255,255,255,.45)'
  ctx.beginPath(); ctx.ellipse(-L * 0.34, -L * 0.32, L * 0.06, L * 0.03, -0.4, 0, TAU); ctx.fill()
  // kostička cukru v kusadlech
  if (nese) {
    const s = L * 0.2
    ctx.save(); ctx.translate(L * 0.42, -L * 0.3); ctx.rotate(0.15)
    ctx.fillStyle = '#fff'; ctx.fillRect(-s / 2, -s / 2, s, s)
    ctx.fillStyle = '#dbe9f7'; ctx.fillRect(-s / 2, s * 0.2, s, s * 0.3)
    ctx.strokeStyle = 'rgba(80,110,140,.6)'; ctx.lineWidth = 1; ctx.strokeRect(-s / 2, -s / 2, s, s)
    ctx.restore()
  }
}

// ---------- 🦅 DRAVEC (kreslí se od středu těla) ----------
export function dravec (ctx, L, { mav = 0, utok = false, nese = false, t = 0 } = {}) {
  // žluna zelená: zelená záda, žlutý kostřec, červená čepička, černá maska, dlouhý zobák
  L *= 0.85
  const kridlo = (blizke) => {
    ctx.save()
    ctx.translate(-L * 0.02, -L * 0.04)
    const zakl = -Math.PI / 2 - 0.25 + mav * 0.9 * (utok ? 0.2 : 1)
    for (let n = 0; n < 6; n++) {
      const u = zakl - n * 0.18
      const delka = L * (0.58 - n * 0.05)
      ctx.save(); ctx.rotate(u + Math.PI / 2)
      const g = ctx.createLinearGradient(0, 0, 0, -delka)
      g.addColorStop(0, blizke ? '#7a9a2e' : '#5a7522')
      g.addColorStop(1, blizke ? '#3c4f18' : '#2c3a12')
      ctx.fillStyle = g
      ctx.beginPath(); ctx.ellipse(-L * 0.02 * n, -delka / 2, L * 0.065, delka / 2, 0, 0, TAU); ctx.fill()
      // světlé proužky na letkách
      ctx.fillStyle = 'rgba(230,240,190,.45)'
      for (let k = 1; k < 4; k++) ctx.fillRect(-L * 0.02 * n - L * 0.05, -delka * k / 4, L * 0.1, L * 0.012)
      ctx.restore()
    }
    ctx.fillStyle = blizke ? '#8aaa38' : '#647f28'
    ctx.beginPath(); ctx.ellipse(0, 0, L * 0.2, L * 0.1, zakl + Math.PI / 2 + 0.2, 0, TAU); ctx.fill()
    ctx.restore()
  }
  kridlo(false)
  // ocas
  for (let n = -1; n <= 1; n++) {
    ctx.save(); ctx.translate(-L * 0.26, L * 0.02); ctx.rotate(Math.PI + n * 0.18)
    ctx.fillStyle = '#3a4418'
    ctx.beginPath(); ctx.ellipse(L * 0.13, 0, L * 0.15, L * 0.04, 0, 0, TAU); ctx.fill()
    ctx.restore()
  }
  // nožky
  if (utok || nese) {
    ctx.strokeStyle = '#7d8a8f'; ctx.lineWidth = Math.max(2, L * 0.03)
    for (const dx of [0, L * 0.07]) { ctx.beginPath(); ctx.moveTo(dx, L * 0.08); ctx.lineTo(dx + L * 0.08, L * 0.22); ctx.stroke() }
  }
  // tělo: zelená záda, šedozelené bříško, žlutý kostřec
  ctx.fillStyle = radial(ctx, 0, 0, L * 0.25, '#9bbf45', '#4f6a1c')
  ctx.beginPath(); ctx.ellipse(0, 0, L * 0.28, L * 0.13, 0.05, 0, TAU); ctx.fill(); obrys(ctx)
  ctx.fillStyle = '#d6dca8'
  ctx.beginPath(); ctx.ellipse(L * 0.04, L * 0.05, L * 0.17, L * 0.07, 0.05, 0, TAU); ctx.fill()
  ctx.fillStyle = '#e8d23a'
  ctx.beginPath(); ctx.ellipse(-L * 0.2, -L * 0.02, L * 0.07, L * 0.06, 0, 0, TAU); ctx.fill()
  // hlava
  ctx.fillStyle = radial(ctx, L * 0.3, -L * 0.06, L * 0.12, '#a8c855', '#5c7a22')
  ctx.beginPath(); ctx.arc(L * 0.3, -L * 0.06, L * 0.11, 0, TAU); ctx.fill(); obrys(ctx)
  // červená čepička přes temeno až do týla
  ctx.fillStyle = '#d42a1e'
  ctx.beginPath(); ctx.ellipse(L * 0.27, -L * 0.15, L * 0.11, L * 0.05, -0.2, 0, TAU); ctx.fill()
  // černá maska kolem oka a vous
  ctx.fillStyle = '#151515'
  ctx.beginPath(); ctx.ellipse(L * 0.34, -L * 0.07, L * 0.06, L * 0.035, 0, 0, TAU); ctx.fill()
  ctx.beginPath(); ctx.ellipse(L * 0.33, -L * 0.01, L * 0.05, L * 0.015, 0.3, 0, TAU); ctx.fill()
  // dlouhý šedý zobák
  ctx.fillStyle = '#8a8f93'
  ctx.beginPath(); ctx.moveTo(L * 0.39, -L * 0.09); ctx.lineTo(L * 0.58, -L * 0.05); ctx.lineTo(L * 0.39, -L * 0.02); ctx.closePath(); ctx.fill(); obrys(ctx)
  // bělavé oko
  oko(ctx, L * 0.34, -L * 0.07, L * 0.024, t, 3, '#222')
  kridlo(true)
  if (nese) {
    ctx.save(); ctx.translate(L * 0.55, -L * 0.02); ctx.scale(0.7, 0.7)
    mravenec(ctx, L * 0.35, { t, faze: t / 60 })
    ctx.restore()
  }
}

// ---------- 🕳️ KRTEK (od středu těla) ----------
export function krtek (ctx, c, { t = 0, hrabe = true } = {}) {
  const kyv = Math.sin(t / 90) * c * 0.03
  // ocásek
  ctx.strokeStyle = '#e79aaa'; ctx.lineWidth = Math.max(1.5, c * 0.04)
  ctx.beginPath(); ctx.moveTo(-c * 0.42, kyv); ctx.quadraticCurveTo(-c * 0.55, -c * 0.05, -c * 0.58, c * 0.05); ctx.stroke()
  // tělo – sametová srst
  ctx.fillStyle = radial(ctx, -c * 0.05, kyv, c * 0.42, '#5d5d6b', '#22222a')
  ctx.beginPath(); ctx.ellipse(-c * 0.05, kyv, c * 0.44, c * 0.31, 0, 0, TAU); ctx.fill(); obrys(ctx)
  ctx.fillStyle = 'rgba(255,255,255,.16)'
  ctx.beginPath(); ctx.ellipse(-c * 0.12, -c * 0.15 + kyv, c * 0.24, c * 0.07, -0.15, 0, TAU); ctx.fill()
  // velké hrabací tlapky s drápky
  const hrab = hrabe ? Math.sin(t / 70) * c * 0.07 : 0
  for (const [x, y, s] of [[c * 0.24, c * 0.18 + hrab, 1], [c * 0.1, c * 0.24 - hrab, 0.9]]) {
    ctx.fillStyle = '#f4a6b4'
    ctx.beginPath(); ctx.ellipse(x, y, c * 0.13 * s, c * 0.08 * s, 0.5, 0, TAU); ctx.fill(); obrys(ctx)
    ctx.strokeStyle = '#f7f1e8'; ctx.lineWidth = Math.max(1, c * 0.02)
    for (let n = 0; n < 4; n++) { ctx.beginPath(); ctx.moveTo(x + c * 0.08 * s, y - c * 0.05 + n * c * 0.035); ctx.lineTo(x + c * 0.15 * s, y - c * 0.03 + n * c * 0.04); ctx.stroke() }
  }
  // hvězdicový čumáček
  const nx = c * 0.42; const ny = -c * 0.02 + kyv
  ctx.fillStyle = '#f08aa0'
  for (let n = 0; n < 8; n++) { const u = n * TAU / 8 + t / 400; ctx.beginPath(); ctx.arc(nx + Math.cos(u) * c * 0.06, ny + Math.sin(u) * c * 0.06, c * 0.03, 0, TAU); ctx.fill() }
  ctx.fillStyle = '#f7b5c2'; ctx.beginPath(); ctx.arc(nx, ny, c * 0.05, 0, TAU); ctx.fill()
  // drobné očko
  ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(c * 0.22, -c * 0.1 + kyv, c * 0.025, 0, TAU); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(c * 0.215, -c * 0.11 + kyv, c * 0.009, 0, TAU); ctx.fill()
}

// ---------- 🐭 MYŠICE LESNÍ ----------
export function mys (ctx, L, { faze = 0, nese = false, t = 0 } = {}) {
  stin(ctx, L * 0.36)
  // ocásek
  ctx.strokeStyle = '#e3a1ad'; ctx.lineWidth = Math.max(1.5, L * 0.035); ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(-L * 0.32, -L * 0.12)
  ctx.bezierCurveTo(-L * 0.55, -L * 0.05 + Math.sin(faze) * L * 0.06, -L * 0.62, -L * 0.3, -L * 0.75, -L * 0.22 + Math.sin(faze * 0.7) * L * 0.05)
  ctx.stroke(); ctx.lineCap = 'butt'
  // nožičky
  ctx.fillStyle = '#f1b6c2'
  for (const [x, f] of [[L * 0.14, 0], [-L * 0.2, Math.PI]]) {
    const k = Math.sin(faze + f) * L * 0.05
    ctx.beginPath(); ctx.ellipse(x + k, -L * 0.015, L * 0.05, L * 0.025, 0, 0, TAU); ctx.fill()
  }
  // tělo
  ctx.fillStyle = radial(ctx, -L * 0.04, -L * 0.17, L * 0.3, '#d29a5e', '#8a5528')
  ctx.beginPath(); ctx.ellipse(-L * 0.04, -L * 0.16, L * 0.32, L * 0.16, -0.05, 0, TAU); ctx.fill(); obrys(ctx)
  ctx.fillStyle = 'rgba(255,255,255,.5)'
  ctx.beginPath(); ctx.ellipse(-L * 0.02, -L * 0.07, L * 0.2, L * 0.05, 0, 0, TAU); ctx.fill()
  // hlava
  ctx.fillStyle = radial(ctx, L * 0.28, -L * 0.18, L * 0.14, '#d8a46a', '#8f5a2c')
  ctx.beginPath(); ctx.ellipse(L * 0.28, -L * 0.18, L * 0.15, L * 0.11, 0.35, 0, TAU); ctx.fill(); obrys(ctx)
  // ouško
  ctx.fillStyle = '#b07a48'; ctx.beginPath(); ctx.arc(L * 0.2, -L * 0.34, L * 0.11, 0, TAU); ctx.fill(); obrys(ctx)
  ctx.fillStyle = '#f2b2c0'; ctx.beginPath(); ctx.arc(L * 0.205, -L * 0.33, L * 0.055, 0, TAU); ctx.fill()
  oko(ctx, L * 0.31, -L * 0.22, L * 0.05, t, 7)
  // čumáček a vousky
  ctx.fillStyle = '#e8899b'; ctx.beginPath(); ctx.arc(L * 0.43, -L * 0.14, L * 0.03, 0, TAU); ctx.fill()
  ctx.strokeStyle = 'rgba(60,60,60,.6)'; ctx.lineWidth = 1
  ctx.beginPath()
  for (const dy of [-0.03, 0, 0.03]) { ctx.moveTo(L * 0.4, -L * 0.14); ctx.lineTo(L * 0.55, -L * 0.14 + L * dy * 2) }
  ctx.stroke()
  if (nese) {
    const s = L * 0.17
    ctx.fillStyle = '#fff'; ctx.fillRect(L * 0.42, -L * 0.13, s, s)
    ctx.strokeStyle = 'rgba(80,110,140,.6)'; ctx.strokeRect(L * 0.42, -L * 0.13, s, s)
  }
}

// ---------- 🐌 SLIMÁK ----------
export function slimak (ctx, L, { faze = 0, t = 0 } = {}) {
  // plzák: oranžovohnědý slimák bez ulity, se štítem na hřbetě
  stin(ctx, L * 0.42, 0.18)
  ctx.fillStyle = 'rgba(220,240,255,.45)'
  ctx.fillRect(-L * 0.95, -L * 0.015, L * 0.5, L * 0.025)
  const nat = 1 + Math.sin(faze * 0.5) * 0.06
  const g = ctx.createLinearGradient(0, -L * 0.26, 0, 0)
  g.addColorStop(0, '#e07a2e'); g.addColorStop(1, '#a8471a')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.moveTo(-L * 0.5 * nat, 0); ctx.lineTo(L * 0.34 * nat, 0)
  ctx.quadraticCurveTo(L * 0.48 * nat, -L * 0.02, L * 0.4 * nat, -L * 0.16)
  ctx.bezierCurveTo(L * 0.3, -L * 0.3, -L * 0.1, -L * 0.3, -L * 0.5 * nat, -L * 0.04)
  ctx.closePath(); ctx.fill(); obrys(ctx)
  // vrásky na těle
  ctx.strokeStyle = 'rgba(90,30,8,.35)'; ctx.lineWidth = 1
  for (let n = 0; n < 6; n++) { const x = -L * 0.42 + n * L * 0.08; ctx.beginPath(); ctx.moveTo(x, -L * 0.04); ctx.lineTo(x + L * 0.03, -L * 0.14); ctx.stroke() }
  // štít s dýchacím otvorem
  ctx.fillStyle = radial(ctx, L * 0.14, -L * 0.2, L * 0.14, '#f0954a', '#b4501e')
  ctx.beginPath(); ctx.ellipse(L * 0.14, -L * 0.18, L * 0.16, L * 0.09, -0.08, 0, TAU); ctx.fill(); obrys(ctx)
  ctx.fillStyle = '#5a1e08'; ctx.beginPath(); ctx.arc(L * 0.06, -L * 0.14, L * 0.02, 0, TAU); ctx.fill()
  // lesk
  ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = Math.max(1, L * 0.02)
  ctx.beginPath(); ctx.moveTo(-L * 0.35, -L * 0.1); ctx.quadraticCurveTo(-L * 0.05, -L * 0.2, L * 0.25, -L * 0.24); ctx.stroke()
  // tykadla s očima
  const k = Math.sin(t / 300) * L * 0.03
  ctx.strokeStyle = '#c2602a'; ctx.lineWidth = Math.max(1.5, L * 0.035); ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(L * 0.38 * nat, -L * 0.14); ctx.lineTo(L * 0.5 * nat + k, -L * 0.4)
  ctx.moveTo(L * 0.32 * nat, -L * 0.14); ctx.lineTo(L * 0.37 * nat - k, -L * 0.38); ctx.stroke(); ctx.lineCap = 'butt'
  oko(ctx, L * 0.5 * nat + k, -L * 0.41, L * 0.035, t, 11)
  oko(ctx, L * 0.37 * nat - k, -L * 0.39, L * 0.03, t, 11)
}

// ---------- 🐦 STRAKAPOUD (od středu těla, sedí bokem na kmeni) ----------
export function datel (ctx, L, { klove = 0, mav = null, t = 0 } = {}) {
  // ocas jako opěrka
  ctx.fillStyle = '#1a1a1a'
  ctx.beginPath(); ctx.moveTo(-L * 0.02, L * 0.2); ctx.lineTo(-L * 0.1, L * 0.5); ctx.lineTo(L * 0.06, L * 0.48); ctx.closePath(); ctx.fill()
  // křídlo při letu
  if (mav !== null) {
    ctx.save(); ctx.translate(-L * 0.04, -L * 0.1); ctx.rotate(-0.6 - Math.sin(mav) * 0.7)
    ctx.fillStyle = '#1f1f1f'; ctx.beginPath(); ctx.ellipse(-L * 0.2, 0, L * 0.26, L * 0.09, 0, 0, TAU); ctx.fill()
    ctx.fillStyle = '#fff'
    for (let n = 0; n < 3; n++) ctx.fillRect(-L * (0.36 - n * 0.1), -L * 0.02, L * 0.05, L * 0.04)
    ctx.restore()
  }
  // tělo
  ctx.fillStyle = radial(ctx, 0, 0, L * 0.3, '#3a3a3a', '#0d0d0d')
  ctx.beginPath(); ctx.ellipse(0, 0, L * 0.16, L * 0.3, 0.15, 0, TAU); ctx.fill(); obrys(ctx)
  ctx.fillStyle = '#f4f4f0'
  ctx.beginPath(); ctx.ellipse(L * 0.07, L * 0.04, L * 0.08, L * 0.21, 0.15, 0, TAU); ctx.fill()
  // bílé skvrny na křídle
  if (mav === null) { ctx.fillStyle = '#fff'; for (let n = 0; n < 3; n++) ctx.fillRect(-L * 0.1, -L * 0.1 + n * L * 0.09, L * 0.06, L * 0.04) }
  // červené peří pod ocasem
  ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.ellipse(L * 0.03, L * 0.25, L * 0.06, L * 0.05, 0.2, 0, TAU); ctx.fill()
  // pařátky na kmeni
  ctx.strokeStyle = '#555'; ctx.lineWidth = Math.max(1.5, L * 0.025)
  ctx.beginPath(); ctx.moveTo(L * 0.08, L * 0.22); ctx.lineTo(L * 0.17, L * 0.25); ctx.moveTo(L * 0.06, L * 0.12); ctx.lineTo(L * 0.16, L * 0.14); ctx.stroke()
  // hlava (kývá při klování)
  const hx = L * 0.1 + klove * L * 0.09
  ctx.fillStyle = radial(ctx, hx, -L * 0.32, L * 0.13, '#3a3a3a', '#0d0d0d')
  ctx.beginPath(); ctx.arc(hx, -L * 0.32, L * 0.13, 0, TAU); ctx.fill(); obrys(ctx)
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(hx + L * 0.02, -L * 0.27, L * 0.09, L * 0.04, 0, 0, TAU); ctx.fill()
  ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.ellipse(hx - L * 0.1, -L * 0.36, L * 0.06, L * 0.05, -0.3, 0, TAU); ctx.fill()
  oko(ctx, hx + L * 0.05, -L * 0.34, L * 0.035, t, 5)
  ctx.fillStyle = '#6b6b6b'
  ctx.beginPath(); ctx.moveTo(hx + L * 0.11, -L * 0.37); ctx.lineTo(hx + L * 0.34, -L * 0.32); ctx.lineTo(hx + L * 0.11, -L * 0.28); ctx.closePath(); ctx.fill(); obrys(ctx)
}

// ---------- 🕷️ KŘIŽÁK (od středu těla) ----------
export function pavouk (ctx, L, { faze = 0, t = 0 } = {}) {
  ctx.strokeStyle = '#4a2e14'; ctx.lineWidth = Math.max(1.5, L * 0.045); ctx.lineCap = 'round'
  for (const s of [-1, 1]) {
    for (let n = 0; n < 4; n++) {
      const u = -0.55 + n * 0.37 + Math.sin(faze + n * 1.3) * 0.08
      const kx = s * L * 0.42; const ky = (u - 0.25) * L * 0.6
      ctx.beginPath(); ctx.moveTo(s * L * 0.1, -L * 0.05 + n * L * 0.04)
      ctx.lineTo(kx, ky); ctx.lineTo(s * L * 0.62, ky + L * 0.38); ctx.stroke()
    }
  }
  ctx.lineCap = 'butt'
  // zadeček s chlupy a vzorem
  ctx.fillStyle = radial(ctx, 0, -L * 0.25, L * 0.3, '#b07a3a', '#4a2a10')
  ctx.beginPath(); ctx.ellipse(0, -L * 0.25, L * 0.27, L * 0.3, 0, 0, TAU); ctx.fill()
  ctx.strokeStyle = 'rgba(90,70,55,.8)'; ctx.lineWidth = 1
  for (let n = 0; n < 14; n++) {
    const u = n * TAU / 14
    ctx.beginPath(); ctx.moveTo(Math.cos(u) * L * 0.26, -L * 0.25 + Math.sin(u) * L * 0.29); ctx.lineTo(Math.cos(u) * L * 0.32, -L * 0.25 + Math.sin(u) * L * 0.35); ctx.stroke()
  }
  ctx.fillStyle = '#fff7e8'
  for (const [x, y] of [[0, -0.44], [0, -0.36], [0, -0.28], [0, -0.2], [0, -0.12], [-0.09, -0.3], [-0.17, -0.31], [0.09, -0.3], [0.17, -0.31]]) { ctx.beginPath(); ctx.arc(x * L, y * L, L * 0.032, 0, TAU); ctx.fill() }
  // hlavohruď s očima
  ctx.fillStyle = radial(ctx, 0, L * 0.1, L * 0.16, '#8a5a2a', '#3a200c')
  ctx.beginPath(); ctx.arc(0, L * 0.1, L * 0.16, 0, TAU); ctx.fill()
  oko(ctx, -L * 0.06, L * 0.14, L * 0.045, t, 2)
  oko(ctx, L * 0.06, L * 0.14, L * 0.045, t, 2)
  ctx.fillStyle = '#fff'
  ctx.beginPath(); ctx.arc(-L * 0.11, L * 0.07, L * 0.02, 0, TAU); ctx.arc(L * 0.11, L * 0.07, L * 0.02, 0, TAU); ctx.fill()
}

// ---------- 🐛 TERMIT ----------
export function termit (ctx, L, u) {
  // kůrovec (lýkožrout): malý tmavě hnědý válcovitý brouk
  ctx.save(); ctx.rotate(u)
  ctx.strokeStyle = '#2a1a0e'; ctx.lineWidth = 1
  ctx.beginPath()
  for (let n = -1; n <= 1; n++) { ctx.moveTo(n * L * 0.1, 0); ctx.lineTo(n * L * 0.14, L * 0.15); ctx.moveTo(n * L * 0.1, 0); ctx.lineTo(n * L * 0.14, -L * 0.15) }
  ctx.stroke()
  ctx.fillStyle = radial(ctx, -L * 0.05, 0, L * 0.2, '#8a5a32', '#2e1a0c')
  ctx.beginPath(); ctx.ellipse(-L * 0.05, 0, L * 0.22, L * 0.1, 0, 0, TAU); ctx.fill()
  ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.moveTo(-L * 0.25, 0); ctx.lineTo(L * 0.1, 0); ctx.stroke()
  ctx.fillStyle = '#1e120a'
  ctx.beginPath(); ctx.arc(L * 0.2, 0, L * 0.07, 0, TAU); ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-L * 0.15, -L * 0.06, L * 0.12, L * 0.02)
  ctx.restore()
}

// ---------- 🐜 MRAVENIŠTĚ (počátek uprostřed dole) ----------
function nahoda (seed) { let s = (seed * 9301 + 49297) % 233280 || 1; return () => (s = (s * 9301 + 49297) % 233280) / 233280 }
export function mraveniste (ctx, c, { seed = 1, t = 0 } = {}) {
  const W = c * 0.92; const H = c * 0.86
  const r = nahoda(seed * 7 + 3)
  stin(ctx, W * 1.05, 0.25)
  const kopec = () => {
    ctx.beginPath()
    ctx.moveTo(-W, 0)
    ctx.bezierCurveTo(-W * 0.82, -H * 0.5, -W * 0.5, -H * 0.98, -W * 0.08, -H)
    ctx.quadraticCurveTo(W * 0.08, -H * 1.04, W * 0.2, -H * 0.96)
    ctx.bezierCurveTo(W * 0.55, -H * 0.9, W * 0.85, -H * 0.45, W, 0)
    ctx.closePath()
  }
  // tělo kupy
  const g = ctx.createLinearGradient(0, -H, 0, 0)
  g.addColorStop(0, '#c08d55'); g.addColorStop(0.5, '#96643a'); g.addColorStop(1, '#5e3a1c')
  kopec(); ctx.fillStyle = g; ctx.fill()
  ctx.save(); kopec(); ctx.clip()
  // jehličí a větvičky
  const JEH = ['#d9b77c', '#a6763f', '#7a4a22', '#e8cf9c', '#8c5a2c']
  ctx.lineCap = 'round'
  for (let n = 0; n < 110; n++) {
    const x = (r() * 2 - 1) * W; const y = -r() * H
    const d = c * (0.06 + r() * 0.1); const u = r() * Math.PI
    ctx.strokeStyle = JEH[Math.floor(r() * JEH.length)]
    ctx.lineWidth = Math.max(1, c * (0.012 + r() * 0.014))
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(u) * d, y + Math.sin(u) * d * 0.6); ctx.stroke()
  }
  // zrníčka hlíny
  for (let n = 0; n < 80; n++) {
    ctx.fillStyle = r() < 0.5 ? 'rgba(60,35,15,.55)' : 'rgba(235,210,170,.5)'
    ctx.beginPath(); ctx.arc((r() * 2 - 1) * W, -r() * H, c * (0.008 + r() * 0.014), 0, TAU); ctx.fill()
  }
  // světlo zleva, stín zprava
  const sv = ctx.createRadialGradient(-W * 0.35, -H * 0.75, c * 0.05, -W * 0.2, -H * 0.5, W * 1.3)
  sv.addColorStop(0, 'rgba(255,235,200,.35)'); sv.addColorStop(0.5, 'rgba(255,235,200,0)'); sv.addColorStop(1, 'rgba(40,20,5,.45)')
  ctx.fillStyle = sv; ctx.fillRect(-W, -H * 1.1, W * 2, H * 1.1)
  ctx.restore()
  kopec(); ctx.strokeStyle = 'rgba(60,32,12,.55)'; ctx.lineWidth = Math.max(1, c * 0.02); ctx.stroke()
  // vchody
  for (const [x, y, rx] of [[-W * 0.12, -H * 0.42, c * 0.1], [W * 0.42, -H * 0.2, c * 0.065]]) {
    ctx.fillStyle = 'rgba(255,225,180,.45)'
    ctx.beginPath(); ctx.ellipse(x, y - rx * 0.25, rx * 1.15, rx * 0.75, 0, Math.PI, TAU); ctx.fill()
    const d = ctx.createRadialGradient(x, y + rx * 0.2, 0, x, y, rx)
    d.addColorStop(0, '#0d0602'); d.addColorStop(1, '#3a1f0c')
    ctx.fillStyle = d; ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.68, 0, 0, TAU); ctx.fill()
  }
  // trsy trávy u paty
  ctx.lineCap = 'round'
  for (const zakl of [-W * 0.95, W * 0.9]) {
    for (let n = 0; n < 5; n++) {
      const x = zakl + (n - 2) * c * 0.04
      const kyv = Math.sin(t / 700 + n + zakl) * c * 0.03
      ctx.strokeStyle = n % 2 ? '#4caf50' : '#2e7d32'; ctx.lineWidth = Math.max(1.2, c * 0.025)
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x + kyv * 0.5, -c * 0.1, x + kyv + (n - 2) * c * 0.02, -c * (0.16 + (n % 3) * 0.04)); ctx.stroke()
    }
  }
  ctx.lineCap = 'butt'
}

// ---------- 🧑‍🌾 STRAŠÁK (počátek uprostřed dole) ----------
export function strasak (ctx, c, { t = 0 } = {}) {
  stin(ctx, c * 0.3, 0.2)
  ctx.save()
  ctx.rotate(Math.sin(t / 900) * 0.035)
  // tyč
  const tg = ctx.createLinearGradient(-c * 0.05, 0, c * 0.05, 0)
  tg.addColorStop(0, '#9a6c40'); tg.addColorStop(1, '#5e3c1e')
  ctx.fillStyle = tg; ctx.fillRect(-c * 0.045, -c * 1.05, c * 0.09, c * 1.05)
  // příčka a sláma v rukávech
  ctx.fillStyle = '#7a5230'; ctx.fillRect(-c * 0.48, -c * 0.8, c * 0.96, c * 0.06)
  ctx.lineCap = 'round'
  for (const s of [-1, 1]) {
    for (let n = 0; n < 6; n++) {
      ctx.strokeStyle = n % 2 ? '#e8c96a' : '#c9a443'; ctx.lineWidth = Math.max(1, c * 0.018)
      const u = (n - 2.5) * 0.18
      ctx.beginPath(); ctx.moveTo(s * c * 0.42, -c * 0.77); ctx.lineTo(s * c * (0.42 + Math.cos(u) * 0.13), -c * 0.77 + Math.sin(u) * c * 0.12); ctx.stroke()
    }
  }
  // kostkovaná košile
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(-c * 0.38, -c * 0.86); ctx.lineTo(c * 0.38, -c * 0.86); ctx.lineTo(c * 0.42, -c * 0.72)
  ctx.lineTo(c * 0.2, -c * 0.7); ctx.lineTo(c * 0.24, -c * 0.38); ctx.lineTo(-c * 0.24, -c * 0.38); ctx.lineTo(-c * 0.2, -c * 0.7)
  ctx.lineTo(-c * 0.42, -c * 0.72); ctx.closePath()
  ctx.fillStyle = '#b8352a'; ctx.fill()
  ctx.clip()
  ctx.fillStyle = 'rgba(30,60,140,.45)'
  for (let x = -c * 0.45; x < c * 0.45; x += c * 0.12) ctx.fillRect(x, -c, c * 0.05, c)
  for (let y = -c * 0.9; y < -c * 0.35; y += c * 0.12) ctx.fillRect(-c * 0.5, y, c, c * 0.05)
  ctx.fillStyle = 'rgba(255,240,210,.25)'
  for (let x = -c * 0.42; x < c * 0.45; x += c * 0.12) ctx.fillRect(x, -c, c * 0.012, c)
  ctx.restore()
  ctx.strokeStyle = 'rgba(60,15,10,.5)'; ctx.lineWidth = 1
  ctx.beginPath(); ctx.moveTo(0, -c * 0.84); ctx.lineTo(0, -c * 0.4); ctx.stroke()
  ctx.fillStyle = '#f2e6c8'
  for (const y of [-0.76, -0.64, -0.52]) { ctx.beginPath(); ctx.arc(c * 0.03, c * y, c * 0.018, 0, TAU); ctx.fill() }
  // sláma pod košilí
  for (let n = 0; n < 7; n++) {
    ctx.strokeStyle = n % 2 ? '#e8c96a' : '#c9a443'; ctx.lineWidth = Math.max(1, c * 0.018)
    const x = (n - 3) * c * 0.06
    ctx.beginPath(); ctx.moveTo(x, -c * 0.39); ctx.lineTo(x * 1.2, -c * (0.27 + (n % 3) * 0.02)); ctx.stroke()
  }
  // hlava z pytloviny
  const hy = -c * 1.0
  const hg = ctx.createRadialGradient(-c * 0.06, hy - c * 0.06, c * 0.02, 0, hy, c * 0.2)
  hg.addColorStop(0, '#efdcb2'); hg.addColorStop(1, '#bfa476')
  ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(0, hy, c * 0.17, c * 0.18, 0, 0, TAU); ctx.fill()
  ctx.strokeStyle = 'rgba(90,60,30,.5)'; ctx.lineWidth = 1; ctx.stroke()
  // provázek u krku
  ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = Math.max(1.5, c * 0.025)
  ctx.beginPath(); ctx.moveTo(-c * 0.1, hy + c * 0.16); ctx.lineTo(c * 0.1, hy + c * 0.16); ctx.stroke()
  // obličej – křížkové oči, prošitá pusa
  ctx.strokeStyle = '#2b1d12'; ctx.lineWidth = Math.max(1.2, c * 0.022)
  for (const s of [-1, 1]) {
    const ex = s * c * 0.07; const ey = hy - c * 0.03
    ctx.beginPath(); ctx.moveTo(ex - c * 0.03, ey - c * 0.03); ctx.lineTo(ex + c * 0.03, ey + c * 0.03); ctx.moveTo(ex + c * 0.03, ey - c * 0.03); ctx.lineTo(ex - c * 0.03, ey + c * 0.03); ctx.stroke()
  }
  ctx.beginPath(); ctx.arc(0, hy + c * 0.02, c * 0.08, 0.3, Math.PI - 0.3); ctx.stroke()
  for (let n = -2; n <= 2; n++) { ctx.beginPath(); ctx.moveTo(n * c * 0.03, hy + c * 0.08); ctx.lineTo(n * c * 0.03, hy + c * 0.12); ctx.stroke() }
  // klobouk
  ctx.fillStyle = '#5a3a1e'
  ctx.beginPath(); ctx.ellipse(0, hy - c * 0.14, c * 0.3, c * 0.055, -0.05, 0, TAU); ctx.fill()
  const kg = ctx.createLinearGradient(0, hy - c * 0.34, 0, hy - c * 0.14)
  kg.addColorStop(0, '#7a5230'); kg.addColorStop(1, '#4a2f18')
  ctx.fillStyle = kg
  ctx.beginPath(); ctx.moveTo(-c * 0.15, hy - c * 0.15); ctx.lineTo(-c * 0.12, hy - c * 0.33); ctx.quadraticCurveTo(0, hy - c * 0.37, c * 0.12, hy - c * 0.33); ctx.lineTo(c * 0.15, hy - c * 0.15); ctx.closePath(); ctx.fill()
  ctx.fillStyle = '#b8352a'; ctx.fillRect(-c * 0.145, hy - c * 0.2, c * 0.29, c * 0.04)
  ctx.lineCap = 'butt'
  ctx.restore()
}
