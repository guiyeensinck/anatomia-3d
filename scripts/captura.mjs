// Verificación visual: abre la app en 390 px (celular) y en desktop, saca capturas
// y reporta errores de consola y el medidor de rendimiento.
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
for (const { nombre, ...opciones } of perfiles) {
  const ctx = await browser.newContext(opciones)
  const page = await ctx.newPage()
  const errores = []
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()))
  page.on('pageerror', (e) => errores.push(String(e)))
  const t0 = Date.now()
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.waitForFunction(() => /[1-9]\d* k triángulos/.test(document.body.innerText), null, { timeout: 60000 })
  const carga = Date.now() - t0
  await page.waitForTimeout(2500)
  const medidor = () => page.evaluate(() => document.body.innerText.match(/\d+ fps.*triángulos/)?.[0])
  console.log(`[${nombre}] carga ${carga} ms · ${await medidor()}`)
  await page.screenshot({ path: `${dir}/${nombre}.png` })
  const { width, height } = opciones.viewport
  if (opciones.hasTouch) await page.touchscreen.tap(width / 2 - 45, height * 0.42)
  else await page.mouse.click(width / 2 - 90, height * 0.42)
  await page.waitForTimeout(800)
  console.log(`[${nombre}] al tocar: ${await page.evaluate(() => document.querySelector('.text-amber-300\\/90')?.textContent ?? 'sin selección')}`)
  await page.screenshot({ path: `${dir}/${nombre}-seleccion.png` })
  if (errores.length) console.log(`[${nombre}] ERRORES:\n  ` + errores.join('\n  '))
  await ctx.close()
}
await browser.close()
