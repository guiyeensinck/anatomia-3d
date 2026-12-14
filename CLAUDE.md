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

## Pendiente de documentar en próximas fases

Esquema de los JSON de fichas anatómicas (Fase 3) y de ejercicios, y cómo sumar un ejercicio (Fase 5).
