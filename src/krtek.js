import { klidny, pomaleji } from './nastaveni.js'
import { krtek as kresliKrtekTelo } from './postavy.js'
// 🐹 Krtek – podhrabe se pod zemí k mraveništi a rozhrabe ho.
// Ochrana: mraveniště postavené na kameni, cihle nebo zlatě – krtek narazí a odejde.

const TVRDE = new Set(['kamen', 'cihla', 'zlato'])
let krtek = null
let dalsi = 0

export function smazKrtka () { krtek = null; dalsi = 0 }
export const krtekVaruje = () => !!krtek && krtek.faze === 'jde'
export const krtekPoloha = () => (krtek && krtek.faze === 'jde') ? krtek.ca + 0.5 : null

export function aktualizujKrtka (S, t, dt) {
  if (!dalsi) dalsi = t + (klidny() ? 120000 : 45000)
  if (!krtek) {
    if (t < dalsi) return
    const hnizda = []
    // mraveniště pod zemí krtek nenajde – je zabezpečené
    S.mrizka.forEach((k, i) => { if (k?.t === 'mraveniste' && i < (S.ROWS - 1) * S.COLS) hnizda.push(i) })
    if (!hnizda.length) { dalsi = t + 10000; return }
    const cilI = hnizda[Math.floor(Math.random() * hnizda.length)]
    const ra = Math.floor(cilI / S.COLS); const ca = cilI % S.COLS
    // přichází ze vzdálenější strany, ať je čas mraveniště ochránit
    // přichází z dálky, ale ne z druhého konce velkého světa
    const start = Math.max(-2, Math.min(S.COLS + 1, ca + (ca < S.COLS / 2 ? 12 : -12)))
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
    if (k.x < -3 || k.x > S.COLS + 3) {
      krtek = null
      const hnizd = S.mrizka.filter(b => b?.t === 'mraveniste').length
      dalsi = t + (Math.max(35000, 80000 - 15000 * (hnizd - 1)) + Math.random() * 20000) * pomaleji()
    }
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
  // tunel (tmavší díra kolem krtka)
  if (!venku) {
    ctx.fillStyle = 'rgba(40,22,8,.55)'
    ctx.beginPath(); ctx.ellipse(0, 0, c * 0.62, c * 0.42, 0, 0, Math.PI * 2); ctx.fill()
  }
  kresliKrtekTelo(ctx, c, { t, hrabe: k.faze === 'jde' || k.faze === 'vylez' })
  ctx.restore()

  // hvězdičky po nárazu do kamene
  if (k.faze === 'bonk') {
    ctx.font = `${Math.max(18, c * 0.6)}px serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('💫', px + Math.sin(t / 120) * c * 0.2, py - c * 0.55)
  }
}
