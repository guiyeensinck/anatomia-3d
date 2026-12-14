// Verificación visual: recorre la app en 390 px (celular) y en desktop, guarda capturas
// y reporta errores de consola y llamadas de dibujo.
// Uso: node scripts/captura.mjs <url> <dir_salida>   (CHROMIUM=/ruta/al/ejecutable)
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'

const [url = 'http://localhost:5180/', dir = './capturas'] = process.argv.slice(2)
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  headless: true,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
})
const perfiles = [
  { nombre: 'movil-390', viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  { nombre: 'desktop', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
]
let fallas = 0
for (const { nombre, ...opciones } of perfiles) {
  const movil = !!opciones.hasTouch
  const ctx = await browser.newContext(opciones)
  const page = await ctx.newPage()
  const errores = []
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()))
  page.on('pageerror', (e) => errores.push(String(e)))
  const foto = (paso) => page.screenshot({ path: `${dir}/${nombre}-${paso}.png` })
  const render = () =>
    page.evaluate(() => (window.__gl ? `${window.__gl.info.render.calls} llamadas, ${Math.round(window.__gl.info.render.triangles / 1000)} k triángulos` : 'sin datos'))
  const tocar = (x, y) => (movil ? page.touchscreen.tap(x, y) : page.mouse.click(x, y))
  const { width, height } = opciones.viewport

  const t0 = Date.now()
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.getByRole('status').waitFor({ state: 'detached', timeout: 60000 })
  await page.waitForTimeout(800)
  console.log(`[${nombre}] carga ${Date.now() - t0} ms · ${await render()}`)
  await foto('1-inicio')

  // Tocar el muslo derecho del modelo
  const cx = movil ? width / 2 : (width + 352) / 2
  await tocar(cx - (movil ? 28 : 40), height * (movil ? 0.62 : 0.6))
  await page.waitForTimeout(500)
  const titulo = await page.locator('section[aria-label="Estructura elegida"] h2').textContent().catch(() => null)
  console.log(`[${nombre}] al tocar: ${titulo ?? 'SIN SELECCIÓN'}`)
  if (!titulo) fallas++
  await foto('2-seleccion')

  await page.getByRole('button', { name: 'Vecinos' }).click()
  await page.waitForTimeout(900)
  console.log(`[${nombre}] vecinos: ${await page.getByText(/Mostrando \d+ estructuras/).textContent().catch(() => 'SIN AVISO')}`)
  await foto('3-vecinos')
  await page.getByRole('button', { name: 'Aislar' }).click()
  await page.waitForTimeout(900)
  await foto('4-aislar')
  await page.getByRole('button', { name: 'Mostrar todo' }).click()

  // Buscador
  await page.getByPlaceholder('Buscar músculo, hueso…').fill('biceps')
  await page.waitForTimeout(300)
  await foto('5-busqueda')
  await page.getByRole('option').first().click()
  await page.waitForTimeout(900)
  console.log(`[${nombre}] búsqueda: ${await page.locator('section[aria-label="Estructura elegida"] h2').textContent().catch(() => 'SIN RESULTADO')}`)
  await foto('6-resultado')
  if (movil) {
    await page.getByRole('button', { name: 'Ver ficha completa' }).click()
    await page.waitForTimeout(400)
    await foto('6b-ficha-completa')
    await page.getByRole('button', { name: 'Tríceps braquial' }).click()
    await page.waitForTimeout(900)
    console.log(`[${nombre}] antagonista: ${await page.locator('section[aria-label="Estructura elegida"] h2').textContent()}`)
    await foto('6c-antagonista')
  }
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click()

  // Región + capas con transparencia
  await page.getByRole('button', { name: 'Piernas' }).click()
  await page.waitForTimeout(900)
  if (movil) await page.getByRole('button', { name: 'Capas y transparencia' }).click()
  await page.getByRole('slider', { name: 'Transparencia de músculos superficiales' }).fill('0.3')
  await page.getByRole('switch', { name: 'Músculos profundos' }).click()
  await page.waitForTimeout(700)
  console.log(`[${nombre}] piernas con músculos transparentes · ${await render()}`)
  await foto('7-region-capas')

  if (movil) await page.getByRole('button', { name: 'Cerrar capas' }).click()
  await page.getByRole('button', { name: 'Créditos y licencia' }).click()
  await page.waitForTimeout(300)
  await foto('8-creditos')

  if (errores.length) {
    fallas++
    console.log(`[${nombre}] ERRORES:\n  ` + errores.join('\n  '))
  }
  await ctx.close()
}
await browser.close()
process.exit(fallas ? 1 : 0)
