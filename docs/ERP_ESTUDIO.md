# EVI ERP — Estudio de transformación

> Versión 1.0 · 2 de diciembre de 2026
> Base: código actual de EVI (`supabase/schema.sql`, `src/services`), las conversaciones del dueño
> sobre cajas por empresa, movimientos entre empresas, ventas, cajas surtidas y pruebas, y una
> revisión independiente hecha con Codex.
> Referencia: Odoo, tomando sus ideas buenas y dejando fuera su complejidad.

---

## 0. Resumen

**El negocio:** cuatro empresas, cada una con su NIT y un rubro distinto:

| Empresa | Rubro | Lo que exige al sistema |
|---|---|---|
| E1 | Abarrotería / depósito | Presentaciones (caja, fardo, unidad), cajas surtidas, mucho producto de bajo precio |
| E2 | Granos básicos | Venta por peso (quintal, arroba, libra), báscula, mermas por humedad y limpieza, precios que cambian seguido |
| E3 | Calzado | Variantes por **talla y color**, compras por curva de tallas, cambios de talla, liquidaciones de temporada |
| E4 | Farmacia | Lotes y vencimiento obligatorios, venta fraccionada (caja, blíster, tableta), receta médica, registro sanitario. **No vende controlados** (§4.16) |

No venden lo mismo, así que cada producto pertenece a una sola empresa. Pueden compartir local,
personal y gastos, pero **cada empresa cobra en su propio cajón**. Cada lugar tiene un **gerente**; el
dueño ve todo de forma global. Granos básicos abre **los días que el dueño habilita** (en el local o
saliendo a vender en camión) y el resto de la semana sus productos se venden en la abarrotería, con el
NIT de granos (§4.13). Hoy facturan en **otro sistema** con **CARI Latinoamérica, S.A.**
(Q0.50 por documento): todo se registra dos veces (§4.12). No hay contador que defina métodos: las
decisiones de costos y precios de este estudio son recomendaciones para operar de forma ordenada.

EVI hoy es una app de finanzas **personales**: cada dato es de un usuario, casi todo se puede editar o
borrar (las cuentas se archivan, pero sus transferencias se pueden borrar y su saldo inicial se puede
cambiar) y el saldo se calcula sumando varias tablas. **Nada de eso sirve como base de un ERP.**

Para que el ERP no se rompa, se construye sobre **seis piezas que se diseñan una sola vez** y que
todos los módulos usan igual:

| # | Pieza base | Qué evita |
|---|---|---|
| 1 | **Empresa en cada dato** y permisos por empresa y por acción | Que se mezclen el dinero o los datos de las empresas |
| 2 | **Documentos con estados**: Borrador → Confirmado → Anulado | Que se modifique o borre algo que ya pasó |
| 3 | **Kardex como movimientos "de un lugar a otro"** | Stock duplicado, negativo o que no cuadra |
| 4 | **Libro de dinero único** (cada salida tiene su entrada) | Saldos que dependen de sumar 6 tablas distintas |
| 5 | **Confirmar en el servidor, de una sola vez, con clave única** | Doble clic, reintentos sin internet, dos vendedores a la vez |
| 6 | **Bitácora y autorizaciones** | No saber quién hizo o autorizó algo |

Con eso listo, cada módulo (compras, ventas, caja, deudas…) es solo un tipo de documento que, al
confirmarse, escribe en el Kardex y en el libro de dinero.

---

## 1. Qué tomamos de Odoo y qué no

| Tomamos (es lo que hace que Odoo no pierda datos) | Dejamos fuera (es lo que lo hace difícil) |
|---|---|
| Multiempresa: cada registro dice de qué empresa es | Cientos de opciones de configuración por módulo |
| Inventario como **movimiento de una ubicación a otra** (Proveedor → Bodega → Cliente), incluidas ubicaciones "virtuales" para pérdidas y ajustes | Rutas de varios pasos (recoger, empacar, enviar) y reglas de reabastecimiento automático |
| Compras en 3 pasos: **Orden → Recepción → Factura del proveedor** | Lenguaje contable en pantallas de operación ("asiento", "diario", "conciliación") |
| **Kits** (caja surtida que se arma al vender) y **ensamble** (caja armada antes) | Módulo de manufactura completo |
| Sesiones de punto de venta con **apertura y cierre de caja** | Contabilidad analítica, multimoneda, multinivel de aprobaciones configurable |
| **Listas de precios** por cliente y cantidad, con vigencia | Plantillas de correo, portal de clientes, sitio web |
| Documentos confirmados que no se editan; se corrigen con nota o reverso | Menús de 3 niveles con pantallas que se parecen entre sí |

**Regla de diseño de pantallas:** cada pantalla hace una sola tarea, con pasos numerados, un solo
botón principal y el resultado visible al final ("Se descontaron 24 unidades: 6 manzana, 6 vegetal…").
Colores: gris, blanco y negro; solo se usa color para avisos (rojo = bloqueado, ámbar = requiere
autorización, verde = confirmado).

---

## 2. Dónde se rompe EVI hoy (verificado en el código)

| # | Falla | Evidencia | Gravedad |
|---|---|---|---|
| R1 | No existe "empresa": todo es por `user_id` y las reglas de acceso son "solo lo mío" | `schema.sql:199-217`, políticas `schema.sql:441-455` | Crítica |
| R2 | Lo confirmado se edita y se borra: `update` (incluido el monto) y `delete` en movimientos y cuentas por cobrar; `delete` en cuentas y transferencias (estas no tienen `update`) | `schema.sql:506-510, 839-841, 947, 1079`; `movementService.ts:177` | Crítica |
| R3 | Borrar una cuenta borra en cascada sus transferencias (cambia el saldo de **otra** cuenta); borrar un gasto dividido borra sus deudas | `account_transfers ... on delete cascade` (`schema.sql:1051`); `receivables.movement_id ... on delete cascade` (`schema.sql:774`) | Crítica |
| R4 | "Ajustar saldo" cambia el saldo inicial en silencio: no deja registro de la diferencia | `accountService.ts:55-60` | Alta |
| R5 | El saldo sale de sumar 6 fuentes (movimientos, cobros, partes de otros, transferencias, abonos). Cada módulo nuevo agrega otra suma | `vw_account_balances`, `schema.sql:1206-1230` | Crítica |
| R6 | Casi todas las escrituras salen del navegador directo a las tablas; solo dos operaciones de negocio pasan por una función del servidor (`close_event_and_transfer`, `create_split_expense`) | `src/services/*` (`insert`/`update`/`delete` directos) | Crítica |
| R7 | Sin clave de intento: un doble clic o un reintento sin internet crea otro registro | `movementService.ts:118-138` | Crítica |
| R8 | Las deudas solo están "pendiente" o "cobrado": no hay abonos parciales ni saldo pendiente | `receivables.status`, `schema.sql:777` | Alta |
| R9 | No hay bitácora de quién hizo, cambió o autorizó algo | Tablas sin autor ni autorizador | Alta |
| R10 | No hay productos, inventario, clientes, proveedores, compras ni ventas | Tablas de `schema.sql` | Crítica (hay que crearlos) |
| R11 | No hay pruebas automáticas (el spec las descartó para el MVP) | `package.json` sin herramienta de pruebas; `EVI_SPEC.md §1.3` | Crítica |
| R12 | Montos `numeric(12,2)`: alcanza para dinero, pero no para costos unitarios (Q0.4583 por unidad) ni para cantidades fraccionadas | `schema.sql` | Media |

> Nota: Codex marcó que `create_split_expense` no valida que las partes sumen el total. No es una
> falla: en EVI el movimiento guarda **solo tu parte**, así que no hay total contra el cual validar.

**Conclusión:** se reutiliza la tecnología (Next.js, Supabase, inicio de sesión, componentes, utilidades
y reglas de calidad). La base de datos y los flujos de negocio se rehacen.

---

## 3. Las seis piezas base

### 3.1 Empresas, usuarios y permisos

- Tablas: `companies` (nombre, NIT, régimen de IVA), `company_members` (usuario, empresa, rol),
  `roles` y `permissions` (acciones: `venta.confirmar`, `venta.anular`, `descuento.autorizar`,
  `caja.abrir`, `caja.cerrar`, `compra.confirmar`, `intercompania.autorizar`, `precio.cambiar`…).
- **Todo dato de negocio lleva `company_id`**. Las reglas de acceso (RLS) verifican que el usuario sea
  miembro de esa empresa, y las operaciones del servidor verifican el **permiso de la acción**.
- La "administración central" es un rol que ve varias empresas, pero cada pantalla muestra **una
  empresa a la vez** (selector arriba). Los reportes consolidados suman empresas sin mezclar libros.
- Roles iniciales: **Dueño** (ve todas las empresas), **Gerente** (uno por empresa; autoriza dentro de
  sus límites), **Vendedor**, **Bodeguero**,
  **Cajero**, **Contador** (solo lectura + reportes), **Regente** (farmacia: recetas,
alertas sanitarias). Una persona puede tener varios roles en una empresa.

**Delegar sin perder el control** (el dueño hoy ve casi todo):

1. **Empezar con todo en el Dueño.** Al arrancar, los límites del Gerente son bajos: casi todo le
   llega al dueño para autorizar.
2. **Subir límites por empresa** cuando el Gerente demuestre que funciona. Los límites son **por
   empresa** y se cambian desde una pantalla del Dueño. Límites iniciales (confirmados por el Dueño el
   2 de diciembre de 2026; se pueden subir después):

   | Límite del Gerente | Abarrotería | Granos | Calzado | Por qué distinto |
   |---|---|---|---|---|
   | Descuento manual por venta | 5 % | 3 % | 10 % | Granos tiene margen chico; calzado negocia más por par |
   | Devolución o anulación por documento | Q200 | Q300 | Q500 | El calzado vale más por unidad |
   | Pago a proveedor por documento | Q2,000 | Q5,000 | Q5,000 | Granos compra por quintales; calzado por lotes |
   | Crear o activar promociones | Hasta 10 % | Hasta 5 % | Hasta 20 % | Ver §4.14 |
   | Ajuste de inventario (merma) | Q100 | Q200 | Q300 | Por valor al costo |

   **Farmacia:** sus límites se definen cuando se confirme cómo opera (§11). Mientras tanto arranca con
   la plantilla "Gerente nuevo"; la liquidación de medicamentos siempre
   requieren al Regente, sin importar los límites.

   El **Vendedor** tiene la mitad del descuento del Gerente; lo que pase el límite del Gerente le llega
   al Dueño.
3. **El Dueño ve excepciones, no todo.** Una pantalla "Pendientes del dueño" junta, de todas
   las empresas: autorizaciones que superan límites, diferencias de caja, movimientos entre empresas,
   ventas bajo costo y documentos anulados del día. Más un **resumen diario por empresa** (ventas,
   cobros, gastos, efectivo en caja, existencias bajas).
4. **Delegación temporal:** el Dueño puede dar sus permisos a alguien por unos días (vacaciones) con
   fecha de vencimiento; queda en bitácora.
5. **Lo que nunca se delega:** cambiar roles y límites, cerrar el mes y castigar deudas incobrables.

Un Gerente **no puede** subirse sus propios límites ni autorizar lo que él mismo pidió.

**Panel de control del Dueño (límites).** Los límites no se programan: el Dueño los maneja desde una
pantalla, y los va ajustando poco a poco.

- **Qué es un límite, en palabras simples:** hasta dónde puede decidir el Gerente **sin preguntarle al
  Dueño**. Ejemplo: si el límite de descuento del Gerente de calzado es 10 %, puede dejar un par en 10 %
  menos él solo; si quiere dar 15 %, el sistema le pide la autorización al Dueño y espera.
- **La pantalla** muestra una tarjeta por empresa y por Gerente, con cada límite, su valor y un botón
  para cambiarlo. Al cambiarlo pide motivo y queda en la bitácora (quién, cuándo, de cuánto a cuánto).
- **Junto a cada límite** se ve cuántas veces se usó y cuántas veces el Gerente tuvo que pedir
  autorización en los últimos 30 días. Si pide autorización a cada rato, quizá el límite es muy bajo; si
  nunca lo usa, quizá está bien o se puede bajar.
- **Plantillas:** "Gerente nuevo" (límites bajos) y "Gerente con experiencia" (límites más altos), para
  no llenar todo a mano cuando entra alguien.
- **Mismo panel, misma pantalla:** a la par están los "Pendientes del dueño" (punto 3), para autorizar
  con un toque desde el celular.

### 3.2 Documentos con estados

Todo lo que mueve dinero o mercadería es un **documento**: venta, compra, recepción, devolución,
ajuste, traslado, pago, cobro, arqueo, movimiento entre empresas.

```
Borrador  ──confirmar──▶  Confirmado  ──anular (con motivo + autorización)──▶  Anulado
  (se edita libremente)     (no se edita ni se borra)        (genera su reverso; el original queda)
```

- El estado del **documento** es uno solo (Borrador / Esperando autorización / Confirmado / Anulado), pero
  el avance se lleva en **estados separados**: entrega (pendiente / parcial / completa), pago (pendiente /
  parcial / pagado) y fiscal (sin FEL / certificando / certificado / error). Así una venta puede estar
  confirmada, entregada a medias y pagada a medias sin inventar estados combinados.
- Solo el borrador se edita. Confirmar es una operación del servidor que valida, numera y escribe en el
  Kardex y en el libro de dinero **en una sola transacción**.
- Anular no borra: crea el movimiento contrario enlazado al original.
- Numeración por empresa y tipo: `E1-V-000123` (venta), `E1-C-000045` (compra). El número se asigna al
  confirmar, dentro de la misma transacción, bloqueando la fila de `document_sequences` de esa empresa y
  tipo; si la transacción falla, el número no se usa. La numeración **legal** de las facturas la da FEL
  (SAT), así que la interna solo necesita ser ordenada y única.
- Nadie tiene permiso `DELETE` sobre documentos confirmados, Kardex ni libro de dinero. Catálogos
  (productos, clientes, proveedores) se **archivan**, no se borran, si tienen historial.

### 3.3 Kardex: todo es un movimiento de un lugar a otro

Idea de Odoo, simplificada. Hay **ubicaciones reales** (Bodega principal, Tienda, Producto dañado) y
**ubicaciones virtuales** (Proveedores, Clientes, Pérdidas, Ajustes de inventario, Armado).

| Operación | Desde | Hacia |
|---|---|---|
| Recepción de compra | Proveedores | Bodega |
| Venta | Tienda / Bodega | Clientes |
| Devolución de cliente en buen estado | Clientes | Tienda |
| Devolución de cliente dañada | Clientes | Producto dañado |
| Merma, robo, vencimiento | Bodega | Pérdidas |
| Conteo físico con faltante / sobrante | Bodega ↔ Ajustes de inventario | |
| Armado de caja surtida | Bodega (24 sabores) → Armado → Bodega (1 caja armada) | |
| Traslado | Bodega | Tienda |

- Cada movimiento guarda: producto (sabor), cantidad **en unidad base**, desde, hacia, documento de
  origen, costo unitario del momento, empresa.
- **Existencia = entradas − salidas por ubicación.** Se mantiene además una tabla `stock_levels`
  con clave única **(empresa dueña, sabor, ubicación)** que el servidor actualiza en la misma
  transacción, con la regla `cantidad >= 0` en ubicaciones reales. La fila se crea con
  `insert … on conflict do nothing` y luego se bloquea (`for update`) antes de validar y descontar,
  así ni siquiera la primera entrada de un producto puede competir con otra. Así es **imposible**
  quedar en negativo, aunque dos vendedores confirmen al mismo tiempo: el segundo recibe
  "ya no hay existencia".
- **Cada producto es de una sola empresa** (los rubros no se repiten). Las ubicaciones también son de
  una empresa; si comparten local, cada una tiene sus propias ubicaciones ("Bodega granos",
  "Estantería calzado"). Si alguna vez una empresa le pasa mercadería a otra, es una **venta entre
  empresas** (documento con precio), nunca un traslado.
- **Traslados en dos pasos:** salida (Bodega → "En tránsito") y recepción (En tránsito → Tienda). Lo que
  no llega se ve en "En tránsito" hasta resolverse.
- Nunca se edita un movimiento de Kardex. Un error se corrige con otro movimiento.

### 3.4 Libro de dinero único (partida doble sencilla)

Reemplaza a `vw_account_balances`. Cada documento confirmado escribe **líneas** que siempre suman cero:

| Ejemplo | Línea | Debe | Haber |
|---|---|---|---|
| Venta de contado Q100 | Caja E1 | 100 | |
| | Ventas E1 | | 100 |
| Venta al crédito Q100 | Clientes por cobrar (cliente X) | 100 | |
| | Ventas | | 100 |
| Cobro parcial Q40 | Caja | 40 | |
| | Clientes por cobrar (cliente X) | | 40 |
| Compra al crédito Q500 | Inventario | 500 | |
| | Proveedores por pagar (proveedor Y) | | 500 |

- El usuario **nunca** ve "debe/haber": ve "Entró a Caja Q40, la deuda de Juan bajó a Q60".
- Saldo de cualquier cosa (caja, banco, cliente, proveedor, deuda entre empresas) = suma de sus líneas.
  Un solo cálculo para todo, en vez de una vista distinta por módulo.
- La base rechaza un documento cuyas líneas no sumen cero **por empresa** (cada empresa cuadra sola;
  lo que cruza empresas pasa por las cuentas intercompañía de §4.9).
- **Plan de cuentas mínimo** (lo arma el sistema al crear la empresa; el contador puede renombrar):
  Caja, Bancos, Clientes, Inventario, Proveedores, IVA por cobrar, IVA por pagar, Ventas, Costo de
  ventas, Gastos (por categoría), Diferencias de caja por resolver, Empresas relacionadas por
  cobrar / por pagar, Capital y retiros del dueño. Cada tipo de documento tiene sus líneas fijas
  (ejemplo: venta = Caja o Clientes / Ventas / IVA por pagar, y Costo de ventas / Inventario).
- **Cierre de mes:** un mes cerrado no acepta documentos con fecha dentro de él; las correcciones van
  con fecha del mes abierto.

### 3.5 Confirmar en el servidor, una sola vez

- Cada confirmación es una función de base de datos (RPC) que hace todo o nada.
- El navegador genera una **clave de intento** (`idempotency_key`, UUID) al abrir el formulario y la
  guarda en el almacenamiento local (sobrevive a recargar la página). La base guarda la clave **y una
  huella del contenido**, con `unique (company_id, idempotency_key)`. Si llega dos veces con el mismo
  contenido (doble clic, reintento sin internet), devuelve el documento ya creado; si llega con
  contenido distinto, responde "conflicto" en vez de crear o sobrescribir.
- La pantalla, después de un error de conexión, **consulta por la clave** y le dice al usuario
  "La venta E1-V-000123 sí quedó guardada" o "No se guardó, intentá de nuevo".
- Bloqueo de existencias con `select … for update` en `stock_levels` dentro de la RPC.

### 3.6 Bitácora y autorizaciones

- `audit_log` (solo agregar): quién, qué acción, qué documento, cuándo, valores antes/después, motivo.
  La escriben **solo** las funciones del servidor; ningún rol de la aplicación puede modificarla ni
  borrarla. Guarda los campos de negocio, no datos personales innecesarios.
- `approval_requests`: qué se pide (descuento, anulación, movimiento entre empresas, cambio de
  precio), quién lo pide, monto, estado (pendiente / aprobada / rechazada), quién responde.
- La solicitud guarda una **huella de los datos aprobados** (monto, descuento, líneas). Si el documento
  cambia después de pedir la autorización, la aprobación deja de valer y hay que pedirla de nuevo.
- Regla: **quien pide no puede aprobar** su propia solicitud (salvo el Dueño, y queda marcado).
- **Límites por rol** para no frenar el negocio: el Gerente aprueba descuentos hasta X % y anulaciones
  hasta Q Y; arriba de eso, el Dueño. Así las ventas no se detienen si el Dueño no está.

---

## 4. Módulos: cómo los usaría alguien nuevo, cómo se quiebran y qué cambiar

Formato de cada módulo: **Flujo** (pasos exactos para un usuario nuevo) · **Pruebas de ruptura**
(código, intento, comportamiento esperado) · **Deficiencias que hay que cubrir** · **Cambios**.

---

### 4.1 Empresas, usuarios y permisos

**Flujo (Dueño, primera vez):** 1) Crear empresa (nombre, NIT, régimen IVA) · 2) Invitar usuario por
correo · 3) Elegir su rol en esa empresa · 4) El usuario entra y solo ve las empresas donde es miembro.

| Código | Intento | Debe pasar |
|---|---|---|
| U01 | Vendedor de E1 abre la URL de una venta de E2 | "No encontrado" (RLS), sin revelar que existe |
| U02 | Vendedor llama la RPC `anular_venta` desde la consola del navegador | Rechazo por permiso, registrado en bitácora |
| U03 | Usuario cambia de empresa con una venta en borrador abierta | El borrador queda en su empresa original; no se "muda" |
| U04 | Se despide a un vendedor | Se desactiva su membresía; sus documentos siguen con su nombre |
| U05 | Un Gerente se da permisos de Dueño | Solo el Dueño administra roles |
| U06 | Un usuario es Vendedor en E1 y Gerente en E2 | Los permisos se evalúan por empresa |

**Deficiencias:** EVI no tiene membresías ni roles (R1). **Cambios:** §3.1 completo antes de cualquier módulo.

---

### 4.2 Productos y presentaciones

**Modelo:** `products` (Frutal) → `product_variants` (Frutal manzana, Frutal vegetal…; cada uno es un
**SKU** con su existencia) → `units` (unidad, bolsa) → `presentations` (Caja 24, Fardo 6, Unidad;
con `factor` a unidad base y si es **surtida** y **fraccionable**).

**Flujo (Bodeguero/Gerente):** 1) Crear producto y su categoría · 2) Agregar sabores/variantes ·
3) Unidad base (unidad) · 4) Presentaciones de compra y de venta con su equivalencia ·
5) Precio por presentación (va a la lista de precios, §4.5) · 6) Existencia mínima para alerta.

| Código | Intento | Debe pasar |
|---|---|---|
| P01 | Cambiar el fardo de 6 a 8 cuando ya hay ventas | Se crea una **nueva versión** de la presentación con fecha; ventas viejas conservan el 6 (cada línea guarda el factor que usó) |
| P02 | Borrar un producto con movimientos | Bloqueado; solo "Archivar" (deja de aparecer en ventas) |
| P03 | Dos productos con el mismo código de barras | Bloqueado por empresa |
| P04 | Presentación con factor 0 o negativo | Bloqueado |
| P05 | Vender por "unidad" un producto no fraccionable | La presentación no aparece |
| P06 | Producto que se vende por libra (granos) | Unidad base con decimales (3 decimales) |
| P07 | Archivar un sabor con existencia | Advertir: "Quedan 12 unidades"; pedir ajuste o traslado primero |

**Cuatro tipos de producto** (uno por rubro), con el mismo modelo por dentro. Así no hace falta configurar
la empresa entera como en Odoo: el tipo del producto decide qué pide la pantalla.

| Tipo | Variantes | Unidad base | Lo particular |
|---|---|---|---|
| **Por presentación** (abarrotería) | Sabor u otra | Unidad | Cajas, fardos, cajas surtidas (§4.3) |
| **Por peso** (granos) | Calidad o tipo (ej. frijol negro, frijol rojo) | **Libra** (3 decimales) | Quintal = 100 lb, arroba = 25 lb, saco de 50 lb; peso de báscula; mermas |
| **Por talla y color** (calzado) | **Matriz talla × color** por estilo | Par | Código por talla y color; compras por curva de tallas |
| **Medicamento** (farmacia) | Presentación del laboratorio (ej. 500 mg caja ×10) | Tableta, cápsula, sobre o frasco | Lote y vencimiento obligatorios, principio activo, registro sanitario, condición de venta (§4.16) |

**Pruebas propias de granos (E2):**

| Código | Intento | Debe pasar |
|---|---|---|
| GR01 | Comprar 10 quintales y vender 37.5 libras | Quedan 962.500 lb; el Kardex muestra libras y su equivalente en quintales |
| GR02 | Precio por libra × 100 distinto al precio del quintal | Correcto: cada presentación tiene su precio (el quintal suele salir más barato por libra) |
| GR03 | El saco de "100 lb" pesa 98 lb al recibirlo | Recepción por **peso real**; la diferencia queda como reclamo al proveedor o merma, con motivo |
| GR04 | Merma por humedad o limpieza | Documento de merma por peso, con motivo; va a Pérdidas al costo promedio |
| GR05 | Venta por peso con decimales largos (3.333 lb a Q4.25) | Cantidad con 3 decimales; total por línea redondeado a 2 decimales con regla fija |
| GR06 | El precio del frijol sube dos veces en la semana | Cambio de precio autorizado y con fecha; ventas anteriores conservan el suyo |
| GR07 | Conteo físico de granos a granel | Se cuenta por peso (báscula); diferencias pequeñas dentro de una tolerancia configurada se registran como merma normal |

**Pruebas propias de calzado (E3):**

| Código | Intento | Debe pasar |
|---|---|---|
| CZ01 | Crear un estilo con tallas 35-42 en 2 colores | Se generan 16 variantes, cada una con su código y existencia |
| CZ02 | Comprar por curva (ej. 1-2-3-3-2-1 por talla) | La pantalla de compra es una **cuadrícula talla × color**, no 16 líneas a mano |
| CZ03 | Vender talla 38 negra sin existencia, pero hay 38 café | Bloquea la negra; sugiere las tallas y colores disponibles del mismo estilo |
| CZ04 | Cambio de talla: devuelve 39, se lleva 40 | Un solo documento de **cambio**: entra la 39, sale la 40; si el precio es igual no se mueve dinero; si es distinto, se cobra o devuelve la diferencia |
| CZ05 | Devuelven un par usado o dañado | Va a "Producto dañado", no a la tienda; nota de crédito solo con autorización |
| CZ06 | Liquidación de temporada al 40 % | Precio de liquidación con fecha de inicio y fin, autorizado; no cuenta como descuento manual del vendedor |
| CZ07 | Un par incompleto (falta un zapato) | Ajuste a "Producto dañado" con motivo |

**Deficiencias:** no existe (R10); `numeric(12,2)` no alcanza para costos y cantidades (R12).
**Cambios:** cantidades `numeric(14,3)`, costos unitarios `numeric(14,4)`, dinero `numeric(14,2)`;
presentaciones versionadas; variantes por atributos (sabor, calidad, talla, color); catálogo
**por empresa**.

---

### 4.3 Inventario y Kardex

**Flujos:**
- **Ver existencias:** buscar producto → ver por sabor y por ubicación, en unidades y en cajas.
- **Kardex de un sabor:** fecha, documento, entrada, salida, saldo, costo, usuario. Clic en el documento lo abre.
- **Conteo físico:** 1) Crear conteo (ubicación, productos) · 2) La pantalla **no muestra** lo que dice el
  sistema (conteo a ciegas) · 3) Ingresar lo contado · 4) El sistema muestra diferencias · 5) Gerente
  confirma → movimientos contra "Ajustes de inventario" con su costo.
- **Merma / dañado:** elegir producto, cantidad y motivo (vencido, roto, robo) → Bodega → Pérdidas.
- **Armado de cajas surtidas (preparadas antes):** 1) Elegir "Caja surtida Frutal" y cuántas ·
  2) Elegir combinación (habitual o personalizada) · 3) El sistema verifica que sume 24 y que haya
  existencia · 4) Confirmar → salen los sabores, entra N "Caja surtida armada" con su composición guardada.

| Código | Intento | Debe pasar |
|---|---|---|
| K01 | Dos vendedores confirman a la vez las últimas 6 unidades | Solo uno confirma; el otro: "Solo quedan 0" |
| K02 | Vender una caja armada | Sale 1 caja armada; **no** se vuelven a descontar los 24 sabores |
| K03 | Vender caja surtida armada al momento (sin preparar) | Salen los 24 sabores directamente (kit) |
| K04 | Desarmar una caja armada | Documento inverso: entra cada sabor, sale la caja |
| K05 | Armar 5 cajas con 6 manzanas en total y solo hay 20 | Bloqueado antes de confirmar |
| K06 | Conteo físico mientras se sigue vendiendo | Cada línea del conteo guarda la existencia del sistema **en el instante en que se cuenta ese producto**. Ajuste = contado − esa existencia, aplicado como movimiento nuevo. Las ventas posteriores ya restaron por su lado y no se pierden. Si el producto tuvo movimientos mientras se contaba, la línea se marca para recontar |
| K07 | Editar un movimiento de Kardex | No existe la opción; solo un ajuste nuevo |
| K08 | Traslado Bodega → Tienda de 10 y llegan 9 | Recepción del traslado con diferencia → 1 a Pérdidas con motivo |
| K09 | Existencia negativa por un dato viejo | La regla `>= 0` lo impide en la base, no solo en la pantalla |
| K10 | Producto vencido | No se puede vender un lote vencido; pasa a Pérdidas con un documento de merma (ver §4.15) |
| K11 | El cliente quiere una caja armada pero con otros sabores | **Rearmar** en la misma venta: entra la caja armada, salen los 24 sabores que el cliente eligió y vuelven a bodega los de la caja original que no se llevó. Un solo documento, la existencia cuadra |
| K12 | Hay cajas armadas con combinaciones distintas (A: 6-6-8-4, B: 12-12) | Cada combinación es su propio producto armado ("Caja surtida Frutal A", "B"), con existencia separada |
| K13 | Cliente pide una combinación propia y hay cajas armadas disponibles | La pantalla ofrece primero las armadas; si ninguna sirve, se arma al momento (kit) sin tocar las armadas |

**Deficiencias:** no existe (R10). Riesgo de descuento doble en cajas surtidas (K02/K03).
**Cambios:** §3.3; las dos formas de caja surtida conviven (decidido): **armada en bodega** (producto
propio por cada combinación, creado con un documento de armado) y **a gusto del cliente** (kit que se
arma al vender). El vendedor ve "Caja surtida" y la pantalla dice si está "armada en bodega" o "se arma
ahora". Cambiar sabores de una caja armada es un **rearmado** dentro de la venta (K11).

**Costo del inventario: recomendación por rubro**

Hoy usan PEPS y promedio de forma empírica. El error típico es mezclarlos en el mismo número; el
sistema los separa en **tres usos**, y para cada uso hay un método recomendado:

| Uso | Método | Para qué |
|---|---|---|
| **Rotación física** | **PEPS** por lotes (fecha de ingreso, y vencimiento si aplica) | Que salga primero lo que entró primero: indispensable en granos (humedad, gorgojo) y en abarrotes con vencimiento. El sistema sugiere el lote más viejo al despachar |
| **Costo oficial** (utilidad y valor del inventario) | **Promedio ponderado** en todas las empresas | Un solo número estable para saber cuánto se gana. Detalle por rubro abajo |
| **Decisión de precios** | **Último costo de compra** (costo de reposición) | Poner precios con lo que cuesta **volver a comprar**, no con lo que costó lo viejo. Se muestra junto al promedio y al margen |

Por qué promedio ponderado como costo oficial en cada rubro:

| Rubro | Recomendación | Razón |
|---|---|---|
| **Abarrotería** | Promedio ponderado | Cientos de productos baratos que se recompran cada semana a precios casi iguales: PEPS daría el mismo resultado con mucho más trabajo. El promedio se recalcula solo en cada compra |
| **Granos** | Promedio ponderado + **precio con último costo** | El grano a granel se mezcla en la bodega: no se puede saber de qué compra salió cada libra, así que el costo PEPS sería ficticio. Como rota rápido (se vende en días), el promedio queda casi igual al costo real. Como el precio del grano sube y baja por temporada, el **precio** se fija con el último costo y se revisa cada semana |
| **Farmacia** | Promedio ponderado + **despacho por vencimiento** | El costo cambia poco entre compras; lo crítico es que salga primero el lote que vence primero (§4.16) |
| **Calzado** | Promedio ponderado **por variante** (estilo, talla y color) | El mismo estilo se recompra a costos distintos; el promedio por variante lo absorbe. Lo que sí importa en calzado es la **antigüedad**: el sistema avisa de pares con más de 90 días sin venderse para liquidarlos (§4.14) |

- **Cómo lo logra sin duplicar trabajo:** cada entrada crea una **capa de costo** (cantidad, costo
  unitario, fecha, lote). Con esas capas se calcula el promedio y también el PEPS para la rotación
  física. Si más adelante un contador pide PEPS como costo oficial, la información ya está guardada.
- Cada salida guarda el costo oficial del momento; las ventas pasadas nunca se recalculan.
- La caja armada toma como costo la suma del costo de sus componentes.
- **Precio sugerido** = último costo × (1 + margen objetivo de la categoría), redondeado (§4.14).
- Pruebas: **CO01** vender 15 de un producto con lotes de 10 a Q5 y 10 a Q6 → costo oficial promedio:
  Q82.50 (15 × Q5.50); el despacho sugiere primero el lote de Q5. **CO02** cambiar el método oficial
  de una empresa con movimientos del año → bloqueado hasta el inicio del siguiente año. **CO03** el
  último costo sube 20 % → aviso en los productos cuyo precio deja menos del margen mínimo.

---

### 4.4 Compras y proveedores

**Flujo (como en Odoo, en 3 pasos, pero cada uno puede ser opcional):**
1. **Orden de compra** (opcional): proveedor, productos, presentación, cantidad, precio esperado.
2. **Recepción:** lo que **llegó** (puede ser menos, más o distinto). Confirmar → entra al Kardex con el
   costo de la orden.
3. **Factura del proveedor:** número de factura, NIT, fecha, montos, descuentos y bonificaciones.
   Confirmar → crea la deuda con el proveedor (o el pago si es de contado) y **ajusta el costo** si el
   precio facturado difiere de la orden.
4. **Pago al proveedor:** total o parcial, desde caja o banco, aplicado a una o varias facturas.

Para el día a día de una abarrotería existe el **atajo "Compra rápida"**: recepción + factura de
contado en una sola pantalla.

**Descuentos y beneficios de proveedores** (el punto más débil en la mayoría de sistemas):

| Tipo | Ejemplo | Cómo se registra |
|---|---|---|
| Descuento en factura | 5 % en la factura | Baja el costo unitario de lo recibido |
| Bonificación en producto | "Compra 12, llevá 13" | Entran 13 al Kardex; el costo de las 13 es el pagado por 12 |
| Descuento por pronto pago | 2 % si pagás en 8 días | Al pagar: se registra el descuento como ingreso financiero o menor costo (decidir con contador) |
| Nota de crédito del proveedor | Devolución o rebaja posterior | Documento enlazado a la factura; baja la deuda; si hay devolución, sale del Kardex |
| Rebaja por volumen trimestral | Q300 al llegar a cierta compra | Nota de crédito sin producto; no toca el costo de lo ya vendido |

| Código | Intento | Debe pasar |
|---|---|---|
| C01 | Registrar dos veces la misma factura del proveedor | Bloqueado: `unique (empresa, proveedor, serie, número)` |
| C02 | Llegan 10 cajas, la orden decía 12 | Recepción de 10; la orden queda con 2 pendientes o se cierra |
| C03 | Factura con precio mayor al de la orden | Advertencia y autorización si supera el % tolerado |
| C04 | "12 + 1" de bonificación | Entran 13; costo unitario = total / 13 |
| C05 | Pagar más de lo que se debe | Bloqueado o queda como anticipo explícito |
| C06 | Pagar una factura de E2 con el banco de E1 | Se convierte automáticamente en **movimiento entre empresas** (§4.9) |
| C07 | Devolver al proveedor mercadería ya vendida | Bloqueado por existencia |
| C08 | Anular una recepción cuyas unidades ya se vendieron | Bloqueado; solo nota de crédito / devolución de lo que exista |
| C09 | Compra de un producto nuevo durante la recepción | Se puede crear producto mínimo; queda marcado "por completar" |
| C10 | Usuario nuevo registra la compra en la presentación equivocada (unidades en vez de cajas) | La pantalla muestra siempre la equivalencia: "10 cajas = 240 unidades" antes de confirmar |

**Historial y comparación de precios:** cada línea de factura guarda precio y costo efectivo (ya con
descuentos). La ficha de producto muestra "último costo por proveedor" y "costo promedio".

---

### 4.5 Ventas y clientes

**Flujo — venta rápida (mostrador):** 1) Cliente (por defecto "Consumidor final") · 2) Buscar producto
(nombre, código o lector) · 3) Presentación · 4) Si es surtida: combinación habitual o personalizada,
con contador "24 / 24" · 5) Cantidad · 6) El precio sale **solo** de la lista de precios · 7) Total y forma
de pago (efectivo, tarjeta, transferencia, crédito) · 8) Confirmar → comprobante.

**Precios, descuentos y promociones:** ver §4.14. En la venta, el precio de cada línea sale solo:
precio base → escala por cantidad o lista del cliente → promoción vigente → descuento manual
(con límite por rol). La pantalla muestra cada paso, para que el vendedor sepa por qué cobra eso.

**Clientes:** NIT (o CF), nombre, lista de precios, **crédito permitido sí/no**, límite de crédito y días.

| Código | Intento | Debe pasar |
|---|---|---|
| V01 | Caja surtida 6+6+8+3 | No permite confirmar (23/24) |
| V02 | Caja surtida 6+6+8+5 | Bloquea exceso (25/24) |
| V03 | Dos cajas surtidas con combinaciones distintas | Dos líneas, cada una con su composición |
| V04 | Doble clic en Confirmar | Una sola venta (clave de intento) |
| V05 | Se va el internet al confirmar | Al volver: "La venta E1-V-000123 sí quedó guardada" o "no se guardó" |
| V06 | Precio cambia mientras otro vendedor tiene la venta abierta | Se usa el precio **vigente al confirmar**; si cambió, la pantalla avisa y pide aceptar el nuevo total |
| V07 | Descuento de 15 % con límite de 5 % | Queda "Esperando autorización"; el Gerente aprueba en su celular |
| V08 | Venta a crédito a cliente sin crédito | Bloqueado |
| V09 | Venta a crédito que pasa el límite | Requiere autorización |
| V10 | Cliente con facturas vencidas compra al crédito | Requiere autorización |
| V11 | Anular venta pagada | Anulación con motivo + autorización → reverso de Kardex y dinero (devolución del efectivo registrada en la caja abierta) |
| V12 | Devolución parcial: 5 de una caja surtida de 24 | Se eligen los sabores; buenos → Tienda, dañados → Producto dañado; nota de crédito por el precio proporcional |
| V13 | Vender por debajo del costo | Bloqueado o autorización (configurable por empresa) |
| V14 | Cambio de turno con venta en borrador | El borrador es del vendedor que lo creó; otro puede "tomarlo" y queda registrado |
| V15 | Venta con fecha de un mes cerrado | Bloqueado |
| V16 | Redondeo: 3 unidades a Q1.33 | El total se calcula por línea con 2 decimales y regla fija de redondeo; el comprobante muestra lo mismo que se cobra |
| V17 | Vendedor nuevo sin capacitación | Debe completar V01-V05 sin ayuda (prueba de usabilidad con evidencia) |

**Deficiencias:** no existe (R10). **Cambios:** cada línea guarda precio, descuento, factor de
presentación, costo y composición **del momento** (no referencias que puedan cambiar).

---

### 4.6 Caja y arqueos

**Modelo:** `cash_registers` (cajón físico, **uno o más por empresa**: cada empresa cobra en su propio
cajón) y `cash_sessions` (turno: apertura → cierre). No hay cajones compartidos entre empresas.

**Flujo — apertura:** 1) Elegir caja física · 2) Contar efectivo por denominación (billetes y monedas) ·
3) El sistema compara con el cierre anterior por empresa · 4) Abrir.

**Flujo — cierre (arqueo):** 1) Contar a ciegas (el cajero **no ve** cuánto debería haber) ·
2) El sistema muestra: esperado por empresa, total esperado, contado, diferencia · 3) Si hay diferencia,
motivo obligatorio · 4) Gerente confirma.

| Código | Intento | Debe pasar |
|---|---|---|
| A01 | Vender en efectivo sin caja abierta | Bloqueado: "Abrí caja primero" |
| A02 | Dos sesiones abiertas en la misma caja física | Bloqueado |
| A03 | Cajero cierra sabiendo cuánto debería haber | El conteo es a ciegas |
| A04 | Faltan Q50 al cerrar el cajón | La diferencia queda en **"Diferencias de caja por resolver"** de esa empresa, con motivo; el Gerente la resuelve (faltante del cajero, error de vuelto, etc.) en el plazo definido |
| A05 | Sacar efectivo para pagar un proveedor | "Salida de caja" con documento (pago a proveedor o gasto), nunca sin destino |
| A06 | Depósito al banco | Traslado Caja E1 → Banco E1 con número de boleta; si va a la cuenta de otra empresa → movimiento entre empresas |
| A07 | Cobrar Q100 de una deuda de E2 en el cajón de E1 | Bloqueado: cada empresa cobra en su cajón. Si pasa en la realidad, se registra como **movimiento entre empresas** (E1 recibió dinero de E2) y se liquida |
| A11 | Granos abre el lunes y cierra hasta el lunes siguiente | La sesión de caja de granos se cierra el mismo lunes; un cajón no puede quedar abierto más de un día (ver §4.13) |
| A08 | Cerrar caja con ventas en borrador | Avisa; los borradores no afectan el arqueo |
| A09 | Anular una venta del turno anterior (caja ya cerrada) | La devolución de efectivo sale de la caja abierta actual |
| A10 | Reabrir una caja cerrada para "arreglar" | No existe; correcciones con documento en la sesión actual |

**Deficiencias:** EVI no tiene caja ni arqueo; el "ajustar saldo" actual borra diferencias sin dejar
rastro (R4). **Cambios:** sesiones de caja; conteo por denominación; cuenta de diferencias por resolver.

---

### 4.7 Bancos y cuentas de dinero

- `money_accounts` por empresa: Caja (una por cajón), Banco (con número), Billetera / POS de tarjeta.
- Movimientos solo por documentos (cobro, pago, depósito, traslado, gasto). No se edita el saldo.
- **Conciliación bancaria sencilla** (fase 2): importar o escribir el estado de cuenta y marcar cada
  línea contra un documento; lo que no cuadra queda visible.

| Código | Intento | Debe pasar |
|---|---|---|
| B01 | Transferir de Banco E1 a Banco E2 | No es un traslado: es movimiento entre empresas (§4.9) |
| B02 | Cobro con tarjeta | Entra a "POS tarjeta" y luego se liquida al banco menos comisión (gasto) |
| B03 | Cheque rechazado | Reverso del cobro; la deuda del cliente vuelve |
| B04 | Corregir saldo bancario | Solo con documento de ajuste + motivo + autorización |

---

### 4.8 Deudas: clientes (por cobrar) y proveedores (por pagar)

**Modelo:** la deuda **no es un estado**, es el saldo del cliente/proveedor en el libro de dinero (§3.4).
Cada factura a crédito suma; cada cobro/pago resta y se **aplica** a una o varias facturas
(`payment_allocations`), permitiendo parciales.

**Flujo — cobrar:** 1) Cliente → ver facturas pendientes con antigüedad · 2) Monto recibido · 3) El
sistema propone aplicarlo a la más vieja (se puede cambiar) · 4) Cuenta de destino · 5) Confirmar → recibo.

| Código | Intento | Debe pasar |
|---|---|---|
| D01 | Abono de Q40 a deuda de Q100 | Queda Q60; la factura dice "Pagada parcialmente" |
| D02 | Pago de Q150 a deuda de Q100 | Q50 como **anticipo** del cliente, visible, aplicable a la siguiente compra |
| D03 | Registrar el mismo cobro dos veces | Clave de intento + número de recibo único |
| D04 | Anular un cobro | Reverso; la deuda vuelve |
| D05 | Deuda incobrable | "Castigo" con autorización del Dueño; va a gasto, no se borra |
| D06 | Reporte de antigüedad | 0-30, 31-60, 61-90, +90 días, por cliente y por proveedor |
| D07 | Cliente paga a un vendedor fuera de caja | No existe cobro sin caja/cuenta de destino |

**Deficiencias:** `receivables` actual solo pendiente/cobrado y se borra en cascada (R3, R8).
**Cambios:** deudas como saldos del libro + aplicaciones de pago.

---

### 4.9 Movimientos entre empresas

Ya decidido con el dueño: se genera la deuda automáticamente, **siempre requiere autorización** y
admite liquidaciones parciales.

**Flujo:** 1) "E1 pagó algo de E2" · 2) Comprobante, proveedor, monto, motivo · 3) Queda **"Pagado,
pendiente de autorizar"** · 4) Dueño autoriza → se generan los dos lados.

| Empresa | Al autorizar |
|---|---|
| E1 (pagó) | Banco/Caja E1 −Q2,000 · **E2 me debe** +Q2,000 |
| E2 (beneficiada) | Gasto o inventario de E2 +Q2,000 · **Le debo a E1** +Q2,000 |

**Contradicción resuelta:** el dinero ya salió de la caja de E1 aunque nadie haya autorizado. Por eso
existe el estado intermedio: la salida **sí cuenta en el arqueo** de E1 (como "pagos por autorizar"),
pero el gasto todavía **no** se carga a E2 hasta autorizar. Si se rechaza, queda como cuenta por cobrar
al responsable del pago o se reclasifica como gasto de E1, con motivo.

| Código | Intento | Debe pasar |
|---|---|---|
| I01 | El gasto aparece en E1 y en E2 | Solo en E2 |
| I02 | Saldos entre empresas no cuadran | Control automático: "E2 le debe a E1" = "E1 le cobra a E2" siempre; reporte de diferencias |
| I03 | Liquidación parcial Q500 de Q2,000 | Queda Q1,500 en ambos lados |
| I04 | Quien registra intenta autorizar | Bloqueado (salvo Dueño, marcado) |
| I05 | Pago pendiente de autorizar por más de X días | Alerta al Dueño |
| I06 | Compra de mercadería de E2 pagada por E1 | Entra al inventario de **E2**, con costo de E2 |

---

### 4.10 Gastos y registros operativos

Lo que hoy hace EVI (gastos por categoría) se convierte en **Gastos de la empresa**: luz, alquiler,
sueldos, transporte. Cada gasto: empresa, categoría (cuenta de gasto), proveedor opcional, comprobante,
forma de pago. Mismo ciclo de documento (no se borra, se anula).

| Código | Intento | Debe pasar |
|---|---|---|
| G01 | Gasto sin comprobante mayor a Q X | Requiere autorización o foto del comprobante |
| G02 | Gasto personal del dueño pagado con dinero de la empresa | "Retiro del dueño", no gasto; se reporta aparte |
| G03 | Gasto prorrateado entre empresas (alquiler del local compartido) | Un documento que reparte por porcentaje y genera los movimientos entre empresas |

---

### 4.11 Reportes

Todos salen del Kardex y del libro de dinero (nunca de sumas paralelas).

| Reporte | De dónde sale |
|---|---|
| Ventas por día / vendedor / producto | Documentos de venta confirmados |
| Más vendidos y más rentables | Líneas de venta: precio − costo guardado |
| Existencias y valor del inventario | `stock_levels` × costo promedio |
| Kardex por producto | Movimientos de inventario |
| Flujo de efectivo | Libro de dinero, cuentas de caja y banco |
| Por cobrar / por pagar con antigüedad | Libro de dinero por cliente / proveedor |
| Deudas entre empresas | Libro de dinero, cuentas intercompañía |
| Estado de resultados simple | Ventas − costo de ventas − gastos, por empresa y consolidado |
| Diferencias de caja | Sesiones de caja |
| Bitácora de anulaciones y autorizaciones | `audit_log` + `approval_requests` |

---

### 4.12 Facturación electrónica (FEL, SAT) — se diseña ahora, se conecta después

Las empresas ya facturan con un certificador que cobra **Q0.50 por certificación**. Eso convierte
cada error en dinero: una venta certificada dos veces, o certificada y luego anulada por un error de
digitación, cuesta Q0.50 o más (la anulación también puede cobrarse: confirmarlo con el certificador).

- **Certificador: CARI Latinoamérica, S.A.** La conexión la maneja el diseñador del sistema de
  facturación actual, no ustedes. Queda **previsto**: cuando se pueda, se le pregunta si tiene API,
  ambiente de pruebas, si cobra las anulaciones y si el precio es por NIT.

**Situación actual: doble sistema (el mayor riesgo operativo).** Hoy hay un sistema de ventas e
inventario y **otro** donde se vuelve a escribir todo para certificar. Registrar dos veces lo mismo
produce: ventas que existen en uno y no en el otro, montos distintos, facturas sin venta y horas de
trabajo repetido. Plan para salir de ahí sin depender del certificador desde el día uno:

| Etapa | Qué pasa | Qué hace EVI |
|---|---|---|
| 1. Convivencia | Se sigue certificando en el otro sistema | Cada venta de EVI tiene campos para **serie y número FEL**; el cajero los escribe. Un reporte diario muestra **ventas sin FEL** y **FEL sin venta** para cuadrar los dos sistemas |
| 2. Exportar | Si el otro sistema acepta importar (archivo Excel o CSV) | EVI exporta las ventas del día en ese formato: se deja de escribir dos veces |
| 3. Directo | Cuando se tenga acceso a la API de CARI | EVI certifica directo y el otro sistema se deja de usar |

- Cada empresa emite con su NIT. La venta confirmada genera el **DTE** con el certificador.
- **Se certifica solo lo confirmado,** nunca borradores ni ventas "esperando autorización".
- **Antes de certificar, la pantalla muestra el resumen** (cliente, NIT, total) para detectar errores
  cuando todavía no cuestan.
- **Nunca se envía dos veces:** cada venta manda al certificador su propio identificador único; si el
  envío se repite por falta de internet, se consulta primero si ya quedó emitido (X08).
- **Reporte mensual de certificaciones por empresa:** cantidad, anulaciones y costo (Q0.50 c/u),
  para cuadrar contra el cobro del certificador.
- **Consumidor final:** la venta sin NIT va como "CF". Para montos altos SAT exige identificar al
  comprador (NIT o CUI); el monto exacto lo confirma el contador y queda como regla del sistema.
- **Mientras no se conecte FEL:** las facturas se siguen emitiendo como hoy y EVI guarda la serie y el
  número FEL escritos en la venta, para no perder el enlace.
- Desde ya: la venta guarda serie y número FEL, UUID de autorización, IVA por línea, régimen
  (general 12 % / pequeño contribuyente 5 %) y estado de certificación.
- **Anular una venta certificada** requiere anular el DTE en SAT; el sistema no permite anular solo
  en EVI.
- Hasta conectar FEL: el comprobante dice "No es factura".

### 4.13 Granos básicos: jornadas habilitadas, ruta y venta en la abarrotería

**Cómo opera:** la empresa de granos (E2) no vende todos los días. El **Dueño habilita las jornadas**:
cualquier día que decida, en el local o **saliendo a vender en camión** (ruta). Los días sin jornada,
sus productos se venden en la abarrotería, pero **con el NIT de granos** (opción A, decidida).

**Requisito central: que el vendedor no tenga que pensar en NITs.** La abarrotería vende como siempre;
el sistema se encarga de saber de quién es cada producto.

#### Venta en la abarrotería con productos de granos ("venta dividida")

1. El vendedor de la abarrotería arma **un solo carrito** con lo que pida el cliente: Frutal, frijol, arroz.
2. Cada producto ya sabe de qué empresa es. La pantalla los muestra agrupados: "Abarrotería Q85.00 ·
   Granos Q42.50", sin pedirle nada al vendedor.
3. El cliente **paga una sola vez** el total, en el **cajón de la abarrotería**.
4. Al confirmar, el sistema crea **dos ventas**, cada una con su número, su Kardex y su factura FEL:
   la de abarrotería (NIT E1) y la de granos (NIT E2). Se imprimen dos comprobantes.
5. El efectivo de la parte de granos queda registrado como **"Cobrado por cuenta de Granos"**: el
   arqueo de la abarrotería lo separa y genera la deuda E1 → E2 automáticamente (§4.9, sin
   autorización porque la regla es fija).
6. **Liquidación:** al abrir la siguiente jornada de granos (o cuando el Dueño indique), la abarrotería
   entrega ese efectivo a granos con un documento de liquidación. El sistema muestra cuánto se debe.

Costo: una venta con productos de las dos empresas genera **dos FEL** (Q1.00 en vez de Q0.50). Es el
precio de mantener cada rubro con su NIT. Si un cliente compra solo granos, es una sola venta de E2.

#### Jornadas de granos

| Paso | Quién | Qué hace |
|---|---|---|
| 1. Habilitar | Dueño | Elige fecha, tipo (**Local** o **Ruta**), gerente responsable y, si es ruta, vendedor y camión. Puede habilitar varios días o una ruta y el local el mismo día |
| 2. Cargar el camión (ruta) | Bodeguero | Traslado Bodega granos → ubicación "Camión" con lo que sale a vender. El gerente lo revisa |
| 3. Vender | Vendedor | Ventas de E2 con la caja de la jornada. En ruta: desde el celular, con datos móviles |
| 4. Regresar (ruta) | Bodeguero | Traslado Camión → Bodega con lo que volvió |
| 5. Cuadrar | Gerente | **Liquidación de jornada**: cargado − vendido − regresado = 0 por producto; efectivo esperado vs contado. Las diferencias quedan a cargo del responsable con motivo |
| 6. Cerrar | Gerente | Se cierra la jornada; ya no acepta ventas |

**Sin jornada abierta, E2 no puede vender por su cuenta**, solo a través de la venta dividida en la
abarrotería. El Dueño puede desactivar la venta dividida si un día no quiere que la abarrotería venda granos.

**Ruta sin señal (riesgo alto):** en zonas sin datos el celular no puede confirmar ventas. Propuesta:
- Primera versión: la ruta lleva **notas de venta numeradas** en papel; al regresar, el vendedor las
  registra como "ventas de ruta sin conexión" con su número, antes de cerrar la jornada.
- La factura FEL de esas ventas: SAT contempla un mecanismo de **contingencia** para cuando no hay
  conexión; hay que preguntarle al diseñador del sistema de facturación cómo lo manejan hoy.
- Más adelante: modo sin conexión en el celular, solo para ruta, con existencia del camión reservada.

**Pruebas:**

| Código | Intento | Debe pasar |
|---|---|---|
| GS01 | El vendedor de la abarrotería mete Frutal y frijol en el mismo carrito | Permitido: un cobro, dos ventas (E1 y E2), dos FEL, dos comprobantes |
| GS02 | Se anula la venta de la abarrotería y no la de granos | Se puede: son dos documentos. La pantalla avisa que venían juntas y ofrece anular las dos |
| GS03 | El cliente devuelve el frijol de una venta dividida | Devolución sobre la venta de E2; el reembolso sale del cajón de la abarrotería y baja la deuda E1 → E2 |
| GS04 | Arqueo de la abarrotería con Q300 cobrados por granos | El arqueo muestra "Efectivo propio" y "Cobrado por cuenta de Granos" por separado; el total contado se compara contra la suma |
| GS05 | E2 intenta vender sin jornada habilitada | Bloqueado: "Granos no tiene jornada abierta hoy" |
| GS06 | El camión regresa con 2 quintales menos de lo que da (cargado − vendido) | Faltante en la liquidación de la jornada, a cargo del responsable, con motivo |
| GS07 | Dos jornadas el mismo día (local y ruta) | Cada una con su caja y su ubicación; no se mezclan existencias ni efectivo |
| GS08 | El Dueño habilita una jornada con fecha pasada | Bloqueado: las jornadas se habilitan desde hoy en adelante |
| GS09 | Ventas en papel registradas después de cerrar la jornada | Bloqueado: se registran antes de cerrar; la liquidación no cuadra sin ellas |
| GS10 | Se cambia el precio del frijol con la ruta en la calle | La ruta mantiene la lista con la que salió hasta cerrar la jornada (o el Dueño la actualiza a propósito) |

### 4.14 Precios, descuentos y promociones

Sin contador ni reglas fijas, el riesgo es que cada quien dé descuentos "a ojo" y nadie sepa cuánto se
regaló. La regla de oro: **todo descuento tiene un tipo, un responsable y queda medido.**

#### Capa 1: el precio normal

| Elemento | Abarrotería | Granos | Calzado |
|---|---|---|---|
| **Precio base** | Por presentación (unidad, fardo, caja) | Por presentación de peso (libra, arroba, quintal) | Por estilo (todas las tallas igual; excepciones por talla grande si aplica) |
| **Escalas por cantidad** | Sí: precio de caja < 24 × precio de unidad | **Sí, la principal**: libra > arroba > quintal (por libra) | No (se usa promoción "2.º par") |
| **Lista Mayorista** | Sí: tiendas que revenden | Sí: tiendas, comedores, revendedores | Rara; opcional |
| **Margen objetivo** (para el precio sugerido) | Por categoría (ej. bebidas 15 %, golosinas 25 %) | Bajo y por producto (ej. 8-12 %) | Alto (ej. 40-60 %) |
| **Redondeo** | A Q0.25 o Q0.50 | A Q0.05 por libra; quintal a Q1 | A Q5 o Q9 (Q249, Q295) |
| **Cada cuánto se revisa** | Al cambiar el costo | **Cada semana** (precio del grano) | Por temporada |

- El **precio sugerido** sale del último costo y el margen objetivo; el Gerente lo acepta o lo cambia.
- **Cambiar un precio** es un documento con fecha de vigencia, autorizado según límites. El historial
  queda en la ficha del producto.
- Alerta: **precio por debajo del último costo** → no se puede guardar sin autorización del Dueño. El
  caso normal de vender bajo costo es la **liquidación por vencimiento** (§4.15).

#### Capa 2: tipos de descuento (cada uno es distinto y se reporta aparte)

| Tipo | Quién lo da | Ejemplo | Control |
|---|---|---|---|
| **Descuento manual** | Vendedor o Gerente | "Le dejo en Q95 por ser cliente" | Límite por rol (§3.1); motivo obligatorio arriba de cierto %; reporte por vendedor |
| **Promoción** | Automática, la crea el Gerente o el Dueño | Día de la Madre, 2×1, combo | Reglas de abajo; el vendedor no la decide |
| **Precio mayorista / por cantidad** | Automático | Quintal más barato por libra | No es "descuento": es la lista del cliente o la escala |
| **Liquidación** | Gerente | Calzado de temporada pasada al 40 % | Fechas, productos elegidos y autorización |
| **Pronto pago** (clientes con crédito) | Automático al cobrar | 2 % si paga antes de 8 días | Solo clientes con crédito |
| **Financiado por proveedor** | Promoción con proveedor | "Pepsi paga Q2 por cada fardo vendido" | La promoción guarda quién la paga y genera el **reclamo al proveedor** (nota de crédito) |

#### Capa 3: promociones

**Tipos** (con esto se cubren casi todas las promociones de un comercio; nada más complicado):

| # | Tipo | Ejemplo | Abarrot. | Granos | Calzado |
|---|---|---|---|---|---|
| 1 | % de descuento | 10 % en golosinas | Sí | Sí | Sí |
| 2 | Monto de descuento | Q10 menos por fardo | Sí | Sí | Sí |
| 3 | Precio especial | Arroz a Q4.50 la libra esta semana | Sí | Sí | Sí |
| 4 | Lleva N paga M (2×1, 3×2) | 3×2 en jugos | Sí | **No** (por peso no aplica) | Sí (pares) |
| 5 | Segunda unidad con descuento | 2.º par al 50 % (se descuenta el más barato) | Sí | No | Sí |
| 6 | Combo / canasta | Canasta básica: arroz + frijol + azúcar + aceite a precio fijo | Sí | Sí | No |
| 7 | Regalo por compra | Compra 2 fardos y llevá un vaso | Sí | Sí | Sí (calcetas) |
| 8 | Descuento por monto de compra | Compras arriba de Q500: 5 % | Sí | Sí | Sí |
| 9 | Escala especial temporal | Quintal de maíz Q10 menos en cosecha | No | Sí | No |
| 10 | Cupón o código | Código "MAMÁ2027" en volante | Sí | Sí | Sí |

**Desde el inicio (decidido):** 1 (% de descuento), 3 (precio especial), 4 (lleva N paga M), 6 (combo) y
8 (por monto de compra). Los demás (2, 5, 7, 9 y 10, y las financiadas por proveedor) se agregan en una
fase posterior; el modelo de datos ya los contempla para no rehacer nada.

**Condiciones que puede tener cada promoción** (se combinan):

- **Fechas y horas** (inicio y fin), y **días de la semana** ("solo sábados").
- **Empresa** (siempre una; una promoción no cruza NITs) y **canal**: local, ruta, venta dividida.
- **Productos**: uno, varios, una categoría, un estilo o una marca.
- **Tipo de cliente**: todos, mayoristas, clientes registrados, o un **segmento**. Ejemplo: **Día de la
  Madre solo para clientas**: el cliente tiene campos opcionales (sexo, fecha de nacimiento, si es
  madre) y etiquetas. Si la clienta no está registrada, el vendedor marca "aplica Día de la Madre" y el
  sistema guarda quién lo marcó (se revisa en el reporte por vendedor).
- **Medio de pago** (ej. solo efectivo), **monto mínimo** y **cantidad máxima por cliente**.
- **Límite total**: "las primeras 100 unidades" o "hasta Q2,000 de descuento"; al llegar, se apaga sola.
- **Quién la paga**: la empresa o un proveedor (y cuánto por unidad).

**Reglas para que no se rompa:**

1. **No se acumulan** por defecto: a cada línea se le aplica **una** promoción, la que más le conviene
   al cliente. Una promoción puede marcarse "acumulable" a propósito.
2. **Promoción + descuento manual:** el vendedor no puede agregar descuento manual a una línea que ya
   tiene promoción, salvo autorización.
3. **Nunca debajo del costo** sin marcarlo al crearla (ej. producto gancho) y con autorización del Dueño.
4. **Ciclo de vida:** Borrador → Programada → Activa → Pausada → Terminada. Una promoción activa no se
   edita (se pausa y se copia), para que las ventas ya hechas sigan explicando su precio.
5. **Quién la crea:** el Gerente dentro de su límite (§3.1); arriba de eso la aprueba el Dueño. El Dueño
   puede crear promociones para varias empresas a la vez (una por empresa).
6. **Cada línea de venta guarda** qué promoción se aplicó, cuánto descontó y quién la autorizó.
7. **En FEL** el descuento va en la línea de la factura (precio, descuento, total). Cómo se factura un
   regalo (a Q0 o con descuento del 100 %) hay que confirmarlo con el diseñador del sistema de
   facturación.

**Medir si la promoción sirvió** (reporte por promoción): unidades y ventas durante la promoción vs las
mismas semanas antes, descuento total regalado, margen que quedó, clientes nuevos, y cuánto hay que
reclamarle al proveedor si la financió.

#### Calendario sugerido de promociones (Guatemala)

| Fecha | Abarrotería | Granos | Calzado |
|---|---|---|---|
| Enero (regreso a clases) | Refacciones, jugos | — | **Zapato escolar** (temporada fuerte) |
| 14 de febrero | Golosinas, chocolates | — | Regalos |
| Semana Santa | Pescado seco, dulces típicos | Frijol, maíz, arroz (consumo alto) | Sandalias |
| 10 de mayo, Día de la Madre | Combos para mamá | Canasta para mamá | **Fuerte**: solo clientas o regalo para mamá |
| 17 de junio, Día del Padre | Bebidas | — | Calzado de hombre |
| Julio (Bono 14) | Compras grandes, mayoreo | Quintales | Liquidación de medio año |
| 15 de septiembre | Productos típicos | — | — |
| Viernes negro (noviembre) | Ofertas por monto de compra | Escalas especiales | Liquidación |
| Diciembre (aguinaldo, Navidad) | Canastas navideñas, bebidas | Frijol, maíz para tamales | Estreno de fin de año |
| Cosecha (según el grano) | — | **Precio baja: escala especial** | — |

#### Pruebas de ruptura de promociones

| Código | Intento | Debe pasar |
|---|---|---|
| PR01 | Dos promociones activas para el mismo producto (10 % y 2×1) | Se aplica la que más conviene al cliente; la otra no |
| PR02 | La promoción vence mientras el carrito está abierto | Vale la regla del momento de **confirmar**; la pantalla avisa que cambió el total |
| PR03 | Devuelven 1 de 2 productos comprados en 2×1 | Se devuelve lo pagado menos el precio normal del que se queda (puede ser Q0) |
| PR04 | Devuelven el producto que daba derecho al regalo | Se pide el regalo de vuelta o se descuenta su valor del reembolso |
| PR05 | Usar el mismo cupón dos veces | Bloqueado si es de un solo uso; el cupón guarda en qué venta se usó |
| PR06 | Promoción de "primeras 100 unidades" con dos cajas cobrando a la vez | La unidad 101 ya no lleva promoción (el contador se bloquea en la transacción, como las existencias) |
| PR07 | Día de la Madre aplicado a un cliente hombre registrado | Bloqueado por el segmento; si no está registrado, queda marcado quién lo aplicó |
| PR08 | Promoción de granos en una venta dividida en la abarrotería | Se aplica a la parte de granos solo si la promoción incluye el canal "venta dividida" |
| PR09 | 2×1 en un producto vendido por libra | No se puede crear: el tipo 2×1 no está disponible para productos por peso |
| PR10 | 2.º par al 50 % con pares de precios distintos | Se descuenta el de menor precio |
| PR11 | Combo con un producto sin existencia | El combo no se puede vender; la pantalla dice cuál falta |
| PR12 | Promoción que deja el precio bajo el costo | No se activa sin la marca "bajo costo" y la autorización del Dueño |
| PR13 | Editar el % de una promoción activa | No se puede; se pausa y se crea una nueva |
| PR14 | Promoción financiada por proveedor | Al terminar, el reporte dice cuánto reclamarle y genera el documento de reclamo |
| PR15 | Vendedor aplica descuento manual sobre una línea en promoción | Requiere autorización del Gerente |

### 4.15 Liquidación de productos próximos a vencer (venta bajo costo autorizada)

**Cómo funciona hoy:** cuando un producto está por vencer, al Dueño se le reporta qué producto es y
cuánto hay disponible; el Dueño autoriza venderlo bajo costo para sacarlo y recuperar algo de dinero.
Es una pérdida, pero menor que tirarlo. El sistema hace exactamente eso, con números.

**Requisito:** los productos que vencen se marcan "controla vencimiento" y, al recibir la compra, se
anota la **fecha de vencimiento de cada lote**. Sin esa fecha el sistema no puede avisar.

**Flujo:**

1. **Aviso automático.** Pantalla "Próximos a vencer", por empresa: producto, lote, fecha, días que
   faltan, cantidad disponible, costo y valor en riesgo (cantidad × costo). Los días de aviso se
   configuran por categoría (ej. lácteos 15 días, abarrotes secos 60 días).
2. **El Gerente pide la liquidación.** Elige los lotes, propone un precio y una fecha límite (nunca
   después del vencimiento). El sistema calcula: **"Recuperás Q180 de Q300 de costo. Pérdida: Q120. Si
   se vence sin venderse, la pérdida sería Q300."**
3. **El Dueño autoriza** (o cambia el precio) desde "Pendientes del dueño". Es la única forma de vender
   bajo costo: un Gerente nunca puede hacerlo solo, sin importar sus límites.
4. **Se activa sola** como promoción de tipo "Liquidación por vencimiento" (precio especial), limitada a
   **esos lotes y esa cantidad**, hasta la fecha límite. En la venta, la pantalla muestra "Liquidación"
   para que el vendedor y el cliente sepan por qué el precio es bajo.
5. **Al terminar:** lo que no se vendió antes del vencimiento se bloquea para la venta y pasa a merma
   (Pérdidas) con un documento.
6. **Reporte de pérdidas por vencimiento**, por empresa y mes: cuánto se liquidó, cuánto se recuperó,
   cuánto se perdió liquidando y cuánto se perdió por vencer sin venderse. Sirve para comprar mejor:
   si un producto se liquida seguido, se está comprando de más.

**Pruebas:**

| Código | Intento | Debe pasar |
|---|---|---|
| LQ01 | Vender más unidades de las autorizadas a precio de liquidación | Las de más se cobran a precio normal (o se bloquean si no hay lote normal) |
| LQ02 | Hay un lote por vencer y otro nuevo del mismo producto | La liquidación solo aplica al lote por vencer, y la venta descuenta de ese lote (PEPS) |
| LQ03 | Pasa la fecha de vencimiento con unidades sin vender | El lote se bloquea para la venta y se propone la merma |
| LQ04 | Un Gerente intenta poner un precio bajo costo sin autorización | Bloqueado, aunque esté dentro de su límite de descuento |
| LQ05 | El cliente devuelve un producto comprado en liquidación | Se reembolsa el precio de liquidación, no el normal; el producto va a Pérdidas si ya está vencido |
| LQ06 | Recibir una compra de un producto con vencimiento sin anotar la fecha | No se puede confirmar la recepción |
| LQ07 | El proveedor acepta devolución o cambio de producto por vencer | Devolución al proveedor (§4.4) en vez de liquidación: sin pérdida, o con la que se negocie |

### 4.16 Farmacia

La farmacia es el rubro con **más reglas externas**: el Ministerio de Salud (MSPAS) regula qué se vende,
cómo y con qué registro. El sistema no reemplaza al **regente farmacéutico** (el químico farmacéutico
responsable que exige la ley); le da las herramientas para cumplir. Las reglas exactas de cada punto
deben confirmarse con el regente antes de programar.

**Situación actual:** la farmacia tiene su propio cajón y su propio gerente, y hoy **no usa ningún
sistema**: el control se lleva aparte, a mano. EVI será su **punto de venta** desde el primer día
(§4.17), así que la farmacia es la empresa donde el sistema tiene que funcionar completo sin apoyo de
otro programa.

**Ficha del medicamento** (además de lo normal de un producto):

| Campo | Para qué |
|---|---|
| Nombre comercial y **principio activo** con concentración (ej. Acetaminofén 500 mg) | Buscar por cualquiera de los dos y ofrecer **equivalentes** (genérico ↔ marca) |
| Forma farmacéutica y presentación (caja ×10, frasco 120 ml) | Venta por caja, blíster o unidad con su equivalencia |
| Laboratorio y **número de registro sanitario** | Requisito para venderlo; se guarda en cada lote recibido |
| **Condición de venta**: libre o con receta | Decide qué pide la pantalla al vender |
| Requiere frío (cadena de frío) | Ubicación "Refrigerador"; aviso al recibir |

**Reglas que el sistema hace cumplir:**

1. **Lote y vencimiento obligatorios** en cada recepción; no se confirma sin ellos.
2. **Nunca se vende un lote vencido** (bloqueo en la base, no solo en la pantalla). Se despacha siempre
   el lote que vence primero (PEPS por vencimiento, no por fecha de compra).
3. **Venta fraccionada:** cada medicamento define su **unidad mínima** (la más chica que se puede
   vender) y sus presentaciones. Ejemplos:

   | Producto | Unidad mínima | Presentaciones de venta |
   |---|---|---|
   | Acetaminofén 500 mg | Tableta | Tableta · Blíster (10) · Caja (10 blísteres = 100) |
   | Suero oral | Sobre | Sobre · Caja (25) |
   | Jarabe para la tos | Frasco | Frasco (no se fracciona: no se vende por mililitros) |
   | Alcohol o agua oxigenada a granel | **Mililitro** | 250 ml · 500 ml · Litro (1,000 ml) · Galón (3,785 ml) |
   | Gasas, jeringas, curitas | Unidad | Unidad · Paquete · Caja |

   - La existencia se lleva **en la unidad mínima** y la pantalla la muestra traducida:
     "235 tabletas = 2 cajas cerradas, 3 blísteres y 5 tabletas sueltas".
   - **Cajas abiertas:** al vender menos de una caja, el sistema registra que esa caja quedó abierta.
     Primero se venden las sueltas y las cajas abiertas; no se abre una caja nueva si hay una abierta del
     mismo lote.
   - **Precio por presentación:** el precio de la unidad suelta es mayor que el proporcional de la caja;
     el sistema avisa si alguien pone una tableta más barata que la caja ÷ 100.
   - **Líquidos a granel:** se venden en presentaciones fijas (250 ml, 500 ml, litro) o en mililitros
     si el producto lo permite; el envase vacío puede ser un producto aparte (frasco plástico).
   - El regente define qué productos **se pueden fraccionar** y cuáles no.
4. **Con receta:** la venta pide los datos de la receta (médico, número de colegiado, fecha y foto) y
   se guardan con la venta.
5. **Controlados** (psicotrópicos y estupefacientes): **la farmacia no los vende** (decidido). El
   sistema no permite crear productos con esa condición. Si algún día se venden, se agregan el registro
   del comprador con DPI y el libro de control que exige el MSPAS.
6. **Alerta sanitaria de un lote** (retiro del mercado): el Gerente o el regente bloquea el lote en un
   paso; deja de venderse en el momento y el sistema lista a quién se le vendió si había cliente
   registrado.
7. **Devoluciones de clientes:** un medicamento que salió de la farmacia **no vuelve a la venta**; va a
   "Cuarentena" y luego a destrucción o devolución al proveedor. Excepción: producto sin abrir con
   defecto de fábrica, según criterio del regente.
8. **Próximos a vencer:** primero se intenta el **canje con la droguería** (muchas aceptan cambio de
   producto por vencer); si no, liquidación autorizada por el Dueño (§4.15). Un medicamento en
   liquidación debe tener tiempo suficiente para el tratamiento completo (ej. no vender un antibiótico
   que vence antes de terminar la caja).
9. **Promociones:** no se permiten en medicamentos con receta (el sistema no deja
   crearlas); sí en venta libre, vitaminas y cuidado personal.
10. **Destrucción de medicamentos** vencidos o en cuarentena: documento con lote, cantidad, motivo y
    acta; sale a Pérdidas.

**Pruebas:**

| Código | Intento | Debe pasar |
|---|---|---|
| FA01 | Vender un lote vencido | Bloqueado en la base |
| FA02 | Hay dos lotes; el más nuevo está más a la mano | El sistema descuenta el que vence primero |
| FA03 | Vender 3 tabletas de una caja de 10 | Se abre la caja: quedan 7 tabletas sueltas y 0 cajas cerradas de ese lote; el precio es el de tableta |
| FA04 | Vender un medicamento con receta sin llenar la receta | No se puede confirmar |
| FA05 | Crear un producto con condición "controlado" | No se puede: la opción no existe mientras la farmacia no venda controlados |
| FA07 | Alerta sanitaria de un lote ya vendido en parte | Lote bloqueado al instante; lista de ventas de ese lote |
| FA08 | Cliente devuelve un medicamento | Va a Cuarentena, nunca a la estantería de venta |
| FA09 | Crear una promoción que incluya un antibiótico con receta | El sistema no lo permite |
| FA10 | Buscar "acetaminofén" | Aparecen todas las marcas y genéricos con ese principio activo, con su precio y existencia |
| FA11 | Recibir un producto de frío y guardarlo en estantería normal | Aviso: debe ir a "Refrigerador" |
| FA12 | Liquidar un antibiótico que vence en 5 días | Aviso de que no alcanza para un tratamiento; requiere confirmación del regente además del Dueño |
| FA13 | Hay 2 cajas cerradas y 1 blíster suelto; venden 1 blíster | Se vende el blíster suelto; las 2 cajas siguen cerradas |
| FA14 | Venden 15 tabletas y solo hay 1 blíster suelto (10) | Se usan las 10 sueltas y se abre **una** caja para las 5 restantes; queda registrada la caja abierta |
| FA15 | Venden 1 caja cuando solo quedan tabletas sueltas que suman 100 | Permitido o no según el regente: por defecto, una "caja" solo se vende cerrada |
| FA16 | Venden 750 ml de alcohol de un garrafón de 3,785 ml | Quedan 3,035 ml; el Kardex muestra mililitros y su equivalente en litros |
| FA17 | Intentar vender 30 ml de un jarabe que no se fracciona | La presentación por mililitros no existe para ese producto |
| FA18 | Precio de la tableta suelta menor que caja ÷ 100 | Aviso antes de guardar el precio; requiere confirmación |
| FA19 | Conteo físico de un medicamento fraccionado | Se cuenta por cajas cerradas, blísteres y sueltas; el sistema suma todo en la unidad mínima y compara |
| FA20 | Devolución de 5 tabletas sueltas | Van a Cuarentena (regla 7), aunque estén en su blíster |
| FA21 | Dos lotes con distinto vencimiento, uno con caja abierta | Se vende primero el que vence primero; si es el de la caja cerrada, se abre ese y queda la otra abierta (el sistema avisa al vendedor) |

**Pendiente de confirmar con el regente:** la lista de qué medicamentos requieren receta en la
práctica, qué registros de ventas con receta pide el MSPAS y si la farmacia puede fraccionar todos los
productos o solo algunos.

### 4.17 Punto de venta común y lector de código de barras

Las cuatro empresas venden con **la misma pantalla de punto de venta**. Lo que cambia es lo que pide
según el tipo de producto (presentación, peso, talla × color o medicamento). Así se aprende una sola
vez y se mantiene un solo programa. Para la farmacia es su primer sistema (§4.16), así que el punto de
venta debe funcionar completo por sí solo.

**La pantalla de venta (de arriba hacia abajo):**

1. **Empresa y caja** en la que se está vendiendo (siempre visible, en grande).
2. **Campo de escaneo**, siempre activo: lo que se escanea o se escribe ahí agrega el producto.
3. **Carrito:** producto, presentación, cantidad, precio, promoción aplicada y total de la línea.
4. **Lo que pide el tipo de producto**, solo cuando hace falta: sabores (caja surtida), peso (granos),
   talla y color (calzado), lote y receta (farmacia).
5. **Total, forma de pago y Confirmar.** Todo se puede hacer con teclado (Enter confirma, Esc vuelve),
   como ya funciona EVI hoy en PC.

**Lector de código de barras:**

- **Lectores USB o Bluetooth** que funcionan como teclado: no necesitan programas ni controladores; el
  lector "escribe" el código y un Enter. El campo de escaneo lo recibe y agrega el producto.
- **En el celular** (ruta de granos, conteos en bodega): lectura con la **cámara**.
- **Un código por presentación**, no por producto: el código de la caja agrega una caja; el de la unidad
  agrega una unidad. Ejemplo: Frutal unidad (7401234567890) y Frutal caja ×24 (17401234567897).
- **Productos sin código** (granos a granel, medicamentos fraccionados, calzado de fábrica local): el
  sistema **genera un código interno** e imprime etiquetas (Code 128) con nombre, precio y, en calzado,
  talla y color.
- **Básculas con etiqueta** (granos, más adelante): leen el código de balanza (empieza con 2) que trae
  el producto y el **peso o el precio** dentro del código.
- **Medicamentos:** algunos traen código GS1 DataMatrix con lote y vencimiento; en una fase posterior el
  lector llenará el lote solo al recibir y al vender.

**Equipo sugerido por caja:** lector USB, impresora térmica de 80 mm para comprobantes, cajón de dinero
que abre la impresora, y en granos una báscula. Todo funciona con el navegador; no hay que instalar
programas.

**Pruebas del punto de venta y del lector:**

| Código | Intento | Debe pasar |
|---|---|---|
| BC01 | Escanear un código que no existe | Aviso "Código no registrado"; búsqueda por nombre en el mismo lugar; el Gerente puede asignarle el código a un producto existente |
| BC02 | Escanear el código de la caja de Frutal | Se agrega 1 caja (24 unidades), no 1 unidad |
| BC03 | Escanear el mismo producto 3 veces seguidas | Una línea con cantidad 3 (no tres líneas); cada lectura suena y se ve |
| BC04 | El lector envía el código con la ventana de sabores abierta | El código no se pierde ni se escribe en otro campo: se procesa al cerrar la ventana o se avisa |
| BC05 | Mismo código de barras en dos presentaciones | Bloqueado al registrarlo (P03) |
| BC06 | Código UPC de 12 dígitos y el mismo como EAN de 13 (con 0 adelante) | Se reconocen como el mismo producto |
| BC07 | Etiqueta dañada | Se escribe el código o se busca por nombre; queda registrado que fue manual |
| BC08 | En la abarrotería escanean un producto de granos | Va a la parte de granos de la venta dividida (§4.13) |
| BC09 | En la abarrotería escanean un producto de la farmacia | Bloqueado: la farmacia no participa en la venta dividida ("Ese producto es de la Farmacia") |
| BC10 | Código de balanza con peso (granos) | Agrega el producto con el peso del código y su precio por libra |
| BC11 | El fabricante reutiliza un código para una presentación nueva | Al registrar la nueva, el código se mueve de presentación con fecha; ventas viejas no cambian |
| BC12 | Imprimir etiquetas de calzado talla 38 negro | La etiqueta lleva estilo, talla, color, precio y código interno; al escanearla se agrega esa variante exacta |
| BC13 | Venta con 40 productos escaneados rápido | No se pierde ninguna lectura; el total cuadra con la suma de líneas |
| BC14 | Se va el internet a media venta | El carrito se conserva en la pantalla; al confirmar aplica la regla de reintento seguro (§3.5) |

---

## 5. Pruebas transversales (obligatorias antes de usar con dinero real)

| Área | Prueba | Cómo |
|---|---|---|
| Concurrencia | 20 ventas simultáneas sobre 6 unidades → solo 6 unidades vendidas | Script de pruebas contra base de pruebas |
| Idempotencia | Misma clave enviada 3 veces → 1 documento | Prueba automática por cada RPC de confirmación |
| Aislamiento | Usuario de E1 no lee ni escribe nada de E2 | Prueba con dos usuarios por tabla |
| Permisos | Cada RPC rechaza al rol sin permiso | Matriz rol × acción |
| Inmutabilidad | `UPDATE` / `DELETE` sobre confirmados falla | Prueba directa a la base |
| Cuadre | Toda transacción del libro suma 0; Kardex = `stock_levels` | Consulta de verificación diaria |
| Recuperación | Cortar conexión a mitad de confirmación | Prueba manual guiada + automática |
| Usabilidad | Persona nueva hace venta surtida, compra rápida y arqueo sin ayuda | Prueba con 3 personas, con evidencia |

**Herramientas:** Vitest (lógica pura), pruebas de base de datos con una base Supabase **separada**
(local o rama de pruebas) y Playwright para los flujos completos. Se corren en GitHub Actions en cada PR.
Las críticas (dinero, existencias, permisos) deben pasar al 100 %.

---

## 6. Modelo de datos propuesto (resumen)

| Grupo | Tablas |
|---|---|
| Base | `companies`, `company_members`, `roles`, `role_permissions`, `role_limits` (límites por empresa), `audit_log`, `approval_requests`, `document_sequences`, `periods` |
| Catálogo | `products`, `product_variants`, `units`, `presentations` (versionadas), `kit_components`, `categories`, `barcodes` (uno por presentación, con vigencia; internos generados por el sistema), `labels` (etiquetas impresas), `active_ingredients` (principios activos, farmacia) |
| Farmacia | `prescriptions` (recetas), `lot_alerts` (alertas sanitarias), `destruction_records` (actas de destrucción) |
| Inventario | `locations`, `stock_moves`, `stock_levels` (en unidad mínima), `open_packages` (cajas abiertas por lote), `cost_layers` (capas de costo y lotes), `stock_counts`, `stock_count_lines`, `assembly_orders` |
| Terceros | `customers` (+ datos opcionales para segmentos), `customer_tags`, `suppliers` |
| Precios y promociones | `prices` (con vigencia), `price_tiers` (escalas por cantidad), `price_lists`, `price_changes`, `promotions`, `promotion_conditions`, `promotion_products`, `coupons`, `promotion_usage` |
| Compras | `purchase_orders` (+ líneas), `receipts` (+ líneas), `supplier_bills` (+ líneas), `supplier_credit_notes` |
| Ventas | `sales` (+ líneas con precio, promoción y costo del momento + composición de surtidas), `sale_groups` (une las dos ventas de una venta dividida), `sale_returns` (+ líneas), `customer_credit_notes` |
| Jornadas | `business_days` (jornadas habilitadas: local o ruta), `route_loads` (carga y regreso del camión), `day_settlements` (liquidación de jornada) |
| Dinero | `money_accounts`, `ledger_entries`, `ledger_lines`, `payments`, `payment_allocations`, `cash_registers`, `cash_sessions`, `cash_counts`, `intercompany_transfers` |
| Fiscal | `fel_documents` (serie, número y estado; etapa 1 a mano, etapa 3 directo con CARI) |

Todas con `company_id`, RLS por membresía, sin `DELETE` para `authenticated`, y escrituras de
documentos solo por RPC.

---

## 7. Qué se queda de EVI

| Se queda | Se rehace | Se retira del ERP |
|---|---|---|
| Next.js, TypeScript, Tailwind, Supabase Auth, Zod | Esquema de base de datos completo | Eventos personales, metas de ahorro, dividir cuenta |
| Patrón servicios → hooks → componentes (SRP) | `accounts` → `money_accounts` por empresa | Landing de lista de espera |
| Componentes genéricos (Button, Input, Hoja, CampoMonto, PantallaPasoAPaso, teclado físico) | `movements` → documentos + libro de dinero | Telemetría de producto B2C |
| Reglas anti-spaghetti, comentarios didácticos, CI | Permisos por empresa y rol | Paleta violeta / menta (pasa a grises) |
| Formato `Q1,250.00`, fechas en hora de Guatemala | Pruebas automáticas (pasan a obligatorias) | |

**Recomendación técnica:** proyecto de Supabase **nuevo** para el ERP (la base actual tiene datos de
prueba personales y un modelo incompatible). El repositorio puede ser el mismo, en una rama larga
`erp/base`, o uno nuevo; lo importante es no migrar `movements` al ERP.

---

## 8. Riesgos del proyecto

| Riesgo | Mitigación |
|---|---|
| Construir pantallas antes de las seis piezas base | Fase 1 no tiene pantallas de negocio; solo base + pruebas |
| Una sola persona decide y prueba todo | Pruebas automáticas, revisión con Claude y Codex, fases cortas |
| El dueño es el único que autoriza → se frena la operación | Límites por rol (§3.6) |
| Supabase gratis: sin respaldos automáticos | Antes de usar datos reales: plan con respaldos automáticos, copia diaria fuera de Supabase, pérdida máxima aceptada definida (ej. 1 hora de ventas) y **un simulacro de restauración al mes** |
| Trabajo sin internet | **No** en la primera versión; sí reintentos seguros (§3.5). Excepción a estudiar: la ruta de granos (§4.13) |
| Doble sistema de facturación (todo se registra dos veces) | Reporte diario de cuadre entre sistemas; exportar ventas; luego certificar directo (§4.12) |
| Descuentos "a ojo" sin control | Tipos de descuento, límites por rol y reporte de descuentos por vendedor y por promoción (§4.14) |
| Arrancar con datos reales incompletos | Carga inicial por documento de "inventario inicial" y "saldos iniciales", con fecha de corte |

---

## 9. Ajustes tras la revisión cruzada con Codex

Codex revisó este estudio buscando cómo quebrarlo. Lo que encontró ya está corregido arriba
(estados separados, ubicación física ≠ empresa dueña, creación y bloqueo de `stock_levels`, conteo por
línea, clave de intento con huella, aprobación con huella, plan de cuentas mínimo, precios simples).
Estos escenarios se agregan como pruebas obligatorias:

| Código | Módulo | Escenario | Corrección |
|---|---|---|---|
| X01 | Caja | Diferencia de caja sin resolver | Ya no hay cajones compartidos (decidido): cada diferencia es de una sola empresa. Plazo para resolverla; sin resolver no se puede cerrar el mes |
| X02 | Entre empresas | Se rechaza un pago que E1 ya hizo por E2 | El pago sigue existiendo: queda en "Pagos por resolver" de E1 hasta que el Dueño elige (gasto de E1, cobro al responsable o reclasificar a E2) con motivo y plazo |
| X03 | Inventario | Mercadería de dos empresas en el mismo local | Riesgo bajo: los rubros son distintos y cada producto es de una sola empresa. Cada empresa tiene sus propias ubicaciones y el conteo se hace por empresa |
| X04 | Compras | La factura del proveedor llega más cara y ya se vendió la mitad | La diferencia se reparte: la parte de lo que queda sube el costo del inventario; la parte de lo vendido va a "Costo de ventas" del mes. Nunca se recalculan ventas pasadas |
| X05 | Compras | Llega más de lo pedido o un producto distinto | Tolerancia por línea (ej. 5 %). Arriba de eso, la recepción queda "Esperando autorización" y no genera deuda |
| X06 | Ventas | Devolución de una venta pagada con tarjeta, en un turno ya cerrado | Se devuelve por el mismo medio de pago. Si no se puede, queda **saldo a favor del cliente** o salida de caja autorizada, enlazada a la venta original |
| X07 | Ventas | Devolver 5, luego anular la venta completa | Solo se puede revertir lo que falta por devolver (19). El sistema lleva "cantidad devuelta" por línea y bloquea excesos |
| X08 | FEL | La venta se guardó pero el certificador falla | La venta queda confirmada con estado fiscal "Pendiente de certificar"; una cola reintenta con la misma clave. Si el certificador responde datos distintos, queda en "Revisar" |
| X09 | Catálogo | Dos versiones de presentación con fechas solapadas, o cambiar la unidad base | Vigencias no solapables por presentación; la unidad base no se cambia después del primer movimiento (se crea otro producto) |
| X10 | Respaldo | Se pierde la base a media mañana | Restauración probada; las ventas del día se recuperan hasta la pérdida máxima aceptada |

**Simplificación adoptada:** precios con una lista general y una mayorista (§4.5). El motor de reglas
por cliente, cantidad y vigencia queda para después, si el negocio lo pide.

---

## 10. Plan por fases

| Fase | Contenido | Se termina cuando |
|---|---|---|
| **1. Base** | Empresas, miembros, roles, panel de límites del Dueño, documentos con estados, numeración, bitácora, autorizaciones, libro de dinero, pruebas automáticas | Pruebas de aislamiento, permisos, inmutabilidad y cuadre en verde |
| **2. Catálogo e inventario** | Productos de los tres tipos (presentación, peso, talla × color), ubicaciones, lotes con fecha de vencimiento y capas de costo (PEPS y promedio), Kardex, inventario inicial, ajustes, conteos, mermas, aviso de próximos a vencer | K01-K10, GR01-GR07, CZ01-CZ02, CO01-CO03, LQ06 en verde |
| **3. Compras** | Proveedores, compra rápida, recepción, factura, descuentos y bonificaciones, pagos, por pagar | C01-C10 en verde |
| **4. Ventas y caja** | Punto de venta común con lector de código de barras y etiquetas (§4.17), clientes, precios y escalas, venta rápida, cajas surtidas (armadas y a gusto, rearmado), venta por peso, cambios de talla, venta dividida y jornadas de granos, crédito, cobros, sesiones y arqueo | V01-V17, K11-K13, CZ03-CZ07, GS01-GS10, BC01-BC14 y A01-A11 en verde |
| **4b. Promociones** | Liquidación por vencimiento (§4.15), tipos de descuento y las 5 promociones iniciales (%, precio especial, N×M, combo, por monto) con condiciones, segmentos de clientes y reporte por promoción. Después: segunda unidad, regalo, escala temporal, cupones y financiadas por proveedor | PR01-PR03, PR06-PR09, PR11-PR13, PR15 y LQ01-LQ05, LQ07 en verde (PR04, PR05, PR10 y PR14 con la fase posterior) |
| **4c. Farmacia** | Ficha de medicamento, venta fraccionada (caja, blíster, tableta, unidad, mililitros), cajas abiertas, recetas, cuarentena, alertas sanitarias, destrucción | FA01-FA05 y FA07-FA21 en verde y revisión del regente |
| **5. Entre empresas y bancos** | Movimientos entre empresas, gastos prorrateados, bancos, depósitos | I01-I06, B01-B04 en verde |
| **6. Reportes** | Los de §4.11 | Cuadran contra Kardex y libro |
| **7. FEL** | Etapa 1 (serie y número a mano + cuadre) desde la fase 4; etapa 2 (exportar); etapa 3 (CARI directo) cuando haya acceso | Cero ventas sin FEL y cero FEL sin venta en el reporte de cuadre |

---

## 11. Decisiones del dueño

**Ya decididas (2 de diciembre de 2026):**

- **Rubros:** E1 abarrotería, E2 granos básicos, E3 calzado. No comparten productos (§0, §4.2).
- **Gerentes:** uno por empresa, que autoriza dentro de sus límites; el dueño ve todo de forma global.
  Límites iniciales confirmados tal como están en §3.1.
- **Cajas surtidas:** las dos formas, armadas en bodega y a gusto del cliente (§4.3).
- **Cajones:** cada empresa cobra en su propio cajón (§4.6).
- **Granos:** opción A, con venta dividida automática en la abarrotería y jornadas que habilita el
  Dueño, en local o en ruta (§4.13).
- **FEL:** CARI Latinoamérica, S.A.; la conexión depende del diseñador del sistema actual. Queda
  previsto en tres etapas (§4.12). El régimen de IVA se define más adelante.
- **Venta bajo costo:** solo con autorización del Dueño, por liquidación de productos próximos a
  vencer (§4.15). Ningún Gerente puede vender bajo costo por su cuenta.
- **Farmacia:** es la cuarta empresa (E4), con **NIT propio**, **cajón propio** y **gerente propio**
  (§4.16). Factura con su NIT, no comparte productos ni inventario, **no vende controlados** y hoy no
  usa ningún sistema: EVI será su punto de venta. Vende por caja, blíster, tableta, unidad y mililitros.
- **Punto de venta y lector de código de barras** en todas las empresas, con la misma pantalla (§4.17).
- **Límites:** el Dueño los ajusta poco a poco desde su panel de control (§3.1).
- **Promociones iniciales:** % de descuento, precio especial, lleva N paga M (2×1, 3×2), combo y
  descuento por monto de compra (§4.14). El resto después.
- **Costos:** sin contador; se adopta la recomendación de §4.3 (promedio como costo oficial, PEPS para
  rotación, último costo para precios), salvo que el Dueño diga otra cosa.

**Pendientes:**

1. **Farmacia:** ¿quién es el regente farmacéutico? ¿Qué productos se pueden fraccionar?
2. **Equipo de punto de venta:** ¿qué lectores, impresoras y básculas tienen hoy en cada empresa?
3. **Ruta de granos:** ¿hay señal de datos en las zonas de reparto? Define si basta con notas en papel.
4. **Otro sistema de facturación:** ¿acepta importar ventas desde Excel o CSV? (Preguntarle al diseñador.)
5. **Repositorio:** ¿rama `erp/base` en este repositorio o repositorio nuevo?
6. **Fecha de corte** para cargar inventario y saldos iniciales reales.
7. **Pérdida máxima aceptada** si falla la base (ej. 1 hora de ventas) y presupuesto para el plan de Supabase con respaldos.
