// 📖 Slavčykův atlas přírody + úrovně podle ročních období.
// Ukládá se zvlášť (příroda ani nový svět ho nesmažou).

const KLIC = 'slavcyk-atlas-v1'

export const ZAZNAMY = [
  { id: 'mravenec', nazev: 'Mravenec lesní', druh: 'Zvíře', text: 'Staví velké kupy z jehličí. V jednom mraveništi žijí statisíce mravenců, kteří spolu spolupracují. U nás je chráněný.' },
  { id: 'zluna', nazev: 'Žluna zelená', druh: 'Pták', text: 'Zelený pták s červenou čepičkou. Nejraději jí mravence – vybírá je z mravenišť dlouhým lepkavým jazykem.' },
  { id: 'strakapoud', nazev: 'Strakapoud velký', druh: 'Pták', text: 'Nejběžnější „datel“ u nás. Bubnuje zobákem do kmenů a hledá hmyz pod kůrou.' },
  { id: 'krtek', nazev: 'Krtek obecný', druh: 'Zvíře', text: 'Skoro nevidí, ale výborně cítí. Pod zemí hloubí dlouhé chodby a hlínu vyhrnuje nahoru do krtinců.' },
  { id: 'mysice', nazev: 'Myšice lesní', druh: 'Zvíře', text: 'Má velké oči, velké uši a dlouhý ocas. V noci sbírá semínka a dělá si zásoby na zimu.' },
  { id: 'krizak', nazev: 'Křižák obecný', druh: 'Pavouk', text: 'Na zadečku má bílý křížek. Plete kruhové sítě a chytá do nich mouchy.' },
  { id: 'plzak', nazev: 'Plzák španělský', druh: 'Plž', text: 'Slimák bez ulity. Okusuje rostliny na zahrádkách a nejvíc ho uvidíš po dešti.' },
  { id: 'zizala', nazev: 'Žížala obecná', druh: 'Zvíře', text: 'Prokypřuje půdu a z listí dělá úrodnou hlínu. Ven leze hlavně po dešti.' },
  { id: 'kurovec', nazev: 'Lýkožrout (kůrovec)', druh: 'Brouk', text: 'Malý brouk, který se zavrtává pod kůru stromů a hlodá v ní chodbičky.' },
  { id: 'borovice', nazev: 'Borovice lesní', druh: 'Strom', text: 'Má dlouhé jehlice a nahoře oranžovou kůru. Ráda roste na písčité půdě, třeba v lesích kolem Jizery.' },
  { id: 'jablon', nazev: 'Jabloň', druh: 'Strom', text: 'Na jaře kvete bíle a růžově, v létě a na podzim na ní dozrávají jablka.' },
  { id: 'kostel', nazev: 'Kostel ve Skorkově', druh: 'Místo', text: 'Jeho věž je vidět zdaleka. Vedle kostela stojí stará renesanční kostnice.' },
  { id: 'zamek', nazev: 'Zámek Benátky nad Jizerou', druh: 'Místo', text: 'Zámek kousek proti proudu Jizery. Kdysi na něm pozoroval hvězdy slavný astronom Tycho Brahe.' },
  { id: 'jizera', nazev: 'Řeka Jizera', druh: 'Místo', text: 'Skorkov leží na jejím pravém břehu. Po velkých deštích se může rozvodnit a zaplavit louky.' },
  { id: 'bourka', nazev: 'Bouřka', druh: 'Počasí', text: 'Blesk je rychlejší než zvuk. Proto nejdřív uvidíš záblesk a hrom uslyšíš až potom.' },
  { id: 'duha', nazev: 'Duha', druh: 'Počasí', text: 'Vzniká, když sluneční světlo prosvítí dešťovými kapkami. Uvidíš ji, když máš slunce za zády.' },
  { id: 'mraz', nazev: 'Mráz a sníh', druh: 'Počasí', text: 'Když teplota klesne pod nulu, voda zmrzne na led a místo deště padá sníh.' },
  { id: 'svetluska', nazev: 'Světluška', druh: 'Brouk', text: 'V teplých letních nocích svítí zadečkem, aby se světlušky navzájem našly.' }
]
const EMOJI = { zamek: '🏰', borovice: '🌲', jablon: '🍎', kostel: '⛪', jizera: '🏞️', bourka: '⛈️', duha: '🌈', mraz: '❄️', svetluska: '✨', zizala: '🪱' }

// 8 úrovní – každá v jiném místě kolem Skorkova; úkoly jdou splnit jen s živou kolonií mravenců
export const UROVNE = [
  { ikona: '🌱', nazev: 'Zahrádka ve Skorkově', obdobi: 0, ukoly: [{ typ: 'mravenci', stav: true, n: 5, ikona: '🐜', text: 'Vybuduj mraveniště s 5 mravenci' }, { typ: 'cukr', n: 5, ikona: '🍬', text: 'Mravenci donesou domů 5 kousků cukru' }] },
  { ikona: '🌼', nazev: 'Louka u Podbrah', obdobi: 0, ukoly: [{ typ: 'cukr', n: 15, ikona: '🍬', text: 'Zásoby: mravenci donesou 15 kousků cukru' }] },
  { ikona: '🌲', nazev: 'Borový les u Otradovic', obdobi: 1, ukoly: [{ typ: 'vsuchu', n: 1, ikona: '🏠', text: 'Odolný úkryt: při bouřce aspoň 3 mravenci v suchu' }] },
  { ikona: '🌊', nazev: 'Břeh Jizery', obdobi: 1, ukoly: [{ typ: 'povoden', n: 1, ikona: '🌊', text: 'Mraveniště přežije povodeň' }] },
  { ikona: '🌳', nazev: 'Skorkovská alej', obdobi: 2, ukoly: [{ typ: 'zluna', n: 3, ikona: '🐦', text: 'Bezpečné cesty: ochraň mravence před žlunou 3×' }] },
  { ikona: '⛈️', nazev: 'Lesní bouřka', obdobi: 2, ukoly: [{ typ: 'vsichni', n: 2, ikona: '☔', text: 'Zachraň kolonii: 2 bouřky a nikdo nezmokne' }] },
  { ikona: '❄️', nazev: 'Zima ve Skorkově', obdobi: 3, ukoly: [{ typ: 'cukr', n: 10, ikona: '🍬', text: 'Zásoby na zimu: 10 kousků cukru' }, { typ: 'teplo', n: 2, ikona: '🔥', text: 'Mravenci v teple při 2 mrazech' }] },
  { ikona: '🌸', nazev: 'Jarní probuzení', obdobi: 0, ukoly: [{ typ: 'mravenci', stav: true, n: 12, ikona: '🐜', text: 'Celé království: 12 mravenců' }, { typ: 'obrana', n: 3, ikona: '🛡️', text: 'Odraz 3 škůdce' }] }
]

let stav = { objevy: {}, uroven: 0, pocty: {}, bonus: 0, titul: false, rok: 1, zlato: 1, v: 3 }
try {
  const d = JSON.parse(localStorage.getItem(KLIC))
  if (d && typeof d === 'object') {
    stav = { ...stav, ...d }
    // převod ze 4 ročních období na 8 úrovní; titul získaný bez mravenců se ruší
    if (!d.v || d.v < 2) { stav.uroven = [0, 2, 4, 6][d.obdobi || 0] || 0; stav.pocty = {}; stav.titul = false; stav.v = 2 }
    // zlato má být vzácné – jednorázově se zásoba sníží nejvýš na 2
    if (stav.v < 3) { stav.zlato = Math.min(stav.zlato ?? 1, 2); stav.v = 3 }
  }
} catch {}
function uloz () { try { localStorage.setItem(KLIC, JSON.stringify(stav)) } catch {} }

// 🥇 zlato se nedá koupit – jen vyhrát (úrovně, objevy)
export const zlato = () => stav.zlato ?? 1
export function zmenZlato (o) { stav.zlato = Math.max(0, zlato() + o); uloz() }
export const urovenIdx = () => stav.uroven
export const obdobi = () => UROVNE[stav.uroven].obdobi
export const rok = () => stav.rok || 1
export const hvezdy = () => Object.keys(stav.objevy).length + stav.bonus
export const pocetObjevu = () => Object.keys(stav.objevy).length
export const maTitul = () => stav.titul
export const zaznam = id => ZAZNAMY.find(z => z.id === id)

// nový objev → vrátí záznam (jen poprvé)
export function objev (id) {
  if (stav.objevy[id] || !zaznam(id)) return null
  stav.objevy[id] = Date.now()
  if (pocetObjevu() === ZAZNAMY.length) stav.zlato = zlato() + 1 // vzácné: zlatá kostka jen za celý atlas
  uloz()
  return zaznam(id)
}

function zkusDokoncit () {
  const ur = UROVNE[stav.uroven]
  if (!ur.ukoly.every(u => (stav.pocty[u.typ] || 0) >= u.n)) return null
  const bylo = stav.uroven
  stav.uroven = (stav.uroven + 1) % UROVNE.length
  stav.pocty = {}
  stav.bonus += 3
  if (bylo === 3 || bylo === 7) stav.zlato = zlato() + 1 // vzácné: zlatá kostka jen za 4. a 8. úroveň
  let titul = false
  if (bylo === UROVNE.length - 1) { titul = !stav.titul; stav.titul = true; stav.rok++ }
  uloz()
  return { bylo: UROVNE[bylo], cislo: bylo + 1, nove: UROVNE[stav.uroven], noveCislo: stav.uroven + 1, titul }
}

// událost ve hře (cukr doma, ubráněný mravenec…) posune úkoly úrovně
export function udalost (typ) {
  const ur = UROVNE[stav.uroven]
  if (!ur.ukoly.some(u => u.typ === typ && !u.stav)) return null
  stav.pocty[typ] = (stav.pocty[typ] || 0) + 1
  uloz()
  return zkusDokoncit()
}
// stavový úkol (např. kolik je teď mravenců)
export function nastavStav (typ, hodnota) {
  const ur = UROVNE[stav.uroven]
  if (!ur.ukoly.some(u => u.typ === typ && u.stav)) return null
  if (stav.pocty[typ] === hodnota) return null
  stav.pocty[typ] = hodnota
  uloz()
  return zkusDokoncit()
}

export function aktualniUkol () {
  const ob = UROVNE[stav.uroven]
  const u = ob.ukoly.find(u => (stav.pocty[u.typ] || 0) < u.n) || ob.ukoly[ob.ukoly.length - 1]
  return { ob, u, hotovo: Math.min(u.n, stav.pocty[u.typ] || 0), cislo: stav.uroven + 1 }
}

// ---------- okno atlasu ----------
export function otevriAtlas ({ kresliIkonu, novySvet }) {
  zavriAtlas()
  const o = document.createElement('div')
  o.id = 'atlas'
  const ob = UROVNE[stav.uroven]
  const ukoly = ob.ukoly.map(u => {
    const k = Math.min(u.n, stav.pocty[u.typ] || 0)
    return `<li class="${k >= u.n ? 'splneno' : ''}"><span>${u.ikona} ${u.text}</span><b>${k} / ${u.n}</b><i style="width:${(k / u.n) * 100}%"></i></li>`
  }).join('')
  o.innerHTML = `
    <div class="atlas-okno" role="dialog" aria-label="Slavčykův atlas přírody">
      <button class="atlas-zavrit" aria-label="Zavřít">✕</button>
      <h2>📖 Slavčykův atlas přírody</h2>
      <p class="atlas-souhrn">${pocetObjevu()} / ${ZAZNAMY.length} objevů · ⭐ ${hvezdy()} · 🥇 ${zlato()}${stav.titul ? ' · 🏅 Čestný strážce přírody Skorkova' : ''}</p>
      <section class="atlas-obdobi">
        <h3>${ob.ikona} Úroveň ${stav.uroven + 1}/8 · ${ob.nazev}${stav.rok > 1 ? ` · ${stav.rok}. rok` : ''}</h3>
        <ul>${ukoly}</ul>
        <div class="atlas-rok">${UROVNE.map((x, n) => `<span title="${x.nazev}" class="${n === stav.uroven ? 'ted' : n < stav.uroven ? 'hotovo' : ''}">${x.ikona}</span>`).join('<em>→</em>')}<em>→</em><span class="${stav.titul ? 'hotovo' : ''}">🏅</span></div>
      </section>
      <div class="atlas-karty"></div>
      <button class="atlas-novy">🗑️ Začít nový svět</button>
    </div>`
  const karty = o.querySelector('.atlas-karty')
  for (const z of ZAZNAMY) {
    const zna = !!stav.objevy[z.id]
    const k = document.createElement('article')
    k.className = 'karta' + (zna ? '' : ' neznama')
    const obr = document.createElement('canvas')
    obr.width = 240; obr.height = 150
    k.append(obr)
    const popis = document.createElement('div')
    popis.innerHTML = zna ? `<small>${z.druh}</small><h4>${z.nazev}</h4><p>${z.text}</p>` : '<small>???</small><h4>Ještě neobjeveno</h4><p>Hraj dál a objevíš to.</p>'
    k.append(popis)
    karty.append(k)
    const g = obr.getContext('2d')
    const bg = g.createLinearGradient(0, 0, 0, 150)
    bg.addColorStop(0, zna ? '#cdeeff' : '#d8dde3'); bg.addColorStop(1, zna ? '#a8dca0' : '#b9c0c8')
    g.fillStyle = bg; g.fillRect(0, 0, 240, 150)
    if (EMOJI[z.id]) {
      g.font = '84px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
      if (!zna) g.filter = 'brightness(0) opacity(.35)'
      g.fillText(EMOJI[z.id], 120, 80)
      g.filter = 'none'
    } else {
      if (!zna) g.filter = 'brightness(0) opacity(.35)'
      try { kresliIkonu(z.id, g, 240, 150) } catch {}
      g.filter = 'none'
    }
  }
  o.addEventListener('click', e => { if (e.target === o || e.target.closest('.atlas-zavrit')) zavriAtlas() })
  o.querySelector('.atlas-novy').addEventListener('click', () => { zavriAtlas(); novySvet() })
  document.body.append(o)
}
export function zavriAtlas () { document.getElementById('atlas')?.remove() }
