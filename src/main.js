import './style.css'
import { spustHru, zastavHru } from './kralovstvi.js'
import { zvuk } from './zvuky.js'

// ✏️ Tady si můžeš změnit jméno
const JMENO = 'Slavčyk'
document.getElementById('jmeno').textContent = JMENO

const canvas = document.getElementById('svet')
const ctx = canvas.getContext('2d')
const pocetEl = document.getElementById('pocet')

const TVARY = ['⭐', '🌟', '💫', '🔵', '🟣', '🟡', '❤️', '🚀', '🪐']
const SILA_GRAVITACE = 1400 // pixely za sekundu²
const MAX_KULICEK = 150

let kulicky = []
let gravitace = { x: 0, y: SILA_GRAVITACE }
let sirka = 0, vyska = 0, podlaha = 0

function prizpusobVelikost () {
  const dpr = window.devicePixelRatio || 1
  sirka = window.innerWidth
  vyska = window.innerHeight
  // hvězdičky přistávají nad tlačítky
  podlaha = document.querySelector('.panel').getBoundingClientRect().top - 20
  canvas.width = sirka * dpr
  canvas.height = vyska * dpr
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
}
window.addEventListener('resize', prizpusobVelikost)
prizpusobVelikost()

function pridejKulicku (x, y) {
  // na malém displeji (iPhone) menší hvězdičky
  const meritko = Math.min(1, Math.max(0.55, Math.min(sirka, vyska) / 700))
  const r = (22 + Math.random() * 22) * meritko
  kulicky.push({
    x, y, r,
    vx: (Math.random() - 0.5) * 600,
    vy: -200 - Math.random() * 400,
    uhel: 0,
    tvar: TVARY[Math.floor(Math.random() * TVARY.length)]
  })
  if (kulicky.length > MAX_KULICEK) kulicky.shift()
  pocetEl.textContent = kulicky.length
}

// Ťuknutí (funguje prstem i myší)
canvas.addEventListener('pointerdown', (e) => {
  pridejKulicku(e.clientX, e.clientY)
  zvuk('pop')
})

// Fyzika: gravitace, odrazy od stěn a mezi sebou
function krok (dt) {
  for (const k of kulicky) {
    k.vx += gravitace.x * dt
    k.vy += gravitace.y * dt
    k.x += k.vx * dt
    k.y += k.vy * dt
    k.uhel += k.vx * dt / k.r

    const odraz = 0.6
    if (k.x < k.r) { k.x = k.r; k.vx = Math.abs(k.vx) * odraz }
    if (k.x > sirka - k.r) { k.x = sirka - k.r; k.vx = -Math.abs(k.vx) * odraz }
    if (k.y < k.r) { k.y = k.r; k.vy = Math.abs(k.vy) * odraz }
    if (k.y > podlaha - k.r) { k.y = podlaha - k.r; k.vy = -Math.abs(k.vy) * odraz; k.vx *= 0.98 }
  }

  for (let i = 0; i < kulicky.length; i++) {
    for (let j = i + 1; j < kulicky.length; j++) {
      const a = kulicky[i], b = kulicky[j]
      const dx = b.x - a.x, dy = b.y - a.y
      const vzd = Math.hypot(dx, dy)
      const min = a.r + b.r
      if (vzd > 0 && vzd < min) {
        const nx = dx / vzd, ny = dy / vzd
        const prekryv = (min - vzd) / 2
        a.x -= nx * prekryv; a.y -= ny * prekryv
        b.x += nx * prekryv; b.y += ny * prekryv
        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny
        if (rel < 0) {
          const impuls = rel * 0.8
          a.vx += impuls * nx; a.vy += impuls * ny
          b.vx -= impuls * nx; b.vy -= impuls * ny
        }
      }
    }
  }
}

function vykresli () {
  ctx.clearRect(0, 0, sirka, vyska)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const k of kulicky) {
    ctx.save()
    ctx.translate(k.x, k.y)
    ctx.rotate(k.uhel)
    ctx.font = `${k.r * 2}px serif`
    ctx.fillText(k.tvar, 0, 0)
    ctx.restore()
  }
}

let posledni = performance.now()
function smycka (ted) {
  const dt = Math.min((ted - posledni) / 1000, 1 / 30)
  posledni = ted
  // víc malých kroků = stabilnější fyzika
  if (!vHre) {
    for (let i = 0; i < 4; i++) krok(dt / 4)
    vykresli()
  }
  requestAnimationFrame(smycka)
}
requestAnimationFrame(smycka)

// Náklon iPadu otáčí gravitaci
const btnNaklon = document.getElementById('naklon')
function priNaklonu (e) {
  const beta = e.beta ?? 0  // dopředu/dozadu
  const gamma = e.gamma ?? 0 // do stran
  const uhelObr = (screen.orientation?.angle ?? window.orientation ?? 0)
  let gx = Math.sin(gamma * Math.PI / 180)
  let gy = Math.sin(beta * Math.PI / 180)
  if (uhelObr === 90) [gx, gy] = [gy, -gx]
  else if (uhelObr === -90 || uhelObr === 270) [gx, gy] = [-gy, gx]
  else if (uhelObr === 180) [gx, gy] = [-gx, -gy]
  gravitace = { x: gx * SILA_GRAVITACE, y: gy * SILA_GRAVITACE }
}
btnNaklon.addEventListener('click', async () => {
  try {
    if (typeof DeviceOrientationEvent?.requestPermission === 'function') {
      const odpoved = await DeviceOrientationEvent.requestPermission()
      if (odpoved !== 'granted') return
    }
    window.addEventListener('deviceorientation', priNaklonu)
    btnNaklon.classList.add('zapnuto')
    btnNaklon.textContent = '📱 Nakloň mě!'
  } catch {
    btnNaklon.textContent = '📱 Náklon tu nejde'
  }
})

document.getElementById('smazat').addEventListener('click', () => {
  kulicky = []
  pocetEl.textContent = 0
})

// Ťuknutí na fotku = ohňostroj hvězdiček z fotky
const fotka = document.getElementById('fotka')
fotka.addEventListener('pointerdown', (e) => {
  e.stopPropagation()
  fotka.classList.remove('hop')
  void fotka.offsetWidth
  fotka.classList.add('hop')
  const r = fotka.getBoundingClientRect()
  for (let i = 0; i < 8; i++) pridejKulicku(r.left + r.width / 2, r.top + r.height / 2)
})
fotka.addEventListener('animationend', () => fotka.classList.remove('hop'))

// Pár hvězdiček na začátek, ať to hned žije
for (let i = 0; i < 6; i++) {
  setTimeout(() => pridejKulicku(sirka * (0.2 + Math.random() * 0.6), vyska * 0.4), i * 200)
}

// 🏰 Přepínání do hry a zpět
let vHre = false
const hraEl = document.getElementById('hra')
function otevriHru () {
  vHre = true
  document.body.classList.add('rezim-hra')
  hraEl.hidden = false
  spustHru()
  if (location.hash) history.replaceState(null, '', location.pathname)
}
function zavriHru () {
  vHre = false
  zastavHru()
  hraEl.hidden = true
  document.body.classList.remove('rezim-hra')
  history.replaceState(null, '', '#hvezdy')
}
document.getElementById('hrat').addEventListener('click', otevriHru)
document.getElementById('zpet').addEventListener('click', zavriHru)
// hra je hlavní stránka; hvězdičky jen přes #hvezdy
if (location.hash !== '#hvezdy') otevriHru()
