# Pendientes

Lo que falta completar o verificar. La regla del proyecto es no inventar datos: si hay duda, el campo queda vacío y se anota acá.

## Fichas anatómicas

Todas las fichas están marcadas `"revision": "sin-revisar"`: el contenido es anatomía descriptiva estándar, pero no lo revisó un médico ni un kinesiólogo. Cuando alguien las revise, se cambia a `"revisada"`.

La tabla de abajo la genera `npm run validar`. No editarla a mano.

<!-- auto:fichas -->
Fichas: 40. Sin revisar por un profesional: 40.

| Ficha | Campos vacíos |
|---|---|
| Aductor largo (`aductor-largo`) | `a_los_50.cambios` |
| Aductor mayor (`aductor-mayor`) | `a_los_50.cambios` |
| Braquial (`braquial`) | `a_los_50.cambios`, `a_los_50.lesiones` |
| Dorsal ancho (`dorsal-ancho`) | `a_los_50.lesiones` |
| Erector de la columna (`erector-de-la-columna`) | `inervacion.raices` |
| Glúteo mayor (`gluteo-mayor`) | `a_los_50.lesiones` |
| Glúteo menor (`gluteo-menor`) | `a_los_50.cambios` |
| Multífidos (`multifidos`) | `inervacion.raices` |
| Oblicuo externo del abdomen (`oblicuo-externo`) | `a_los_50.cambios` |
| Oblicuo interno del abdomen (`oblicuo-interno`) | `a_los_50.cambios`, `a_los_50.lesiones` |
| Pectoral menor (`pectoral-menor`) | `a_los_50.lesiones` |
| Piriforme (`piriforme`) | `a_los_50.cambios` |
| Recto abdominal (`recto-abdominal`) | `a_los_50.cambios` |
| Redondo menor (`redondo-menor`) | `a_los_50.cambios`, `a_los_50.lesiones` |
| Romboides mayor (`romboides-mayor`) | `a_los_50.lesiones` |
| Serrato anterior (`serrato-anterior`) | `a_los_50.cambios` |
| Subescapular (`subescapular`) | `a_los_50.cambios` |
| Tensor de la fascia lata (`tensor-de-la-fascia-lata`) | `a_los_50.cambios` |
| Tibial anterior (`tibial-anterior`) | `a_los_50.cambios` |
| Transverso del abdomen (`transverso-del-abdomen`) | `articulaciones`, `antagonistas`, `a_los_50.cambios`, `a_los_50.lesiones` |
| Tríceps braquial (`triceps-braquial`) | `a_los_50.cambios` |
| Vasto intermedio (`vasto-intermedio`) | `a_los_50.cambios`, `a_los_50.lesiones` |
| Vasto lateral (`vasto-lateral`) | `a_los_50.lesiones` |
| Vasto medial (`vasto-medial`) | `a_los_50.lesiones` |

Sin diferencias con los datos de nervio del modelo.
<!-- /auto:fichas -->

Otros puntos de contenido:

- Solo hay fichas de músculos. Faltan definir los campos de las fichas de huesos, articulaciones, ligamentos y tendones (origen, inserción y acción no aplican).
- Las raíces nerviosas del erector de la columna y de los multífidos quedaron vacías a propósito: los inervan ramos posteriores de muchos niveles y no hay un rango único que sea correcto.
- `a_los_50` vacío significa que no hay un cambio o lesión típica que se pueda afirmar con seguridad para ese músculo, no que falte escribirlo.

## Modelo

- 17 nombres de estructura no tienen traducción al español en la tabla TA2 de Z-Anatomy (bursas, ligamentos meniscotibiales, atlas, axis y algunas otras). Se muestran en inglés.
- 81 de las 705 áreas de origen e inserción no quedaron vinculadas a su músculo: en el modelo están nombradas por el músculo entero (por ejemplo, la inserción del bíceps braquial) y las mallas son por cabeza.
- Rendimiento en celular de gama media sin medir en un dispositivo real.
