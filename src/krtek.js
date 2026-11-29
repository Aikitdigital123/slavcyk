// 🐹 Krtek – podhrabe se pod zemí k mraveništi a rozhrabe ho.
// Ochrana: mraveniště postavené na kameni, cihle nebo zlatě – krtek narazí a odejde.

const TVRDE = new Set(['kamen', 'cihla', 'zlato'])
let krtek = null
let dalsi = 0

export function smazKrtka () { krtek = null }
export const krtekVaruje = () => !!krtek && krtek.faze === 'jde'

export function aktualizujKrtka (S, t, dt) {
  if (!dalsi) dalsi = t + 45000
  if (!krtek) {
    if (t < dalsi) return
    const hnizda = []
    S.mrizka.forEach((k, i) => { if (k?.t === 'mraveniste') hnizda.push(i) })
    if (!hnizda.length) { dalsi = t + 10000; return }
    const cilI = hnizda[Math.floor(Math.random() * hnizda.length)]
    const ra = Math.floor(cilI / S.COLS); const ca = cilI % S.COLS
    // přichází ze vzdálenější strany, ať je čas mraveniště ochránit
    const start = ca < S.COLS / 2 ? S.COLS + 1 : -2
    krtek = { faze: 'jde', cilI, ra, ca, rk: Math.min(S.ROWS - 1, ra + 1), x: start, smer: Math.sign(ca + 0.5 - start), t0: t, dalsiPrach: 0 }
    S.zvuk('krtek')
    return
  }

  const k = krtek
  if (k.faze === 'jde') {
    if (S.mrizka[k.cilI]?.t !== 'mraveniste') { k.faze = 'odchod'; k.smer = -k.smer; return }
    k.x += k.smer * 1.3 * dt
    if (t > k.dalsiPrach) { k.dalsiPrach = t + 350; S.prachG(k.x, k.rk, '#7a4e25', 4) }
    const cil = k.ca + 0.5
    if ((k.smer > 0 && k.x >= cil) || (k.smer < 0 && k.x <= cil)) {
      k.x = cil
      const pod = k.ra + 1 < S.ROWS ? S.mrizka[(k.ra + 1) * S.COLS + k.ca] : null
      if (pod && TVRDE.has(pod.t)) {
        k.faze = 'bonk'; k.t0 = t
        S.zvuk('bonk')
        S.zprava('🛡️ Krtek narazil na kámen! +1 🪙')
        S.odmena(k.ca + 0.5, k.ra, '')
      } else {
        S.mrizka[k.cilI] = null
        k.faze = 'vylez'; k.t0 = t
        S.prachG(k.ca + 0.5, k.ra + 0.5, '#9a6a3a', 18)
        S.zvuk('bourat')
        S.zprava('🕳️ Krtek rozhrabal mraveniště! Dej ho na kámen.')
        S.zmena()
      }
    }
  } else if (k.faze === 'bonk' || k.faze === 'vylez') {
    if (t - k.t0 > 1600) { k.faze = 'odchod'; k.smer = -k.smer }
  } else {
    k.x += k.smer * 3 * dt
    if (k.x < -3 || k.x > S.COLS + 3) { krtek = null; dalsi = t + 60000 + Math.random() * 30000 }
  }
}

export function kresliKrtka (ctx, S, t) {
  if (!krtek) return
  const k = krtek
  const c = S.cell
  const venku = k.faze === 'vylez'
  const px = S.ox + k.x * c
  const py = venku ? S.oy + (k.ra + 0.75) * c : S.oy + (k.rk + 0.5) * c
  ctx.save()
  ctx.translate(px, py)
  ctx.scale(k.smer || 1, 1)
  const kyv = Math.sin(t / 90) * c * 0.03
  // tunel (tmavší díra kolem krtka)
  if (!venku) {
    ctx.fillStyle = 'rgba(40,22,8,.55)'
    ctx.beginPath(); ctx.ellipse(0, 0, c * 0.62, c * 0.42, 0, 0, Math.PI * 2); ctx.fill()
  }
  // tělo
  ctx.fillStyle = '#3f3f48'
  ctx.beginPath(); ctx.ellipse(-c * 0.05, kyv, c * 0.42, c * 0.3, 0, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,.18)'
  ctx.beginPath(); ctx.ellipse(-c * 0.12, -c * 0.12 + kyv, c * 0.2, c * 0.07, -0.2, 0, Math.PI * 2); ctx.fill()
  // tlapky
  ctx.fillStyle = '#f4a6b4'
  const hrab = Math.sin(t / 70) * c * 0.06
  ctx.beginPath(); ctx.ellipse(c * 0.25, c * 0.2 + hrab, c * 0.1, c * 0.06, 0.4, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.ellipse(c * 0.12, c * 0.24 - hrab, c * 0.1, c * 0.06, 0.4, 0, Math.PI * 2); ctx.fill()
  // čumák
  ctx.beginPath(); ctx.ellipse(c * 0.4, -c * 0.02 + kyv, c * 0.1, c * 0.07, 0, 0, Math.PI * 2); ctx.fill()
  // očička (zavřená)
  ctx.strokeStyle = '#111'
  ctx.lineWidth = Math.max(1, c * 0.03)
  ctx.beginPath(); ctx.moveTo(c * 0.18, -c * 0.1 + kyv); ctx.lineTo(c * 0.25, -c * 0.1 + kyv); ctx.stroke()
  ctx.restore()

  // hvězdičky po nárazu do kamene
  if (k.faze === 'bonk') {
    ctx.font = `${Math.max(18, c * 0.6)}px serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('💫', px + Math.sin(t / 120) * c * 0.2, py - c * 0.55)
  }
}
