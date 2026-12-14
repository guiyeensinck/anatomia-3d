// Valida las fichas anatómicas contra el manifest del modelo y actualiza la sección
// automática de PENDIENTES.md con los campos que quedaron vacíos.
// Uso: node scripts/validar-fichas.mjs        (sale con error si hay algo inválido)
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..')
const dir = join(raiz, 'src/contenido/fichas')
const manifest = JSON.parse(readFileSync(join(raiz, 'public/modelo/manifest.json'), 'utf8')).estructuras
const porId = new Map(manifest.map((e) => [e.id, e]))
const mallasDe = (base) => [base, `${base}_l`, `${base}_r`].filter((id) => porId.has(id))

const fichas = readdirSync(dir).filter((a) => a.endsWith('.json')).map((a) => ({ archivo: a, ...JSON.parse(readFileSync(join(dir, a), 'utf8')) }))
const ids = new Set(fichas.map((f) => f.id))
const errores = []
const vacios = []
const avisos = []
const duenio = new Map()

const TEXTO = ['explicacion']
const LISTAS = ['origen', 'insercion', 'accion', 'articulaciones', 'agonistas', 'antagonistas']
// Nervio según Z-Anatomy (inglés) -> palabra que debería aparecer en la ficha.
const NERVIOS = {
  'Axillary nerve': /axilar/i, 'Suprascapular nerve': /supraescapular/i, 'Musculocutaneous nerve': /musculocut/i,
  'Radial nerve': /radial/i, 'Lateral pectoral nerve': /pectoral/i, 'Long thoracic nerve': /torácico largo/i,
  'Accessory nerve (XI)': /accesorio/i, 'Dorsal scapular nerve': /dorsal de la escápula/i, 'Femoral nerve': /femoral/i,
  'Obturator nerve': /obturador/i, 'Tibial nerve': /tibial/i, 'Sciatic nerve': /ciático|tibial|fibular/i,
  'Common fibular nerve': /fibular/i, 'Deep fibular nerve': /fibular profundo/i, 'Median nerve': /mediano/i, 'Ulnar nerve': /cubital/i,
}

for (const f of fichas) {
  const e = (m) => errores.push(`${f.archivo}: ${m}`)
  if (f.archivo !== `${f.id}.json`) e(`el nombre del archivo no coincide con el id "${f.id}"`)
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(f.id ?? '')) e('id inválido: usar minúsculas, números y guiones')
  if (f.tipo !== 'musculo') e(`tipo desconocido: ${f.tipo}`)
  if (!f.nombre?.es) e('falta nombre.es')
  if (!['sin-revisar', 'revisada'].includes(f.revision)) e('revision debe ser "sin-revisar" o "revisada"')
  if (!Array.isArray(f.mallas) || !f.mallas.length) e('falta mallas')
  for (const base of f.mallas ?? []) {
    const mallas = mallasDe(base)
    if (!mallas.length) e(`la malla "${base}" no existe en el manifest`)
    if (duenio.has(base)) e(`la malla "${base}" ya pertenece a la ficha "${duenio.get(base)}"`)
    duenio.set(base, f.id)
    for (const nervio of mallas.flatMap((id) => porId.get(id).nervio_fuente)) {
      const patron = NERVIOS[nervio]
      if (!patron) avisos.push(`${f.id}: nervio "${nervio}" del modelo sin equivalencia cargada en el validador`)
      else if (!patron.test(f.inervacion?.nervio ?? '')) avisos.push(`${f.id}: el modelo indica "${nervio}" y la ficha dice "${f.inervacion?.nervio ?? ''}"`)
    }
  }
  for (const campo of ['agonistas', 'antagonistas'])
    for (const r of f[campo] ?? []) {
      if (!r.nombre) e(`${campo}: falta nombre`)
      if (r.ficha && !ids.has(r.ficha)) e(`${campo}: la ficha "${r.ficha}" no existe`)
      if (r.ficha === f.id) e(`${campo}: se referencia a sí misma`)
    }
  for (const c of TEXTO) if (typeof f[c] !== 'string') e(`${c} debe ser texto`)
  for (const c of LISTAS) if (!Array.isArray(f[c])) e(`${c} debe ser una lista`)
  if (typeof f.a_los_50?.cambios !== 'string' || !Array.isArray(f.a_los_50?.lesiones)) e('a_los_50 debe tener cambios (texto) y lesiones (lista)')

  const faltan = [
    ...TEXTO.filter((c) => !f[c]),
    ...LISTAS.filter((c) => Array.isArray(f[c]) && !f[c].length),
    ...(f.nombre?.la ? [] : ['nombre.la']),
    ...(f.inervacion?.nervio ? [] : ['inervacion.nervio']),
    ...(f.inervacion?.raices ? [] : ['inervacion.raices']),
    ...(f.a_los_50?.cambios ? [] : ['a_los_50.cambios']),
    ...(f.a_los_50?.lesiones?.length ? [] : ['a_los_50.lesiones']),
  ]
  if (faltan.length) vacios.push({ id: f.id, nombre: f.nombre?.es, faltan })
}

const sinRevisar = fichas.filter((f) => f.revision !== 'revisada').length
const auto = [
  `Fichas: ${fichas.length}. Sin revisar por un profesional: ${sinRevisar}.`,
  '',
  '| Ficha | Campos vacíos |',
  '|---|---|',
  ...vacios.sort((a, b) => a.id.localeCompare(b.id)).map((v) => `| ${v.nombre} (\`${v.id}\`) | ${v.faltan.map((c) => `\`${c}\``).join(', ')} |`),
  '',
  avisos.length ? 'Diferencias con los datos de nervio del modelo:\n\n' + [...new Set(avisos)].sort().map((a) => `- ${a}`).join('\n') : 'Sin diferencias con los datos de nervio del modelo.',
].join('\n')

const ruta = join(raiz, 'PENDIENTES.md')
const INI = '<!-- auto:fichas -->'
const FIN = '<!-- /auto:fichas -->'
if (existsSync(ruta)) {
  const texto = readFileSync(ruta, 'utf8')
  if (texto.includes(INI) && texto.includes(FIN)) {
    writeFileSync(ruta, texto.slice(0, texto.indexOf(INI) + INI.length) + '\n' + auto + '\n' + texto.slice(texto.indexOf(FIN)))
  } else errores.push('PENDIENTES.md no tiene los marcadores <!-- auto:fichas -->')
}

console.log(`${fichas.length} fichas · ${vacios.length} con campos vacíos · ${new Set(avisos).size} avisos · ${errores.length} errores`)
for (const a of new Set(avisos)) console.log('  aviso:', a)
for (const x of errores) console.log('  ERROR:', x)
process.exit(errores.length ? 1 : 0)
