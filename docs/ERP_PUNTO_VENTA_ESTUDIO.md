# Estudio: punto de venta para Deposito Kandy (producto madre, sabores, presentaciones y despacho)

Fecha: 4 de diciembre de 2026. Estado: **propuesta para revisar con el dueño** antes de programar.
Complementa `docs/ERP_VENTAS.md` (caja y cobro). Nada de esto está programado todavía.

## 1. El problema

Lo que pasa hoy en Planet ERP (revisado el 4 de diciembre de 2026, solo lectura):

| Hoy | Consecuencia |
|---|---|
| Cada presentación es un producto aparte («Tampico Jumbo 2.5L» y «… 1BAN/6UNDS») | Buscar «jumbo» da 10 renglones revueltos; hay que leer para no equivocarse |
| Unidad y caja con el **mismo código de barras** (Bom Bom 24U y 1CJ/15BLS: 7406234005560) | El lector no sabe qué se vendió |
| No hay sabores: se inventan productos «SURTIDO» | No se sabe qué sabor se va ni cuánto queda de cada uno |
| ~90 golosinas se registran como «25 golosinas de Q1» | Existencia y costo de cada golosina son ficción; la utilidad sale promediada |
| El ticket tiene una sola hora y un vendedor | No se sabe cuánto tardó el pedido ni quién despachó |

**Meta**: registrar *exacto* qué salió (sabor por sabor, con su costo) **sin** que vender tarde más que hoy.

## 2. El modelo: cuatro piezas (la base ya las tiene)

```
PRODUCTO MADRE  ──  lo que se busca, se cobra y sale en el ticket
│                   «Golosina para dar a Q1», «Bom Bom Colombina», «Coca Cola Jumbo 2.5 L»
├── VARIANTES   ──  lo que se cuenta en bodega y tiene COSTO propio
│                   Tortrix Barbacoa, Señorial Picante, Colombina Sandía… (o una «única»)
├── PRESENTACIONES ─ cómo se vende o compra, con su factor en unidades
│                   Unidad ×1 · Docena ×12 (surtible) · Caja ×48 · Fardo ×6
└── PRECIOS     ──  por presentación del madre, con escalas (1 = Q1.00, 12 = Q10.00)
```

Tablas que ya existen: `products`, `product_variants` (existencia y costo promedio por variante en
`variant_costs`), `presentations` (`factor`, `is_assorted`), `barcodes` (presentación + variante, un código
vigente = una sola cosa), `prices` (por presentación y opcionalmente variante, con `min_qty`),
`sale_line_components` (qué variantes llevó una línea surtida, cada una con su costo).

### Reglas del modelo

1. **El precio vive en el madre; el costo vive en la variante.** Todas las golosinas de Q1 se venden a
   Q10 la docena, pero Tortrix Barbacoa cuesta Q0.70 y Señorial Picante Q0.62. La utilidad se calcula con
   el costo real de cada una.
2. **Una línea del ticket = madre + presentación + cantidad + reparto por variantes.** Si el producto tiene
   una sola variante, el reparto es automático y no se ve.
3. **La escala cuenta todo el madre, no cada sabor.** 7 Tortrix + 5 Señorial = 12 golosinas = 1 docena a
   Q10, aunque sean de dos sabores. (Hoy `pos_lookup` calcula escalas por presentación y variante: hay que
   cambiarlo.)
4. **Presentación surtible o cerrada.** «Docena de golosinas» es surtible (se arma con varias variantes).
   «Caja Tortrix Barbacoa 100» de fábrica es cerrada (una variante).
5. **Cada código de barras apunta a una presentación y una variante.** La bolsita Tortrix Barbacoa lleva a
   (Unidad, Barbacoa). La caja de fábrica, a (Caja, Barbacoa). Si unidad y caja traen el mismo código,
   la caja recibe un **código interno** de EVI (etiqueta).
6. **El nivel de precio es el madre.** «Golosina para dar a Q1», «a Q1.50», «a Q2», «a Q2.50» son
   cuatro madres (así ya los venden hoy y son sus 4 más vendidos).

## 3. Cómo se ve en pantalla (tres toques)

1. **Buscar** «golo q1» o «jumbo 2.5» → un renglón por madre, con existencia en Tienda y Bodega.
2. **¿Cuántos?** → número + botones de presentación con precio: `Unidad Q1.00 · Docena Q10.00 · Caja (4 doc.) Q38.00`.
   Teclado: `2` → flecha → Enter. Atajo: `2d` = 2 docenas, `3f` = 3 fardos.
3. **Reparto** (solo si el madre tiene varias variantes) → cuadrícula de las variantes con buscador interno:
   - Celular: tocar la tarjeta suma 1; tiene `−`, campo y `+` (como el conteo de caja).
   - PC: escribir «tor» filtra, número, Tab al siguiente.
   - Lector: cada bolsita escaneada suma a su variante.
   - Contador arriba: **«24 de 24 — listo»** o **«faltan 5»**. Botón «Completar con…» pone el resto en una.
   - Botón «Como siempre»: aplica la combinación habitual guardada (`assortment_templates`).

### Ticket (impreso)

```
DEPOSITO KANDY                      PEDIDO P-0412
  JUEVES 03/12/2026   17:30            ← lo más grande
Abierto 17:22 · Despacho 17:25 · Cobrado 17:30
Cliente: ISAIAS SICA (CF)   Tomó: Ne-cu   Despachó: Kil-cu
-----------------------------------------------
2 doc  Golosina para dar a Q1        Q20.00
       Tortrix Barbacoa 6 · Tortrix Limón 6
       Señorial Picante 12
3 fdo  Coca Cola Jumbo 2.5 L         Q294.00
20 u   Bom Bom Colombina             Q200.00
       Sandía 5 · Surtido 5 · Cool 5 · Fresa 5
-----------------------------------------------
TOTAL                                Q514.00
```

El reparto va en letra pequeña bajo su madre. El **ticket de despacho** es igual pero sin precios, agrupado
por ubicación (Tienda / Bodega 2) y con una casilla por línea.

## 4. Dos formas de vender

| | Mostrador | Pedido dictado (para despacho) |
|---|---|---|
| Quién | Una persona | Toma pedido → despacha → chequea/empaca → cobra (pueden ser la misma) |
| Reparto | En el momento (escaneando o «Como siempre») | Puede quedar **pendiente**: lo completa quien despacha, escaneando lo que saca |
| Horas | Abierto, cobrado | Abierto, mandado a despacho, despacho empezó, chequeado, cobrado |
| Estado | Venta confirmada al cobrar | Pedido en borrador con número → venta al cobrar |

**Regla**: nada se cobra con reparto pendiente; la existencia de cada variante baja cuando se confirma.

## 5. Simulación de casos

Datos de ejemplo (inventados para la simulación):

| Variante (madre «Golosina para dar a Q1») | Costo | En Tienda | En Bodega |
|---|---|---|---|
| Tortrix Barbacoa | Q0.70 | 40 | 200 |
| Tortrix Limón | Q0.70 | 8 | 100 |
| Señorial Picante | Q0.62 | 30 | 0 |
| Diana Quesitos | Q0.80 | 0 | 50 |

Precios del madre (lista Público): Unidad Q1.00 · Docena (12) Q10.00 · Caja (48) Q38.00.

| # | Caso | Qué pasa | Resultado esperado |
|---|---|---|---|
| S01 | 3 fardos de Coca Jumbo 2.5 L (sin sabores) | Buscar → «3» → Fardo | 1 línea, 18 unidades salen, sin reparto |
| S02 | 2 docenas golosinas: Barbacoa 6, Limón 6, Picante 12 | Reparto 24/24 | Precio Q20.00. Costo 6×0.70+6×0.70+12×0.62 = **Q15.84**. Utilidad Q4.16 (20.8 %) |
| S03 | Mismo pedido pero todo «golosinas de Q1» como hoy | — | Imposible en EVI: no existe variante genérica (ver S20) |
| S04 | Escanean 14 bolsitas sueltas variadas | Cada escaneo suma a su variante | Escala del madre: 1 docena Q10 + 2 unidades Q2 = **Q12.00** |
| S05 | 2 docenas con Limón 10 (solo hay 8 en Tienda) | Celda Limón en dorado «hay 8» | No deja pasar de 8 desde Tienda; ofrece «sacar 2 de Bodega» (si se decide así) |
| S06 | Reparto 20 de 24 | Contador «faltan 4» | «Cobrar» deshabilitado; «Completar con…» o «Como siempre» |
| S07 | Reparto 26 de 24 | Contador «sobran 2» | Pregunta: ¿subir a 26 (2 docenas + 2 u) o quitar 2? |
| S08 | Pedido dictado «2 docenas de Q1» sin reparto | Va a despacho con «reparto pendiente» | Despachador escanea al sacar; el pedido se completa solo |
| S09 | Despachador escanea una golosina de Q2 dentro de una docena de Q1 | Ese código es de otro madre | Aviso: «Esa es de Q2; va en otra línea» (no se mezcla) |
| S10 | Caja surtida Wafer Rich 16: Naranja 5, Fresa 10, Vainilla 1 | Reparto 16/16 | Una línea «1 caja Wafer Rich» con 3 componentes |
| S11 | Caja Tortrix Barbacoa 100 de fábrica (cerrada) | Escanea código de caja | Línea directa, variante Barbacoa, sin reparto |
| S12 | Bom Bom unidad y caja con el mismo código | Al importar, el índice único lo rechaza | La caja recibe código interno; o al escanear pregunta «¿unidad o caja?» (decidir) |
| S13 | Compra nueva de Barbacoa a Q0.85 | Costo promedio sube | Precio sigue Q10; si el margen del madre baja del mínimo, aviso dorado al dueño |
| S14 | Docena a Q7 con costo Q8.40 | Bajo costo | Pide aprobación (regla que ya existe) |
| S15 | Anular venta S02 | Devuelve cada variante | Barbacoa +6, Limón +6, Picante +12, a su ubicación de salida |
| S16 | Cliente devuelve 6 Picante vencidos | Devolución parcial (fase siguiente) | Sale 6 de Picante a ubicación «pérdida» |
| S17 | Tienda mayorista con lista «Mayoreo» (docena Q9.50) | Cliente con su lista | Mismo reparto, otro precio |
| S18 | Despacho no encuentra 3 de Picante | Marca «faltó» | El pedido baja a lo que salió; el cobro se recalcula antes de confirmar |
| S19 | Golosina pasa de Q1 a Q1.25 | Cambia de madre | Se archiva la variante vieja y se crea en el madre nuevo con su existencia trasladada (historia intacta) |
| S20 | Llega una golosina nueva que no está registrada | No se encuentra | Dueño o gerente la crea desde el reparto en un paso (nombre, costo, código); el cajero no |
| S21 | Dos cajeros venden el último Limón a la vez | Carrera | El segundo recibe «sin existencia» al confirmar y el ticket no se pierde (regla actual) |
| S22 | Caja abierta: se venden 5 unidades de una caja de 48 | Unidad de una presentación cerrada | Sale de la variante en unidades; la caja abierta queda registrada (ya existe en inventario) |

Casos agregados por la revisión de Codex (abogado del diablo):

| # | Caso | Resultado esperado |
|---|---|---|
| S23 | El cliente agrega o quita después de mandar a despacho | El pedido guarda cambios con quién y a qué hora; el despachador ve «cambió» en su ticket |
| S24 | Un sabor no alcanza en ninguna bodega | Se marca faltante por sabor; se cobra el parcial o se cambia de sabor (S26) |
| S25 | Otra venta consume la existencia mientras se despacha | Al mandar a despacho se **aparta** la mercadería; se vuelve a validar al cobrar |
| S26 | Falta un sabor y el cliente acepta otro del mismo madre | Se registra el sabor que salió de verdad; mismo precio (el precio es del madre) |
| S27 | Caja o fardo incompleto o dañado | No se vende como cerrado; sale en unidades y lo dañado va a pérdida |
| S28 | Código que no identifica un solo empaque | Al escanear muestra madre + presentación + sabor; si hay duda, pregunta |
| S29 | Lista mayorista + escala + descuento a mano | El ticket muestra el precio aplicado; descuento sobre el límite pide aprobación |
| S30 | «Como siempre» ya no es lo que el cliente quiere | Es solo sugerencia editable; despacho confirma lo que salió |
| S31 | Pedido preparado que el cliente no recoge o cancela | Se libera lo apartado (manual o al vencer el plazo) con motivo; no es venta |
| S32 | Se escaneó algo que no llegó a la bolsa | Paso de **chequeo** final (quién y hora) antes de cobrar |

## 6. Lo que cambia en la base (SQL nuevo, revisado por `database-reviewer`)

1. **Escalas por madre**: el precio de una línea surtida cuenta las unidades de todas las variantes del madre
   en la venta (`list_price` / `confirm_sale`).
2. **Componentes en cualquier presentación surtible**, no solo cajas surtidas: `sale_line_components` ya
   existe; `confirm_sale` debe aceptarlos y validar que sumen `quantity × factor`.
3. **Pedido de despacho**: `sales` en borrador con número desde que se abre, y horas/personas: abierto,
   mandado a despacho, despacho empezó (quién), chequeado (quién), cobrado.
4. **Ubicación por línea** (si se decide vender desde Bodega): de dónde sale cada componente.
5. **Búsqueda por madre**: `pos_lookup` devuelve madres con sus presentaciones, precios y existencia por
   variante y ubicación, en una sola llamada.

Huecos concretos que encontró Codex en el SQL actual:

- `app.sale_price` (`10_rpc_ventas_caja.sql`) busca la escala por presentación y variante: no suma sabores.
- `app.sale_issue_line` solo acepta componentes si la presentación es `is_assorted` y exige la capacidad
  exacta: una docena normal con varios sabores no tiene camino.
- `sales.location_id` es **una** ubicación por venta; `sale_line_components` no guarda ubicación. Sacar de
  Tienda y Bodega en el mismo pedido pide una columna nueva (o dos salidas).
- `confirm_sale` crea y confirma en un solo paso; el pedido en borrador, el apartado de mercadería y las
  horas de despacho son nuevos.
- Costo: se usa `variant_costs.avg_cost` (promedio por variante en toda la empresa), no por bodega.

## 6b. Velocidad: que no tarde más que «25 golosinas de Q1»

- **Mostrador con lector**: escanear *es* el reparto. No hay paso extra: pim, pim, y la escala arma la docena.
- **Mostrador sin lector y con prisa**: «Como siempre» llena el reparto en un toque (si el dueño lo permite).
- **Pedido dictado**: quien toma el pedido **no** reparte («2 docenas de Q1»); el reparto lo hace quien
  despacha, escaneando lo que saca. Nadie captura dos veces.
- Las bodegas no se deciden en cada venta: la línea sale de Tienda y solo si no alcanza aparece la opción.

## 7. Decisiones del dueño (4 de diciembre de 2026)

1. **Bodegas: se vende global, sin traslados.** Hay Exhibición (tienda), Bodega 1, Bodega 2, Bodega 3 y
   Bodega trasera, todas conectadas al mismo punto de venta. Trasladar en días de plaza no es práctico.
   El sistema **sí** debe saber qué hay en cada una y **decirle a quien despacha dónde ir** (ver §8).
2. **Cobro**: lo normal es que la caja cobre de una vez. Pero hay que estandarizar tres casos: el cliente
   solo pregunta cuánto es, deja un **anticipo**, o hace el pedido y regresa en 10–20 minutos a pagar (ver §9).
3. **Código repetido unidad/caja**: la caja lleva código interno de EVI. Lo normal es elegir el madre y luego la
   presentación: «Coca Jumbo» → «Bandeja de 6». El ticket dice «1 bandeja Coca Jumbo» y salen 6 unidades.
4. **Madre = nivel de precio**: sí. «Golosina para dar a Q1» es como la Coca Jumbo, pero con sabores. Si Tortrix
   saca una Barbacoa para dar a Q2, es variante del madre «para dar a Q2», no del de Q1.
5. **«Como siempre» con prisa**: *pendiente de responder*.
6. **Margen**: hoy se maneja 5–10 % sobre el precio, pero el dueño quiere que el sistema calcule el margen
   necesario a partir de los gastos de operación (ver §10).
7. **14 golosinas sueltas = Q12.00, forma A (confirmado)**: docenas completas a precio de docena y el resto a
   precio de unidad. Hoy `/vender` cobra prorrateado (Q11.67): hay que cambiarlo.
8. **Pedido «Listo» esperando**: avisar a los **10 minutos** (amarillo) y a los **15** (dorado fuerte).
9. **Anticipo**: el cliente deja su lista y un anticipo (ej. Q500); al quedar listo el pedido (Q1,800) se le avisa
   «ya está, solo falta Q1,300»; regresa, paga el resto y se entrega. **No se entrega sin pagar completo.**
   El crédito es otro tema (fase aparte).
10. **Tiendita (venta al por menor dentro del depósito)**: helados, golosinas y juguitos por unidad. A veces el
   cliente con pedido grande toma cosas de la tiendita y hoy se apuntan y cobran aparte. Idea para después:
   «Agregar a la cuenta del pedido», que aparecen al final del ticket como sección *Tiendita*. Por ahora fuera de
   alcance.

## 8. Despacho guiado (pantalla tipo cocina, «KDS»)

Para que un colaborador nuevo sepa adónde ir sin preguntar.

- Cada variante tiene existencia **por ubicación** y cada ubicación un **orden de recorrido** (Exhibición →
  Bodega 1 → 2 → 3 → trasera).
- Al mandar el pedido a despacho, el sistema arma la **lista para traer agrupada por ubicación**:
  «Bodega 3: 3 bandejas Coca Jumbo» · «Exhibición: 2 docenas golosina Q1». Sugiere la primera ubicación del
  recorrido donde alcanza; si no alcanza en una, parte la línea en dos.
- Quien despacha confirma cada renglón (tocar o escanear). Si sacó de otra bodega, lo cambia ahí. Lo que confirma
  es lo que baja de existencia en **esa** ubicación.
- Al terminar marca **«Listo / empacado»** y cuántos **bultos**: cajas, bolsas, paquetes.
- Al entregar marca **«Entregado»**. Hora exacta y persona, para cruzar con las cámaras.
- La pantalla de despacho muestra los pedidos en columnas: **Por sacar · Sacando · Listo, esperando pago ·
  Pagado, por entregar**, con el tiempo que lleva cada uno.
- En mostrador (sin despacho) la venta sale de Exhibición; si no alcanza, de la siguiente del recorrido.

## 9. Estados del pedido y del cobro (estándar)

```
Cuenta (solo cuánto es) ─┐
                         ├─> Pedido tomado ─> Sacando ─> Listo (bultos) ─> Pagado ─> Entregado
Anticipo ────────────────┘                                    ▲
                                       el cliente regresa y paga el resto
```

| Estado | Qué significa | Hora y persona |
|---|---|---|
| Cuenta | Solo se dijo el total; no aparta nada; se puede volver pedido | Quién la hizo |
| Pedido tomado | Con número; aparta la mercadería | Abierto por |
| Sacando | Alguien está trayendo de las bodegas | Despacho empezó, por quién |
| Listo | Empacado, con bultos contados | Listo a las…, por quién |
| Pagado | Caja cobró todo (o completó el anticipo) | Cobrado por |
| Entregado | Salió con el cliente | **Hora exacta**, quién entregó |

Reglas propuestas: no se entrega sin estar pagado (salvo cliente con crédito). El anticipo es un pago de caja
ligado al pedido y se descuenta al cobrar. Un pedido «Listo» que nadie recoge avisa a la hora de esperar
(plazo por definir) y se puede liberar con motivo.

## 10. Margen necesario según los gastos (fase de reportes)

El sistema calcula cuánto debe dejar cada venta para cubrir la operación:

- Gastos del mes por tipo: luz, salarios, sueldos de gerentes, internet, nube, combustible, alimentación, renta…
  (ya existen las cuentas y movimientos de dinero; falta clasificarlos).
- **Margen necesario = gastos del mes ÷ ventas del mes**. Ej.: gastos Q18,000, ventas Q300,000 → 6 %.
- Aviso dorado cuando un madre deja menos que ese margen (con el costo real de cada sabor).

## 11. Preguntas abiertas

1. ¿«Como siempre» (combinación habitual) cuando hay prisa? Opciones: siempre, nunca, o solo en mostrador
   (recomendado; en despacho siempre se escanea).

## 12. Escaneo por docena con «presentación fija» (idea del dueño, 4 de diciembre de 2026)

- Se escanea la bolsita de un sabor (Tortrix Barbacoa). Como el código es de la **unidad**, pregunta:
  **«¿Unidad o docena?»**.
- Casilla **«Mantener esta presentación para todo el madre en esta venta»** (marcada por defecto). Desde ahí,
  cada bolsita de cualquier sabor del mismo madre que se escanee suma **1 docena** de ese sabor y baja
  **12 unidades** de su existencia, sin volver a preguntar.
- Arriba se ve el modo activo: «Golosina para dar a Q1: siempre docena · Cambiar».
- Ticket: «4 docenas Golosina para dar a Q1 — Q40.00» y debajo los sabores en pequeño (Barbacoa 2 · Limón 1 ·
  Picante 1).
- Si un sabor no tiene 12 en Exhibición, avisa y busca en Bodega 1, 2, 3…
- Esto **reemplaza** a «Como siempre» en casi todos los casos: se escanea una bolsita por docena, rápido y exacto.

### 12b. Prueba destructiva (Codex, 4 de diciembre de 2026) y equilibrio

Caso real del dueño: vendió 2 bandejas de Coca Jumbo con la presentación fija y después no pudo vender 1 unidad
suelta. Codex encontró 20 formas de romper el modo fijo (R01–R20). Las principales: mezclar unidad y docena del
mismo madre (R01–R03), cajero nuevo que no ve el modo (R04), doble lectura del lector (R05), escanear solo para
consultar precio y que sume (R19), el despacho que escanea para confirmar y multiplica ×12 (R10), sabor con menos
de 12 (R13–R14) y el modo que sobrevive a otra venta (R12).

**Reglas nuevas (reemplazan la casilla marcada por defecto de §12):**

1. **Forma habitual por madre, en el catálogo** — no en cada venta. «Golosina para dar a Q1»: escanear suma
   **1 docena**. «Coca Jumbo»: **pregunta** (unidad o bandeja). La decide el dueño o gerente.
2. **Cada suma muestra un aviso** «+1 docena · Tortrix Barbacoa (12 u)» con **Era unidad** (tecla U) y
   **Deshacer** (Supr). Corrige existencia y precio al instante.
3. **«Próxima lectura es unidad»** (tecla U antes de escanear; botón en celular): vale para **una sola** lectura.
4. **Cada línea se puede cambiar**: «Pasar 1 a unidad» / «Pasar 1 a bandeja». En el ticket, el madre agrupa sus
   presentaciones: «Coca Jumbo: 2 bandejas de 6 · 1 unidad».
5. «Repetir sin preguntar» existe pero **apagado** por defecto, y se borra al terminar la venta.
6. **Consultar precio (F3)** no suma al ticket.
7. **En despacho** la presentación la pone el pedido («2 docenas de Q1»): cada lectura llena esa línea hasta
   completarla; no hay modo fijo.
8. **No alcanza para una docena**: avisa cuánto hay y ofrece sacar de otra bodega o vender esas como unidades.
9. Lector: dos lecturas del mismo código en menos de 300 ms cuentan como una (rebote).

## 13. Simulación ejecutada (4 de diciembre de 2026)

Código en `docs/simulacion_pos/` (`motor.py` con las reglas, `pruebas.py` con los casos). Se corre con
`python docs/simulacion_pos/pruebas.py`. Montos en centavos; la existencia solo baja al confirmar.

**Ronda 1 — reglas de §12b tal como estaban: fallan 4 de 23 casos.**

| Caso | Por qué falla | Rediseño |
|---|---|---|
| R07 · 10 golosinas sueltas de varios sabores | 20 toques (U + escanear cada una) | **U dos veces = modo unidad fijo** (chip visible) hasta U otra vez o fin de venta: 13 toques |
| S04 · 14 sueltas variadas | 28 toques | Igual que R07: 16 toques |
| R11 · 3 docenas; el Limón era 1 unidad | «Pasar 1 a unidad» cambió el **último sabor** (Picante): el total salía bien (Q21.00) pero la existencia mal, **sin que nadie lo note** | Los cambios se hacen **por sabor** (tocar «Limón» dentro de la línea) |
| R14 · Quesitos: 5 en Bodega 2 y 7 en Bodega 3 | Ninguna bodega tiene 12 sola → no se podía vender | Una docena puede **salir de varias bodegas** en orden de recorrido (la lista de despacho dice «5 de B2 y 7 de B3») |

**Ronda 2 — rediseño: pasan 23 de 23.** Pruebas al azar: 20,000 ventas con hasta 40 acciones cada una
(escanear, elegir, U, era unidad, deshacer, cambiar, consultar, confirmar). Al hacer más estricta la regla de
despacho apareció una falla nueva:

| Falla | Qué pasaba | Rediseño |
|---|---|---|
| Despacho pasaba lo pedido (120 de 20,000) | Quien despacha cambiaba una docena a unidad y volvía a escanear: salía más de lo pedido | **En despacho no se cambian presentaciones**: el pedido manda; si el cliente cambia, se edita el pedido (S23) |

**Ronda 3 — 80,000 ventas al azar (4 semillas): 0 invariantes rotas.** Lo que se comprueba en cada acción:
existencia nunca negativa en ninguna bodega; lo asignado a cada línea = factor de su presentación; los sabores
suman la línea; el ticket cuadra con las líneas; al confirmar, la existencia baja exactamente lo vendido; el modo
fijo no pasa a la venta siguiente; despacho nunca pasa lo pedido; la segunda caja que vende lo último es
rechazada y conserva su ticket.

**No se puede simular aquí** (se prueba en el navegador al programar): R06 código mal impreso que lee otro sabor
(solo se mitiga mostrando el nombre en el aviso), R08 cajero que no mira el aviso, R16–R17 foco del teclado y
tamaño de botones en celular.

**Para el dueño**: con la forma A, 6 Coca sueltas se cobran Q98.00 (precio de bandeja) y no Q99.00. Es lo mismo que
las golosinas; confirmar que así lo quiere.

### Reglas finales (v2)

Las 9 de §12b, más: (10) U dos veces = modo unidad fijo; (11) los cambios dentro de una línea son por sabor;
(12) una presentación puede salir de varias bodegas en orden de recorrido; (13) en despacho no se cambian
presentaciones, se edita el pedido.

## 14. Simplificación (4 de diciembre de 2026, pedido del dueño)

Las reglas v2 (§13) eran correctas pero en pantalla confundían (pregunta, F4, F6, Supr, repetir, siempre).
Se cambió a **una sola forma: qué y cuántas, como en papel**.

1. Leer un código o escribir el nombre abre «¿Cuántas?». El sabor leído o nombrado va primero.
2. Se escribe `3d` (3 docenas), `5u`, `2f`, `md` (1 media docena; iniciales) o solo el número (de la
   presentación marcada). Vacío + Enter = 1. En tablet o celular: botones grandes y teclado numérico.
3. Varios sabores en la misma ventana, un renglón por sabor («Barbacoa 3d, Limón 3d»); ↑ ↓ entre ellos.
4. El ticket muestra «12 × Docena» con el desglose por sabor; cada sabor guarda su costo.
5. **Escala por madre**: se cuenta sumando todos los sabores (12 bolsas de 4 sabores = escala de 12).
6. **Forma A solo si conviene al cliente**: las sueltas se cobran como la presentación mayor solo si sale
   más barato que la escala de sueltas (12 golosinas de Q1 → docena Q10 sí; 12 bolsas a Q9.50 → no).
7. Se quitaron la pregunta automática, F4, F6, Supr, «repetir» y «siempre así». F2 y F9 siguen.

**Pendiente en la base:** `confirm_sale` calcula la escala por línea (por sabor). Con la escala por madre la
app manda un precio menor y la base lo guarda como descuento manual; para cajeros con límite de descuento
puede pedir autorización. Arreglo: SQL que cuente la escala por producto madre (pasar por `database-reviewer`).

## 15. Combos y bonificaciones (programado: `33_combos.sql`; ver «Cómo quedó» al final)

Lo que pasa en la tienda:

- Las empresas (Tortrix y otras) ponen metas. Al llegar, bonifican efectivo y docenas. Ejemplo: 36 docenas;
  18 son del dueño (se venden normal, costo Q0) y 18 se usan para combos.
- **Combo pedido por el cliente**: «deme un combo de Tortrix». Él lo arma: 6 docenas pagadas
  (3 Barbacoa + 3 Picante) + 1 docena gratis (1 Twist). Después pide más que no entran en el combo.
- **Combo de liquidación**: producto por vencer, por ejemplo «3 por Q25» aunque se pierda; con límite.
- El combo existe mientras haya de dónde sacar el regalo (o hasta su límite). Al acabarse, desaparece.

Modelo propuesto (aprovecha `promotions` y `promotion_items` de `04_terceros_precios.sql`, tipos `combo`
y `liquidacion`, y `check_promotion` de `10_rpc_ventas_caja.sql`, que ya exige el lote en liquidación):

1. **Apartado de bonificación**: ubicación interna no vendible «Promociones». La compra bonificada
   (`is_bonus`) entra a Q0; un traslado manda las 18 docenas del combo a «Promociones».
2. **Combo** = nombre, partes y límite:
   - parte pagada: «6 docenas de cualquier golosina de Q1» (madre o categoría), precio normal;
   - parte gratis: «1 docena», sale de «Promociones» a Q0;
   - límite: lo que haya en «Promociones», o `max_uses` (liquidación: N combos y solo los lotes autorizados).
3. **En /vender**: «Combo» aparece en el buscador como un producto («combo tortrix»). Se abre la misma
   ventana «¿Cuántas?» con dos bloques (pagadas: faltan 3; regalo: falta 1). No deja agregar el combo
   incompleto. Lo que se pida aparte va como línea normal.
4. Liquidación «3 por Q25»: precio fijo del combo, repartido entre sus líneas, con `promotion_id`
   (la base no lo cuenta como bajo costo sin autorización porque es liquidación).

Preguntas abiertas para el dueño:
- ¿Las 6 docenas pagadas pueden mezclar empresas (Tortrix + Diana), o cada combo es de una empresa?
- ¿Se puede llevar 2 combos en la misma venta (12 + 2)?
- En liquidación, ¿el límite es por venta, por cliente o total?

### Cómo quedó (programado el 4 de diciembre de 2026, sin commit)

Respuestas del dueño: el combo **no** es solo de una empresa; el cliente arma su combo y después pide
extras fuera del combo; hay combos de liquidación a pérdida con límite.

Se simplificó el modelo de arriba: **no hay ubicación «Promociones»**. El regalo sale de la existencia normal
y lo que se cuenta es un **cupo de regalos** en el combo (`promotions.gift_stock`, en presentaciones).

- **Dos tipos** (`promotions.kind = 'combo'`, `combo_mode`):
  - `regalo`: «Pagá 6, llevá 1 de regalo». Las pagadas van a precio de lista y el regalo a Q0. Cada combo
    vendido baja el cupo; al anular la venta, vuelve. Con cupo 0 el combo deja de salir en Vender.
  - `precio`: «3 por Q25». El precio se reparte entre las piezas al centavo y puede ser bajo costo.
- **Topes**: máximo por venta (`max_per_sale`) y en total (`max_uses`, sin contar anuladas), para los dos tipos.
- **Productos**: cada renglón es una presentación (cualquier sabor) con su papel, `paga` o `regalo`.
  Pueden mezclarse empresas.
- **Quién hace qué**:
  - crear y cambiar: `promociones.editar` (Dueño y Gerente);
  - **activar y sumar regalos: solo el Dueño**, porque es vender a pérdida o regalar. Lo exige un trigger.
- **La base revisa al confirmar** (trigger en `sales`), con `for update` para que dos cajas no vendan el último
  regalo:
  - combo completo (`paga = n × 6`, `regalo = n × 1`);
  - cupo, topes y total exacto en los combos de precio.
- **Pantallas**:
  - `/productos/combos`: crear, activar, pausar, terminar (con doble toque) y «+18 regalos».
  - En `/vender`, los combos activos salen como botones bajo el buscador. La ventana pide cuántos combos y,
    por sabor, cuántas se pagan y cuántas de regalo («faltan 3»). Solo agrega el combo completo.
  - En el ticket, el combo va arriba como un bloque y se quita entero. Sus piezas no cuentan para la escala
    del madre, pero sí gastan existencia.
- **Pendiente**: la devolución después del cierre no repone el cupo (el regalo ya se entregó). Falta
  `combos` en el ticket impreso (parte F).
