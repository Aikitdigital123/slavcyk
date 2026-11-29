// ⚙️ Režim hry (🐢 klidný / ⚡ dobrodružný) a 🔧 vylepšení materiálů v dílně.
// Ukládá se zvlášť – příroda ani nový svět to nesmažou.

const KLIC = 'slavcyk-nastaveni-v1'
let stav = { klidny: true, urovne: {}, videno: {}, dilnaOtevrena: false }
try { const d = JSON.parse(localStorage.getItem(KLIC)); if (d && typeof d === 'object') stav = { ...stav, ...d } } catch {}
function uloz () { try { localStorage.setItem(KLIC, JSON.stringify(stav)) } catch {} }

// ---------- režim ----------
export const klidny = () => stav.klidny
export function nastavKlidny (b) { stav.klidny = !!b; uloz() }
// o kolik pomaleji se v klidném režimu všechno kazí a přichází
export const pomaleji = () => (stav.klidny ? 2.5 : 1)

// ---------- nápovědy (co už Slavčyk viděl) ----------
export const videl = id => !!stav.videno[id]
export function oznacVideno (id) { stav.videno[id] = Date.now(); uloz() }
export const dilnaVidena = () => stav.dilnaOtevrena
export function oznacDilnu () { stav.dilnaOtevrena = true; uloz() }

// ---------- vylepšení materiálů ----------
export const MATERIALY = [
  { id: 'drevo', urovne: ['Dřevo', 'Dubové dřevo', 'Impregnovaný dub'], co: ['', 'vydrží 2× déle', 'nehoří a kůrovec ho nesežere'] },
  { id: 'kamen', urovne: ['Kámen', 'Žula', 'Tesaná žula'], co: ['', 'vydrží 2× déle', 'žížaly ji nepodryjí'] },
  { id: 'cihla', urovne: ['Cihla', 'Pálená cihla', 'Klinker'], co: ['', 'vydrží 2× déle', 'vydrží 3,5× déle'] },
  { id: 'sklo', urovne: ['Sklo', 'Tvrzené sklo', 'Dvojsklo'], co: ['', 'mráz ho nerozpraská', 'vydrží 3,5× déle'] },
  { id: 'strecha', urovne: ['Střecha', 'Pálené tašky', 'Břidlice'], co: ['', 'blesk ji nerozbije', 'vydrží 3,5× déle'] },
  { id: 'lucerna', urovne: ['Lucerna', 'Velká lucerna', 'Kouzelná lucerna'], co: ['', 'svítí a hřeje dál', 'svítí a hřeje nejdál'] }
]
export const CENA = [0, 10, 25] // cena za 2. a 3. úroveň
export const uroven = typ => stav.urovne[typ] || 1
export function vylepsi (typ) { stav.urovne[typ] = Math.min(3, uroven(typ) + 1); uloz() }
// kolikrát déle kostka vydrží
export const odolnost = typ => [1, 2, 3.5][uroven(typ) - 1]
// zvláštní odolnosti
export const nehori = typ => typ === 'drevo' && uroven('drevo') >= 3
export const kurovecNe = typ => typ === 'drevo' && uroven('drevo') >= 3
export const zizalyNe = typ => typ === 'kamen' && uroven('kamen') >= 3
export const mrazNe = typ => typ === 'sklo' && uroven('sklo') >= 2
export const bleskNe = typ => typ === 'strecha' && uroven('strecha') >= 2
export const dosahLucerny = () => 2 + (uroven('lucerna') - 1) // 2, 3, 4 kostky
