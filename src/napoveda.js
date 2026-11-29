// 🐜 Rádce mravenec Fanda – bublina s radou, co dělat, a zvýraznění kostky v paletě.
// Okno 🔧 Dílny – vylepšení materiálů za zlaťáky a přepínač režimu.

import { videl, oznacVideno, MATERIALY, CENA, uroven, vylepsi, klidny, nastavKlidny, oznacDilnu } from './nastaveni.js'

let fronta = []
let aktualni = null
const naposled = new Map() // opakovatelné rady: kdy byly naposled

// rada: id, text, zvyrazni (id slotu v paletě), opakovat (s) – jinak jen jednou
export function rada ({ id, text, zvyrazni, opakovat }) {
  if (aktualni?.id === id || fronta.some(r => r.id === id)) return
  if (opakovat) {
    if (Date.now() - (naposled.get(id) || 0) < opakovat * 1000) return
  } else if (videl(id)) return
  fronta.push({ id, text, zvyrazni, opakovat })
  if (!aktualni) dalsi()
}

function dalsi () {
  aktualni = fronta.shift() || null
  document.getElementById('rada')?.remove()
  document.querySelectorAll('.slot.zvyrazneno').forEach(s => s.classList.remove('zvyrazneno'))
  if (!aktualni) return
  const r = aktualni
  if (r.opakovat) naposled.set(r.id, Date.now()); else oznacVideno(r.id)
  const el = document.createElement('div')
  el.id = 'rada'
  el.innerHTML = `<canvas width="120" height="120"></canvas><div><b>Mravenec Fanda radí:</b><p>${r.text}</p></div><i class="rada-cas"></i>`
  document.getElementById('hra').append(el)
  kresliFandu(el.querySelector('canvas'))
  // ťuknutím zmizí hned, jinak sama – podle délky textu (8–12 s)
  const doba = Math.min(12000, 8000 + r.text.length * 25)
  el.style.setProperty('--doba', doba + 'ms')
  el.addEventListener('pointerdown', e => { e.stopPropagation(); schovej(el) })
  if (r.zvyrazni) document.querySelector(`.slot[data-id="${r.zvyrazni}"]`)?.classList.add('zvyrazneno')
  const moje = r
  setTimeout(() => { if (aktualni === moje) schovej(el) }, doba)
}

// bublina odjede a pak přijde další rada (po malé pauze, ať se nehrnou)
function schovej (el) {
  if (el.classList.contains('pryc')) return
  el.classList.add('pryc')
  document.querySelectorAll('.slot.zvyrazneno').forEach(s => s.classList.remove('zvyrazneno'))
  const moje = aktualni
  setTimeout(() => { if (aktualni === moje) { el.remove(); aktualni = null; setTimeout(() => { if (!aktualni) dalsi() }, 1500) } }, 300)
}
export const radaOtevrena = () => !!aktualni

let kresliFanduFn = null
export function nastavKresleniFandy (f) { kresliFanduFn = f }
function kresliFandu (cv) {
  const g = cv.getContext('2d')
  g.fillStyle = '#fff3d6'; g.beginPath(); g.arc(60, 60, 58, 0, Math.PI * 2); g.fill()
  if (kresliFanduFn) { g.save(); g.translate(56, 84); kresliFanduFn(g); g.restore() }
}

// ---------- 🔧 Dílna ----------
export function otevriDilnu ({ mince, utrat, kresliKostku, zmenaRezimu }) {
  oznacDilnu()
  document.getElementById('dilna')?.remove()
  const o = document.createElement('div')
  o.id = 'dilna'
  const vykresli = () => {
    const m = mince()
    o.innerHTML = `
      <div class="dilna-okno" role="dialog" aria-label="Dílna">
        <button class="atlas-zavrit" aria-label="Zavřít">✕</button>
        <h2>🔧 Dílna</h2>
        <p class="atlas-souhrn">Za zlaťáky vylepšíš materiál. Platí pro všechny kostky toho druhu, i ty, co už stojí. Máš 🪙 ${m}.</p>
        <div class="dilna-seznam">${MATERIALY.map(mat => {
          const u = uroven(mat.id)
          const cena = CENA[u] || 0
          const tecky = [1, 2, 3].map(n => `<i class="${n <= u ? 'ma' : ''}"></i>`).join('')
          const tlacitko = u >= 3 ? '<button disabled>✔ Nejlepší</button>' : `<button data-id="${mat.id}" ${m < cena ? 'disabled' : ''}>Vylepšit za ${cena} 🪙</button>`
          return `<article><canvas data-k="${mat.id}" width="64" height="64"></canvas><div><h4>${mat.urovne[u - 1]} <span class="tecky">${tecky}</span></h4><p>${u < 3 ? `Další: <b>${mat.urovne[u]}</b> – ${mat.co[u]}` : `${mat.co[2]}`}</p></div>${tlacitko}</article>`
        }).join('')}</div>
        <section class="dilna-rezim">
          <h3>Jak rychle se příroda mění?</h3>
          <div>
            <button data-rezim="klidny" class="${klidny() ? 'zap' : ''}">🐢 Klidný<small>kostky vydrží dlouho, škůdců je málo</small></button>
            <button data-rezim="dobro" class="${klidny() ? '' : 'zap'}">⚡ Dobrodružný<small>víc škůdců, rychlejší rozpad</small></button>
          </div>
        </section>
      </div>`
    o.querySelectorAll('canvas[data-k]').forEach(cv => kresliKostku(cv.dataset.k, cv.getContext('2d')))
  }
  vykresli()
  o.addEventListener('click', e => {
    if (e.target === o || e.target.closest('.atlas-zavrit')) { o.remove(); return }
    const b = e.target.closest('button[data-id]')
    if (b && !b.disabled) {
      const typ = b.dataset.id
      const cena = CENA[uroven(typ)]
      if (utrat(cena)) { vylepsi(typ); vykresli() }
      return
    }
    const r = e.target.closest('button[data-rezim]')
    if (r) { nastavKlidny(r.dataset.rezim === 'klidny'); zmenaRezimu(); vykresli() }
  })
  document.body.append(o)
}
