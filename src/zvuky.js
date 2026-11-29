// 🔊 Zvuky a hudba – všechno se syntetizuje (WebAudio), žádné soubory.
// Hudba v pozadí (klid / napětí), prostředí (ptáčci, déšť, oheň) a efekty.

const KLIC = 'slavcyk-zvuk'
let rezim = 2 // 2 = vše, 1 = bez hudby, 0 = ticho
try { const v = localStorage.getItem(KLIC); if (v !== null) rezim = Number(v) } catch {}

let ac = null
let master, sfx, hudba, dozvuk, sumBuf
let destGain = null
let aktivni = false
let nalada = 'klid'

// ---------- základ ----------
function init () {
  if (ac) return ac
  try { ac = new (window.AudioContext || window.webkitAudioContext)() } catch { return null }
  const komp = ac.createDynamicsCompressor()
  komp.threshold.value = -14; komp.ratio.value = 4
  komp.connect(ac.destination)
  master = ac.createGain(); master.gain.value = 0.9; master.connect(komp)
  sfx = ac.createGain(); sfx.gain.value = 1; sfx.connect(master)
  hudba = ac.createGain(); hudba.gain.value = rezim === 2 ? 0.6 : 0; hudba.connect(master)
  // dozvuk z vygenerované odezvy
  dozvuk = ac.createConvolver()
  const delka = Math.floor(ac.sampleRate * 1.8)
  const imp = ac.createBuffer(2, delka, ac.sampleRate)
  for (let k = 0; k < 2; k++) {
    const d = imp.getChannelData(k)
    for (let i = 0; i < delka; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / delka, 2.5)
  }
  dozvuk.buffer = imp
  const dzG = ac.createGain(); dzG.gain.value = 0.35
  dozvuk.connect(dzG).connect(master)
  // sdílený bílý šum
  sumBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate)
  const d = sumBuf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  setInterval(planujHudbu, 90)
  return ac
}

function pripraven () {
  if (rezim === 0) return null
  const a = init()
  if (!a) return null
  if (a.state === 'suspended') a.resume()
  return a
}

// tón s obálkou
function ton ({ f, f2, dur = 0.2, typ = 'sine', vol = 0.2, at = 0, za = 0, attack = 0.005, bus, rev = 0.15, vib = 0, vibF = 6, filtr = null }) {
  const a = pripraven(); if (!a) return
  const t0 = (at || a.currentTime) + za
  const o = a.createOscillator(); const g = a.createGain()
  o.type = typ
  o.frequency.setValueAtTime(f, t0)
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur)
  if (vib) {
    const l = a.createOscillator(); const lg = a.createGain()
    l.frequency.value = vibF; lg.gain.value = vib
    l.connect(lg).connect(o.frequency); l.start(t0); l.stop(t0 + dur + 0.05)
  }
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  let uzel = o
  if (filtr) { const fl = a.createBiquadFilter(); fl.type = filtr.typ; fl.frequency.value = filtr.f; fl.Q.value = filtr.q || 1; o.connect(fl); uzel = fl }
  uzel.connect(g)
  g.connect(bus || sfx)
  if (rev) { const r = a.createGain(); r.gain.value = rev; g.connect(r).connect(dozvuk) }
  o.start(t0); o.stop(t0 + dur + 0.05)
}

// šum přes filtr
function sum ({ dur = 0.2, vol = 0.2, typ = 'lowpass', f = 1000, f2, q = 1, za = 0, attack = 0.003, rev = 0.1, bus }) {
  const a = pripraven(); if (!a) return
  const t0 = a.currentTime + za
  const s = a.createBufferSource(); s.buffer = sumBuf
  const fl = a.createBiquadFilter(); fl.type = typ; fl.frequency.setValueAtTime(f, t0); fl.Q.value = q
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t0 + dur)
  const g = a.createGain()
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  s.connect(fl).connect(g).connect(bus || sfx)
  if (rev) { const r = a.createGain(); r.gain.value = rev; g.connect(r).connect(dozvuk) }
  s.start(t0, Math.random() * 1.5); s.stop(t0 + dur + 0.05)
}

const r = (x, p = 0.06) => x * (1 + (Math.random() - 0.5) * p * 2)
const zvon = (f, za = 0, vol = 0.12, dur = 0.5) => {
  ton({ f, dur, vol, za, rev: 0.35 })
  ton({ f: f * 2.76, dur: dur * 0.5, vol: vol * 0.3, za, rev: 0.35 })
  ton({ f: f * 5.4, dur: dur * 0.25, vol: vol * 0.12, za, rev: 0.35 })
}
const drevo = (f = 600, za = 0, vol = 0.25) => {
  ton({ f: r(f), f2: r(f) * 0.8, dur: 0.08, vol, za, rev: 0.12 })
  sum({ dur: 0.05, vol: vol * 0.6, typ: 'bandpass', f: f * 2, q: 4, za })
}

// ---------- materiály kostek ----------
const POLOZ = {
  trava: () => { sum({ dur: 0.1, vol: 0.25, f: 2200 }); ton({ f: r(160), f2: 90, dur: 0.1, vol: 0.2 }) },
  hlina: () => { sum({ dur: 0.1, vol: 0.28, f: 900 }); ton({ f: r(130), f2: 70, dur: 0.12, vol: 0.22 }) },
  pisek: () => sum({ dur: 0.18, vol: 0.2, typ: 'bandpass', f: 3500, q: 0.7 }),
  kamen: () => { ton({ f: r(420), f2: 300, dur: 0.06, typ: 'triangle', vol: 0.22 }); sum({ dur: 0.05, vol: 0.3, typ: 'bandpass', f: 2600, q: 3 }); ton({ f: 90, dur: 0.12, vol: 0.2 }) },
  cihla: () => { ton({ f: r(320), f2: 240, dur: 0.07, typ: 'triangle', vol: 0.2 }); sum({ dur: 0.06, vol: 0.25, typ: 'bandpass', f: 1800, q: 2 }) },
  drevo: () => drevo(r(520)),
  sklo: () => { zvon(r(1900), 0, 0.09, 0.5); zvon(r(2850), 0.03, 0.05, 0.4) },
  strecha: () => { ton({ f: r(900), dur: 0.06, typ: 'triangle', vol: 0.15 }); sum({ dur: 0.04, vol: 0.2, typ: 'bandpass', f: 3200, q: 3 }) },
  listi: () => { sum({ dur: 0.18, vol: 0.18, typ: 'bandpass', f: 4500, q: 1.2 }); sum({ dur: 0.12, vol: 0.12, typ: 'bandpass', f: 3000, q: 1.2, za: 0.05 }) },
  zlato: () => [1047, 1319, 1568, 2093].forEach((f, n) => zvon(f, n * 0.06, 0.15, 0.6)),
  cukr: () => [2093, 2637, 3136].forEach((f, n) => ton({ f, dur: 0.15, vol: 0.06, za: n * 0.04, rev: 0.4 })),
  lucerna: () => { zvon(1600, 0, 0.07, 0.4); ton({ f: 220, dur: 0.4, vol: 0.08, attack: 0.05 }) },
  mraveniste: () => { sum({ dur: 0.12, vol: 0.25, f: 600 }); ton({ f: 160, f2: 80, dur: 0.15, vol: 0.2 }) },
  strasak: () => { sum({ dur: 0.25, vol: 0.18, typ: 'bandpass', f: 2500, q: 0.8 }); drevo(300, 0.05, 0.15) }
}

function rozbij (typ) {
  if (typ === 'sklo') {
    for (let n = 0; n < 7; n++) ton({ f: r(2500 + Math.random() * 2500, 0.2), dur: 0.15 + Math.random() * 0.2, vol: 0.05, za: n * 0.025, rev: 0.3 })
    sum({ dur: 0.3, vol: 0.2, typ: 'highpass', f: 3000 })
    return
  }
  const f = { drevo: 700, listi: 3500, kamen: 1500, cihla: 1200, zlato: 2000 }[typ] || 800
  for (let n = 0; n < 4; n++) sum({ dur: 0.09, vol: 0.22 - n * 0.04, typ: 'bandpass', f: r(f, 0.3), q: 1.5, za: n * 0.05 })
  ton({ f: 140, f2: 60, dur: 0.2, vol: 0.18 })
}

// ---------- veřejné efekty ----------
export function zvuk (co, typ) {
  if (rezim === 0) return
  switch (co) {
    case 'polozit': (POLOZ[typ] || POLOZ.kamen)(); break
    case 'bourat': rozbij(typ); break
    case 'opravit':
      ton({ f: 2200, dur: 0.05, typ: 'triangle', vol: 0.12 }); sum({ dur: 0.03, vol: 0.2, typ: 'bandpass', f: 4000, q: 4 })
      ton({ f: 1900, dur: 0.05, typ: 'triangle', vol: 0.1, za: 0.12 })
      mince(0.22)
      break
    case 'mince': mince(0); break
    case 'tuk': drevo(r(850), 0, 0.2); break
    case 'klik': ton({ f: 1300, dur: 0.035, vol: 0.06, rev: 0 }); break
    case 'pop': ton({ f: r(500), f2: 1100, dur: 0.1, vol: 0.12, rev: 0.2 }); break
    case 'hrom':
      sum({ dur: 0.25, vol: 0.5, typ: 'highpass', f: 1500, rev: 0.4 })
      sum({ dur: 2.8, vol: 0.7, f: 160, f2: 50, attack: 0.08, rev: 0.5 })
      sum({ dur: 1.6, vol: 0.4, f: 400, f2: 80, za: 0.3, attack: 0.1 })
      break
    case 'krik':
      ton({ f: 1600, f2: 950, dur: 0.45, typ: 'sawtooth', vol: 0.07, vib: 60, vibF: 28, filtr: { typ: 'bandpass', f: 2200, q: 2 }, rev: 0.35 })
      ton({ f: 1500, f2: 850, dur: 0.4, typ: 'sawtooth', vol: 0.06, za: 0.35, vib: 60, vibF: 28, filtr: { typ: 'bandpass', f: 2000, q: 2 }, rev: 0.35 })
      break
    case 'objev': [1568, 2093, 2637, 3136].forEach((f, n) => ton({ f, dur: 0.25, vol: 0.07, za: n * 0.07, rev: 0.5 })); break
    case 'zluna': for (let n = 0; n < 9; n++) ton({ f: 1900 - n * 70, f2: 1700 - n * 70, dur: 0.07, typ: 'triangle', vol: 0.07, za: n * 0.11, rev: 0.35 }); break
    case 'pisk':
      for (let n = 0; n < 3; n++) ton({ f: r(2700), f2: r(3300), dur: 0.07, vol: 0.06, za: n * 0.1, vib: 150, vibF: 40 })
      break
    case 'krtek': for (let n = 0; n < 5; n++) sum({ dur: 0.08, vol: 0.25, f: r(500, 0.3), za: n * 0.13 }); break
    case 'bonk':
      ton({ f: 220, f2: 110, dur: 0.15, typ: 'square', vol: 0.1, filtr: { typ: 'lowpass', f: 1200 } })
      ton({ f: 300, f2: 700, dur: 0.35, vol: 0.12, za: 0.08, vib: 40, vibF: 18 })
      break
    case 'hrom-maly': sum({ dur: 0.35, vol: 0.4, f: 200, f2: 60 }); ton({ f: 80, f2: 45, dur: 0.3, vol: 0.25 }); break
    case 'syk': sum({ dur: 0.7, vol: 0.25, typ: 'highpass', f: 2500, f2: 6000 }); break
    case 'led': for (let n = 0; n < 6; n++) ton({ f: 2000 + Math.random() * 2500, dur: 0.6, vol: 0.05, za: n * 0.08, rev: 0.6 }); break
    case 'pavouk': ton({ f: 900, f2: 180, dur: 1.1, typ: 'triangle', vol: 0.07, vib: 25, vibF: 7, rev: 0.4 }); break
    case 'slimak': sum({ dur: 0.15, vol: 0.18, f: 500, q: 6 }); ton({ f: 240, f2: 120, dur: 0.15, vol: 0.08 }); break
    case 'voda':
      sum({ dur: 2.5, vol: 0.35, f: 300, f2: 1400, attack: 0.6, rev: 0.4 })
      for (let n = 0; n < 8; n++) ton({ f: r(500, 0.4), f2: r(900, 0.3), dur: 0.06, vol: 0.08, za: 0.3 + n * 0.22 })
      break
    case 'uspech': [523, 659, 784, 1047].forEach((f, n) => ton({ f, dur: n === 3 ? 0.5 : 0.14, typ: 'triangle', vol: 0.12, za: n * 0.09, rev: 0.3 })); break
    case 'neuspech':
      ton({ f: 392, f2: 370, dur: 0.25, typ: 'sawtooth', vol: 0.06, filtr: { typ: 'lowpass', f: 1200 } })
      ton({ f: 370, f2: 330, dur: 0.25, typ: 'sawtooth', vol: 0.06, za: 0.25, filtr: { typ: 'lowpass', f: 1100 } })
      ton({ f: 330, f2: 262, dur: 0.6, typ: 'sawtooth', vol: 0.06, za: 0.5, vib: 6, vibF: 6, filtr: { typ: 'lowpass', f: 900 } })
      break
    case 'smutek': ton({ f: 440, dur: 0.18, typ: 'triangle', vol: 0.1 }); ton({ f: 330, dur: 0.35, typ: 'triangle', vol: 0.1, za: 0.18 }); break
  }
}
function mince (za) {
  ton({ f: 988, dur: 0.08, typ: 'square', vol: 0.05, za, filtr: { typ: 'lowpass', f: 3500 }, rev: 0.1 })
  ton({ f: 1319, dur: 0.35, typ: 'square', vol: 0.05, za: za + 0.08, filtr: { typ: 'lowpass', f: 3500 }, rev: 0.2 })
}

// ---------- prostředí ----------
let dalsiPtacek = 0
export function prostredi (dt, { tma = 0, ohen = false, klid = true, noc = 0, obdobi = 1 }) {
  if (!ac || rezim === 0 || ac.state !== 'running') return
  // déšť – smyčka šumu, hlasitost podle bouřky
  if (!destGain) {
    const s = ac.createBufferSource(); s.buffer = sumBuf; s.loop = true
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 0.5
    destGain = ac.createGain(); destGain.gain.value = 0
    s.connect(bp).connect(destGain).connect(sfx); s.start()
  }
  destGain.gain.setTargetAtTime(tma * 0.22, ac.currentTime, 0.3)
  // praskání ohně
  if (ohen && Math.random() < dt * 14) sum({ dur: 0.02 + Math.random() * 0.03, vol: 0.05 + Math.random() * 0.12, typ: 'highpass', f: 1500 + Math.random() * 2500, rev: 0 })
  // ptáčci za pěkného počasí
  // cvrčci v létě a na jaře v noci
  if (noc > 0.6 && obdobi < 2 && Math.random() < dt * 3) {
    for (let n = 0; n < 3; n++) ton({ f: 4200 + Math.random() * 300, dur: 0.03, vol: 0.02, za: n * 0.05, rev: 0.2 })
  }
  if (klid && tma < 0.1 && noc < 0.3 && obdobi !== 3 && ac.currentTime > dalsiPtacek) {
    dalsiPtacek = ac.currentTime + 4 + Math.random() * 7
    const zakl = 2600 + Math.random() * 1200
    const pocet = 2 + Math.floor(Math.random() * 4)
    for (let n = 0; n < pocet; n++) ton({ f: zakl * (1 + Math.random() * 0.2), f2: zakl * (1.25 + Math.random() * 0.3), dur: 0.07, vol: 0.025, za: n * 0.11, rev: 0.4 })
  }
}

// ---------- hudba ----------
const NALADY = {
  klid: { tempo: 96, tonika: 60, prog: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]], pent: [0, 2, 4, 7, 9] },
  napeti: { tempo: 116, tonika: 57, prog: [[0, 3, 7], [8, 12, 15], [3, 7, 10], [7, 10, 14]], pent: [0, 3, 5, 7, 10] }
}
const midi = n => 440 * Math.pow(2, (n - 69) / 12)
let dalsiNota = 0
let krok = 0
let melodie = []
let vyska = 5

function novaMelodie () {
  melodie = []
  for (let k = 0; k < 32; k++) {
    const silna = k % 2 === 0
    if (Math.random() < (silna ? 0.7 : 0.3)) {
      vyska = Math.max(0, Math.min(9, vyska + Math.floor(Math.random() * 5) - 2))
      melodie.push(vyska)
    } else melodie.push(null)
  }
}

function planujHudbu () {
  if (!ac || rezim !== 2 || !aktivni || ac.state !== 'running') return
  const N = NALADY[nalada]
  const osmina = 60 / N.tempo / 2
  if (dalsiNota < ac.currentTime) dalsiNota = ac.currentTime + 0.05
  while (dalsiNota < ac.currentTime + 0.3) {
    hrajKrok(N, krok, dalsiNota, osmina)
    krok = (krok + 1) % 64
    dalsiNota += osmina
  }
}

function hrajKrok (N, k, cas, osmina) {
  if (k === 0 || !melodie.length) novaMelodie()
  const takt = Math.floor(k / 8) % 4
  const akord = N.prog[takt]
  const poz = k % 8
  if (poz === 0 || poz === 4) ton({ f: midi(N.tonika - 24 + akord[0]), dur: osmina * 3.5, vol: 0.13, at: cas, bus: hudba, attack: 0.01, rev: 0.05 })
  if (nalada === 'napeti' && poz % 2 === 1) ton({ f: midi(N.tonika - 12 + akord[0]), dur: osmina * 0.7, typ: 'triangle', vol: 0.045, at: cas, bus: hudba, rev: 0 })
  if (poz === 0) for (const n of akord) ton({ f: midi(N.tonika + n), dur: osmina * 7.5, typ: 'triangle', vol: 0.022, at: cas, attack: 0.2, bus: hudba, rev: 0.5 })
  const m = melodie[k % 32]
  if (m !== null && m !== undefined) {
    const n = N.pent[m % 5] + 12 * Math.floor(m / 5)
    const f = midi(N.tonika + 12 + n)
    ton({ f, dur: osmina * 1.9, vol: 0.06, at: cas, bus: hudba, rev: 0.35 })
    ton({ f: f * 2, dur: osmina * 0.8, vol: 0.015, at: cas, bus: hudba, rev: 0.35 })
  }
  // tiché ťukání rytmu
  if (poz % 2 === 0) sum({ dur: 0.03, vol: poz === 0 ? 0.03 : 0.015, typ: 'highpass', f: 7000, rev: 0, bus: hudba, za: Math.max(0, cas - ac.currentTime) })
}

// ---------- ovládání ----------
export function nastavNaladu (n) { nalada = n }
export function nastavAktivni (a) { aktivni = a }
export const rezimZvuku = () => rezim
export function prepniRezim () {
  rezim = (rezim + 2) % 3 // vše (2) → bez hudby (1) → ticho (0) → vše (2)
  try { localStorage.setItem(KLIC, String(rezim)) } catch {}
  if (ac) {
    hudba.gain.setTargetAtTime(rezim === 2 ? 0.6 : 0, ac.currentTime, 0.1)
    master.gain.setTargetAtTime(rezim === 0 ? 0 : 0.9, ac.currentTime, 0.05)
  } else if (rezim > 0) pripraven()
  return rezim
}
export const ikonaZvuku = () => ['🔇', '🔈', '🔊'][rezim]

// iPad/iPhone: zvuk jde pustit až po ťuknutí
function odemkni () {
  const a = pripraven()
  if (!a) return
  try { const s = a.createBufferSource(); s.buffer = a.createBuffer(1, 1, 22050); s.connect(a.destination); s.start(0) } catch {}
}
window.addEventListener('touchend', odemkni, true)
window.addEventListener('click', odemkni, true)
document.addEventListener('visibilitychange', () => {
  if (!ac) return
  if (document.hidden) ac.suspend(); else if (rezim > 0) ac.resume()
})
