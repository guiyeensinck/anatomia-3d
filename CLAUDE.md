# Anatomía 3D: convenciones del proyecto

Web app estática (Vite + React + TypeScript, React Three Fiber + drei, Tailwind 4). Sin backend; el estado del usuario va en `localStorage`. Interfaz y contenido en español rioplatense, para un adulto sin formación médica.

## Forma de trabajo

- Una rama por funcionalidad; se mergea a `main` solo lo que funciona. Commit al cierre de cada fase.
- Probar siempre en 390 px y en desktop (`scripts/captura.mjs`) antes de cerrar.
- No inventar datos anatómicos: si hay duda, el campo queda vacío y se anota en `PENDIENTES.md`.
- El repo es público por la licencia del modelo (CC BY-SA 4.0). No commitear nada personal.
- `source/` y los `.blend` no van al repo. Los GLB de `public/modelo/` sí.

## Modelo 3D

- Fuente: Z-Anatomy, fijado a un commit en `scripts/descargar-modelo.sh`. Abrir siempre el `.blend` con `--disable-autoexec`.
- `public/modelo/` es generado por `npm run modelo:exportar`. No editar a mano: cambiar `scripts/blender/exportar.py` y regenerar.
- Unidades en metros, Y hacia arriba, el modelo mira hacia +Z y mide 1,71 m.

### IDs de malla

El nombre del nodo en el GLB es el ID estable de la estructura y la clave para fichas, mapa corporal y ejercicios.

- `<slug>` o `<slug>_l` / `<slug>_r`: slug del nombre en inglés de Z-Anatomy, en minúsculas, con guiones. `_l` es el lado izquierdo del cuerpo y `_r` el derecho. Ejemplo: `long-head-of-biceps-brachii_r`.
- `<slug>_<o|e><n>_<l|r>`: área de origen (`o`) o de inserción (`e`) de un músculo sobre el hueso. Ejemplo: `long-head-of-biceps-brachii_o_r`.
- Sin puntos: el GLTFLoader de three.js los elimina de los nombres.
- Un músculo con tendón es un nodo con dos mallas hijas (una por material: `m_musculo` y `m_tendon`). El ID es el del nodo padre.
- Los IDs no se renombran. Si cambia el slug de algo, hay que migrar los JSON que lo referencian.

### manifest.json

`{ fuente, triangulos, estructuras: [...] }`. Cada estructura:

| Campo | Contenido |
|---|---|
| `id` | ID de malla |
| `archivo` | GLB que la contiene |
| `capa` | `huesos`, `cartilagos`, `articulaciones`, `ligamentos`, `musculos-superficiales`, `musculos-profundos`, `tendones`, `fascias`, `bursas`, `vainas-tendinosas`, `inserciones` |
| `lado` | `izquierdo`, `derecho` o `null` |
| `nombre_en`, `nombre_es`, `nombre_la`, `ta2` | nombres; `nombre_es` y `nombre_la` pueden ser `null` si no hubo coincidencia en la tabla TA2 |
| `region` | `cabeza`, `cuello`, `tronco`, `espalda`, `miembro-superior`, `miembro-inferior` o `null` |
| `grupos_fuente`, `nervio_fuente`, `accion_fuente`, `padre_fuente` | datos tal como vienen de Z-Anatomy (en inglés): colecciones, nervio, grupo funcional del material y objeto padre. Sirven de punto de partida para las fichas, no son texto para mostrar |
| `materiales` | clase de material por malla hija |
| `insercion` | solo en la capa `inserciones`: `{ tipo, indice, musculo, hueso }` con IDs de malla |
| `triangulos`, `centro`, `tamano` | geometría final, en coordenadas de three.js |

La capa `tendones` del visor incluye las mallas con capa `tendones` y además las mallas hijas con material `m_tendon` de cualquier músculo.

## Visor

- `src/visor/Modelo.tsx` junta todas las mallas en un `BatchedMesh` por capa: una llamada de dibujo por capa en vez de una por estructura (7 en vez de 1.100). No volver a renderizar una malla por estructura.
- Visibilidad y color por estructura se cambian con `setVisibleAt` y `setColorAt` sobre la instancia. La opacidad es por capa (material del lote). Los colores del mapa corporal (Fase 4) y de los ejercicios (Fase 5) tienen que entrar por ese mismo efecto.
- Los lotes se construyen una vez y no se liberan (`construidos`): hacerlo al desmontar rompe con StrictMode.
- El `Canvas` usa `frameloop="demand"`: después de cambiar algo de la escena fuera de React hay que llamar a `invalidate()`.
- Una capa con opacidad menor a 0,5 no recibe toques: se toca lo que está detrás.
- `inserciones.glb` se descarga recién cuando se enciende su capa.
- Estado en `src/estado/store.ts` (zustand). Solo la configuración de capas persiste, bajo la clave `anatomia-3d:visor`. Todas las claves de `localStorage` llevan el prefijo `anatomia-3d:`.
- Layout: en celular, barra superior + paneles inferiores; desde 1024 px, panel fijo a la izquierda y ficha a la derecha (`useEsEscritorio`). Objetivos táctiles de 44 px o más.

## Deploy

Railway Websites (CDN estático, sin contenedor). Cada push a `main` despliega solo. Ver README.

## Fichas anatómicas

Un JSON por estructura en `src/contenido/fichas/<id>.json`. Se cargan todas al compilar (`src/datos/fichas.ts`). Una ficha es una estructura tal como la piensa una persona ("bíceps braquial"), no una malla: agrupa todas sus mallas (cabezas, porciones) y vale para los dos lados.

```jsonc
{
  "id": "biceps-braquial",            // slug en español; igual al nombre del archivo; no se renombra
  "tipo": "musculo",                  // por ahora el único tipo
  "mallas": ["long-head-of-biceps-brachii", "short-head-of-biceps-brachii"], // IDs de malla SIN _l/_r
  "nombre": { "es": "Bíceps braquial", "la": "Musculus biceps brachii" },
  "tambien_conocido": ["bíceps"],     // nombres comunes; el buscador los usa
  "explicacion": "2 o 3 oraciones en lenguaje llano.",
  "origen": ["..."],                  // listas de frases cortas
  "insercion": ["..."],
  "accion": ["..."],
  "inervacion": { "nervio": "Nervio musculocutáneo", "raices": "C5-C6" },
  "articulaciones": ["Hombro (glenohumeral)", "Codo"],
  "agonistas": [{ "nombre": "Braquial", "ficha": "braquial" }, { "nombre": "Braquiorradial" }],
  "antagonistas": [{ "nombre": "Tríceps braquial", "ficha": "triceps-braquial" }],
  "a_los_50": { "cambios": "Cambios típicos con la edad.", "lesiones": ["Lesión frecuente"] },
  "revision": "sin-revisar"           // o "revisada" cuando la vio un profesional
}
```

Reglas:

- Una malla pertenece a una sola ficha. Al tocar cualquiera de sus mallas se abre la ficha y se resalta la estructura completa de ese lado; aislar, ocultar y centrar actúan sobre el grupo (`grupoDe`).
- En `agonistas` y `antagonistas`, `ficha` es opcional: si está, el nombre es un enlace a esa ficha; si no, es solo texto. `nombre` puede aclarar la porción ("Deltoides, porción anterior").
- No inventar. Un campo dudoso queda vacío (`""` o `[]`); la interfaz no muestra secciones vacías. `a_los_50` vacío significa que no hay nada que se pueda afirmar con seguridad.
- Español rioplatense y lenguaje llano; el término técnico va entre paréntesis la primera vez ("abducción").
- Después de tocar una ficha: `npm run validar`. Verifica el esquema, que las mallas existan, que los enlaces apunten a fichas reales, compara el nervio con `nervio_fuente` del modelo y regenera la tabla de campos vacíos de `PENDIENTES.md`. El build corre el validador y falla si hay errores.

Para sumar una ficha: buscar los IDs de malla en `public/modelo/manifest.json` (por `nombre_en` o `nombre_es`), crear el JSON, correr `npm run validar`.

## Pendiente de documentar en próximas fases

Esquema de los JSON de ejercicios y cómo sumar un ejercicio (Fase 5).
