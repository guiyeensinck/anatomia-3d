# Anatomía 3D

Web app para explorar en 3D el sistema musculoesquelético de un hombre adulto, marcar las zonas a trabajar y obtener ejercicios. Todo en español, sin backend: el estado del usuario vive en `localStorage`.

**Estado:** Fase 3 (fichas anatómicas, primeras 40). Siguen: mapa corporal y ejercicios.

El visor permite rotar, acercar y mover el modelo con mouse o gestos táctiles, encender y transparentar capas, tocar una estructura para ver qué es, aislarla, ocultarla o ver sus vecinas, buscar por nombre y filtrar por región.

## Correr en local

```bash
npm install
npm run dev        # http://localhost:5180 (también accesible desde el celular en la misma red)
npm run build      # build estático en dist/
```

Requiere Node 22 o superior. Los GLB ya están en el repo: no hace falta Blender para correr la app.

## Deploy

Producción: <https://anatomia-3d-production-fa7467bd.up.railway.app>

El sitio está en Railway como Website (build estático servido desde su CDN, sin contenedor). El servicio está conectado a este repo: cada push a `main` construye con `npm run build` y publica `dist/`.

Para desplegar a mano desde la carpeta del proyecto (requiere la CLI de Railway 5.81 o superior):

```bash
npx @railway/cli@latest up --website
```

## Regenerar los GLB

Los archivos fuente del modelo no están en el repo. Para regenerar `public/modelo/`:

```bash
brew install --cask blender     # probado con Blender 5.3
npm run modelo:descargar        # baja Z-Anatomy (fijado a un commit) a source/
npm run modelo:exportar         # escribe public/modelo/*.glb y manifest.json
```

El pipeline (`scripts/blender/exportar.py`) toma las colecciones de huesos, articulaciones, músculos e inserciones musculares, aplica los modificadores, reduce polígonos según un presupuesto por capa y exporta con compresión Draco. Cada estructura es una malla separada cuyo nombre es su ID estable.

| Archivo | Contenido | Peso | Triángulos |
|---|---|---|---|
| `huesos.glb` | huesos y cartílagos | 1,6 MB | 414 k |
| `articulaciones.glb` | ligamentos, cápsulas, discos, meniscos | 1,0 MB | 202 k |
| `musculos.glb` | músculos, tendones, fascias, bursas, vainas | 3,0 MB | 719 k |
| `inserciones.glb` | áreas de origen e inserción sobre el hueso | 0,9 MB | 99 k |
| `manifest.json` | 2.060 estructuras: ID, capa, región, lado, nombres | 1,2 MB | |

## Fichas anatómicas

Cada músculo con ficha tiene un JSON en `src/contenido/fichas/`. El esquema y las reglas de carga están en `CLAUDE.md`. Lo que falta completar o revisar está en `PENDIENTES.md`.

```bash
npm run validar    # valida las fichas contra el modelo y actualiza PENDIENTES.md
```

## Verificación visual

```bash
CHROMIUM="/ruta/a/chromium" node scripts/captura.mjs http://localhost:5180/ ./capturas
```

Recorre la app en 390 px (celular) y en desktop: selección, vecinos, aislar, buscador, región, capas y créditos. Guarda capturas e informa errores de consola y llamadas de dibujo. Sale con error si algo falla.

## Estructura de carpetas

```
public/modelo/       GLB finales y manifest.json (generados; sí van al repo)
public/draco/        decodificador Draco, servido localmente
scripts/             descarga del modelo, exportación y capturas
scripts/blender/     scripts de Python que corren dentro de Blender
source/              modelo fuente descargado (ignorado por git)
src/contenido/fichas/ fichas anatómicas, un JSON por estructura
src/datos/           tipos y catálogos (capas, regiones, colores) y carga de fichas
src/estado/          estado del visor (zustand; las capas se guardan en localStorage)
src/visor/           escena 3D: carga de GLB, mallas agrupadas por capa, cámara
src/ui/              buscador, regiones, capas, ficha, créditos
```

## Créditos y licencia

El modelo 3D es una obra derivada de:

- **Z-Anatomy**, el atlas libre de anatomía en 3D. [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Gauthier Kervyn y colaboradores. <https://github.com/Z-Anatomy/Models-of-human-anatomy>
- **BodyParts3D**, © The Database Center for Life Science, licensed under [CC Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). <https://dbarchive.biosciencedbc.jp/en/bodyparts3d/>
- Nombres en español y latín: tabla TA2 de Z-Anatomy (traducción al español de Carlos Torres Villar).

Cambios respecto del original: se extrajo solo el sistema musculoesquelético, se aplicaron los modificadores, se redujo la cantidad de polígonos, se reemplazaron los materiales y se convirtió a GLB.

Los archivos de `public/modelo/` se distribuyen bajo **CC BY-SA 4.0**, igual que el modelo original. Este repositorio es público para cumplir con el pedido de los autores de Z-Anatomy de compartir el modelo modificado y el código de la app que lo integra.

El código de la app está bajo licencia MIT (ver `LICENSE`).

Esta app es educativa y no reemplaza la consulta con un profesional de la salud.
