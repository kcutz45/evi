# Estudio de Alegra para ordenar EVI (navegación, ítems, ventas, POS, nómina e IA)

Fecha: 11 de diciembre de 2026 · Cuenta revisada: **"Kandy"**, plan demo de 15 días, versión **Colombia**
(por eso salen DIAN, NIT/CC e IVA 19 %; en Guatemala sería SAT/FEL, NIT/DPI e IVA 12 %).
La facturación electrónica **no** estaba habilitada: nada de lo creado se mandó a la autoridad de impuestos.

Objetivo: copiar la **lógica y el orden** de Alegra (no su marca ni su diseño) para que EVI deje de juntar
todo en el mismo módulo.

---

## 1. Qué se creó en la cuenta de prueba

| Qué | Detalle | Dónde se ve |
|---|---|---|
| Ítems (6) | Pastel de chocolate 12 porciones (producto, IVA 19 %, ref. PAS-001), Agua pura 600 ml, Cupcake de vainilla, Decoración de salón para boda (**servicio**), Combo fiesta infantil (**combo** = 6 agua + 6 cupcakes), Globos metálicos (creado **por el bot de IA**) | Inventario → Ítems de venta |
| Categorías (2) | Repostería, Bebidas | Inventario → Categorías |
| Bodega (1) | Bodega Eventos Zona 10 (además de "Principal") | Inventario → Bodegas |
| Lista de precios (1) | Mayorista, tipo porcentaje 10 % | Inventario → Listas de precios |
| Contactos (2) | María Fernanda Prueba Eventos (cliente), Distribuidora Insumos Prueba (proveedor) | Contactos |
| Factura de venta 1 | 2 pasteles + decoración + 50 aguas = 1,864,200; **pago parcial** de 1,000,000 en Caja general → queda "Por cobrar" 864,200 | Ingresos → Factura de venta |
| Factura de venta 2 | Venta del **POS**: 2 aguas + 1 combo = 86,000, efectivo, pagó con 100,000 (cambio 14,000) | Se sincronizó sola a Contabilidad |
| Factura de compra 1 | 30 cupcakes a 4,000 = 120,000 a Distribuidora → "Por pagar" | Gastos → Facturas de compra |
| Conversaciones de IA (2) | Pregunta de cartera e inventario; creación de producto | Alegra Bot → Chats recientes |
| Pruebas activadas | Alegra POS (demo) y Alegra Nómina (demo, pago mensual) | Selector de apps (⋮⋮⋮) |

**No se creó** ningún empleado de nómina ni cliente con número de identificación: los dos piden cédula o NIT
real y no inventé documentos de identidad. Para facturar se usó el contacto genérico **"Consumidor Final"**
que Alegra trae creado (igual que el "CF" de Guatemala).

---

## 2. La idea central: tres apps que comparten los mismos datos

Alegra no mete todo en una sola app. Separa **tres productos** con el mismo diseño y la misma cuenta:

| App | Dirección | Para quién | Comparte |
|---|---|---|---|
| **Contabilidad** (la principal) | app.alegra.com | Dueño, contador | Todo |
| **POS** | pos.alegra.com | Cajero en el mostrador | Ítems, categorías, precios, inventario, clientes, ventas |
| **Nómina** | nomina.alegra.com | Recursos humanos | Empresa, usuarios, contabilidad |

- Se salta entre ellas con el **selector de apps** (ícono ⋮⋮⋮ de arriba a la derecha): "Mis soluciones"
  (las activas) y "Descubre más" (las que se pueden probar gratis).
- Lo vendido en el POS aparece en Contabilidad como factura (la venta del POS quedó como **Factura 2**) y el
  inventario baja en ambos lados. El combo descontó sus componentes (agua 150 → 142, cupcakes 60 → 54).
- **Lección para EVI:** el POS (`/vender`, `/caja`) es para otra persona (el cajero) y otra postura (rápido,
  pantalla completa). Conviene tratarlo como un **modo aparte** con su propio menú mínimo, no como un módulo
  más mezclado con compras y reportes.

---

## 3. El marco de la pantalla (igual en las tres apps)

```
┌──────────────┬───────────────────────────────────────────────────────────────┐
│ logo   [◧]   │   [🔍 Buscar ....................]  [+]   (?)  (🌿) (✦) (⋮⋮⋮) [Empresa ▾] (A) │
├──────────────┼───────────────────────────────────────────────────────────────┤
│ Inicio       │                                                               │
│ Bandeja      │   Título de la pantalla                [Más acciones ▾] [+ Nuevo] │
│ ──────────── │   Descripción corta + "Saber más"                             │
│ Ingresos   ▾ │                                                               │
│ Gastos     ▾ │   ( contenido )                                               │
│ Contactos    │                                                               │
│ Inventario ▾ │                                                               │
│ Bancos     ▾ │                                                               │
│ Contabilidad▾│                                                               │
│ Reportes     │                                                               │
│ Mis tareas   │                                                               │
│ Configuración│                                                               │
│ Descubre más │                                                               │
│  Nómina, POS │                                                               │
│ ┌──────────┐ │                                                               │
│ │15 días   │ │                                                               │
│ │[Paga aquí]│ │                                                              │
└──────────────┴───────────────────────────────────────────────────────────────┘
```

Barra de arriba, de izquierda a derecha: **Buscar** (global) · **+** (crear rápido) · **?** (ayuda) ·
ícono de sostenibilidad · **✦** (Alegra Bot) · **⋮⋮⋮** (cambiar de app) · **empresa activa** · **avatar**.
El botón **◧** encoge la barra lateral a solo íconos.

### 3.1 Barra lateral completa de Contabilidad (con rutas)

Reglas que se notan:
1. **Máximo ~12 entradas de primer nivel.** Lo demás va en submenús desplegables (▾), y solo uno abierto a la vez.
2. Se agrupa por **dirección del dinero** (Ingresos = lo que entra, Gastos = lo que sale), no por pantalla.
3. Lo de todos los días va arriba; Reportes, Tareas y Configuración abajo; las apps extra al fondo.
4. Las secciones sin subpantallas (Contactos, Reportes) son enlace directo, sin ▾.
5. Lo nuevo lleva insignia **"Nuevo"**.

| Primer nivel | Submenú → ruta |
|---|---|
| Inicio | `/` |
| Bandeja de entrada | `/inbox` (pestañas Principal · Novedades · Archivo) |
| *(línea)* Habilitar factura electrónica | asistente de habilitación (se va cuando ya está hecha) |
| **Ingresos ▾** | Factura de venta `/invoice` · Facturas recurrentes `/recurring-invoice` · Pagos recibidos `/income-payments` · Devoluciones en ventas `/credit-note` · Notas débito `/income-debit-note` · Cotizaciones `/estimate` · Remisiones `/remission` |
| **Gastos ▾** | Compras automáticas `/stamp-document-received` · Facturas de compra `/bill` · Documento soporte · Notas de ajuste · Pagos `/payment` · Pagos recurrentes · Notas débito · Órdenes de compra `/purchase-order` |
| Contactos | `/client` (clientes y proveedores juntos, con filtro por tipo) |
| **Inventario ▾** | Ítems de venta `/item` · Valor de inventario `/report/inventory` · Ajustes de inventario · Gestión de ítems · Listas de precios `/price-list` · Bodegas `/warehouse` · Categorías `/item-category` · Atributos (variantes) |
| **Bancos ▾** | Bancos y cajas `/account` · Conciliaciones bancarias |
| **Contabilidad ▾** *Nuevo* | Sincronización contable · Catálogo de cuentas · Comprobante contable · Activos · Libro diario · Contabilizador fiscal · Conciliador fiscal · Complementos |
| Reportes | `/report` |
| Mis tareas | `/task-manager` (vista Lista o Tablero tipo kanban) |
| Configuración | `/configuration` |
| *Descubre más soluciones* | Nómina · POS · Portal de clientes · CRM · Alegra Ventas |

**Cada entrada del submenú tiene un "+" que aparece al pasar el mouse** y va directo a "crear"
(ej. Factura de venta → `/invoice/add`). Así no hace falta abrir la lista para crear.

### 3.2 Botón "+" (crear rápido)

Menú corto con lo más usado, separado en grupos: **Ingreso · Gasto** | **Factura de venta · Remisión ·
Factura de proveedor · Orden de compra** | **Ítem de venta** | **Contacto · Cotización** | **Otros ›**
(Comprobante contable, Factura recurrente, Gasto recurrente, Banco, Nota crédito, Nota débito, Vendedor).

### 3.3 Buscador global

- Al hacer clic se abre un panel con **"Recientes"** y ayudas de teclado (↑↓ navegar, ↵ seleccionar, esc salir).
- Al escribir aparecen **chips de filtro**: Todos · Ingresos · Gastos · Contactos · Inventario · Otros.
- Busca **datos** ("pastel" → el ítem con su precio) **y acciones** ("factura" → "Crear factura de venta",
  "Crear factura de compra", marcadas como *Sección*).
- **Búsqueda inteligente (IA, beta):** entiende frases. "facturas por cobrar de este mes" devolvió solo
  la Factura 1 (la única pendiente), no todas las facturas.

---

## 4. Alegra Bot (IA)

Se abre con ✦ arriba o desde avisos. Ocupa **toda la pantalla** con su propia barra lateral:
Nueva conversación · Buscar · Proyectos · Tareas · Archivos · Chats recientes.

**Atajos en pestañas** debajo del saludo:

| Pestaña | Tarjetas |
|---|---|
| Comienza aquí | Crear factura · Facturación electrónica · Crear clientes · Crear productos |
| Analizar | Reportes de ventas ("¿cómo van mis ventas vs el mes anterior?") · Dashboard de cartera ("¿quién me debe?") · Estado de resultados en Excel · Inventario ("¿qué se vende más y qué se agota?") |
| Crear | Factura de venta · Registrar un pago · Nuevo cliente · Nuevo producto |
| Automatizar | Informe de ventas a mi correo · Recordatorio de cobros · Resumen de inventario · Pagos por vencer |

**Cómo trabaja (lo más copiable):**
1. Muestra un **plan con pasos** marcados en vivo ("Consultar cartera…", "Identificar el producto con más
   inventario…", "Presentar resultados"), con el tiempo que lleva y cuántas acciones hizo.
2. Responde con **tablas** de datos reales (cartera 864,200, 1 factura abierta; inventario por bodega).
3. Antes de **crear** algo, **pregunta lo ambiguo con opciones** ("¿15,000 es precio base o con IVA
   incluido?" → 3 opciones + respuesta libre). Luego crea y muestra la ficha del resultado.
4. Al final sugiere **siguientes pasos**: exportar a Excel, PDF, dashboard, "crear una tarea que me envíe
   esto cada mes".
5. Pie fijo: "Alegra está aprendiendo y puede errar; las respuestas son orientativas".

También hay IA en otros lados: **"Crear mediante archivo"** en Nuevo contacto (sube RUT/PDF/foto y lo
llena), **"Completar usando un archivo o imagen"** en la factura de venta, y **"Agregar desde contrato"** en
Nómina.

---

## 5. Patrones de pantalla que se repiten en todo

| Patrón | Cómo es |
|---|---|
| **Lista** | Título + descripción de 1 línea + "Saber más" · arriba a la derecha **[Más acciones ▾]** (importar/exportar) y **[+ Nuevo …]** en color · buscador + **Filtrar** · chips de filtro activos ("Estado: Activo ×", "+") · tabla con casillas · estado en **etiqueta de color** (Cobrada verde, Por cobrar amarillo) · acciones por fila (ver, editar, activar/desactivar, eliminar, cobrar) · paginación "Ítems por página 10/20/30". |
| **Lista vacía** | Ícono + "Crea tu primer…" + 2 líneas de por qué sirve + [Crear] [Conocer más]. A veces un aviso útil ("Ya cuentas con Consumidor Final"). |
| **Formulario largo** | Tarjetas plegables por tema (Información general · Inventario y precio · Información fiscal · Opciones avanzadas · Campos adicionales · Configuración contable) + **columna derecha fija** con vista previa en vivo (imagen, nombre, costo, precio) e interruptores, y botones **Cancelar · Guardar · Guardar y crear otro**. |
| **Formulario rápido** | Ventana modal con lo mínimo + botón **"Ir a formulario avanzado"** (Nuevo contacto, Nueva categoría, Nueva bodega). |
| **Documento** (factura, compra) | Se ve como **la hoja impresa** (logo, número, cliente, tabla de líneas, totales, firma) dentro de la pantalla. Arriba una franja gris con opciones del documento (Tipo, Bodega, Lista de precios, Vendedor). Abajo: pago recibido, comentarios y recordatorios. Botones: Cancelar · Vista previa · Guardar y crear nueva · **Guardar ▾**. |
| **Detalle** | Barra de acciones (Editar, Imprimir, Descargar PDF, Compartir, Agregar pago, Más acciones) + **franja de KPIs** (Valor total · Retenido · Cobrado · **Por cobrar**) + el documento con **cinta diagonal de estado** ("POR COBRAR"/"POR PAGAR") + **asiento contable automático** + comentarios. |
| **Reporte** | Migas (Reportes › Ventas › Rentabilidad por ítem) · rango de fechas · Actualizar · **KPIs en forma de ecuación** (Total vendido − Costo total = Rentabilidad) · Filtrar · tabla · Descargar. |
| **Configuración** | Página-índice de **tarjetas por tema**, cada una con 3–6 enlaces (no una pantalla gigante). |
| **Avisos** | Toast verde arriba a la derecha ("Ítem creado exitosamente · El ítem X ha sido agregado…"); errores en rojo apuntando al campo ("La identificación del contacto es requerida"). |

---

## 6. Inicio (tablero)

- **Cuenta nueva:** lista de **6 pasos** con barra de progreso (Crear cuenta ✓ · Crea tu primera factura ·
  Habilita facturación electrónica · Crea un producto · Crea un contacto · Usuarios y roles), cada uno con
  minutos estimados; más "¿Quieres importar tu información?" (Excel/CSV) y cursos cortos.
- **Después de la primera venta** cambia solo a tablero ("Descubre tu nuevo inicio"):
  - Saludo + fecha + **atajos editables** (Crear factura · Crear cliente · Crear producto · + Agregar).
  - "Resumen del negocio" con selector de período (Mes actual) y **[Agregar gráfica +]**: el dueño arma sus
    tarjetas. Por defecto: Cuentas por cobrar (y cuánto vencido), Cuentas por pagar, Total de ventas (gráfica).
  - Columna derecha: **"Todo al día / urgente"**, "Te recomendamos continuar con…" y **Actividad reciente**.

---

## 7. Ítems: cómo se crean (la lógica)

**Tipo de ítem** (elegir primero; **no se puede cambiar después**):

| Tipo | Pide | Inventario |
|---|---|---|
| **Producto** | Bodega, Categoría, Unidad de medida, Referencia, Descripción, **Cantidad inicial, Costo por unidad**, Precio base + Impuesto = **Precio total** | Sí (interruptor "Inventariable"; "Venta en negativo" apagado) |
| **Servicio** | Categoría, Unidad (Servicio), Referencia, Precio base + Impuesto | No |
| **Combo** | Precio + lista de productos con cantidades ("Selecciona los productos…") → muestra **Costo total** sumado | Descuenta los componentes al vender |

Detalles útiles:
- **Precio base + Impuesto = Precio total**, los dos se pueden escribir y el otro se calcula.
- La **unidad de medida** es un catálogo con buscador (Unidad, Servicio, Pieza, Caja, Par, Paquete…).
- **Categoría se crea desde el mismo selector** ("+ Nueva categoría") sin salir del formulario.
- Opciones avanzadas: **Variantes** (talla/color), **Detalle por bodega** (cantidad inicial en cada bodega),
  **Listas de precios** (precio especial por lista), **Campos adicionales**, **Cuentas contables**
  (ventas, inventario, costo de venta) ya llenas por defecto.
- Ficha del ítem: botones **"Facturar este ítem"** y **"Comprar este ítem"**, cantidades por bodega
  (inicial, actual, mín., máx., en remisiones), listas de precios, adjuntos, y pestañas con **todos los
  documentos donde aparece** (facturas, compras, cotizaciones, remisiones, traslados…).
- **Listas de precios:** tipo **Valor** (precio fijo por ítem) o **Porcentaje** (ej. Mayorista −10 % sobre
  todo). Se asignan a ítems **y a contactos**, y se eligen en la factura.

---

## 8. Cómo se vende

### 8.1 Factura de venta (Contabilidad)
1. Arriba: tipo de documento (**Factura de venta / Tiquete**), bodega, lista de precios, vendedor.
2. Cliente con buscador por nombre o por **N.º de ID** (con autocompletado de datos fiscales). Si el
   contacto no tiene ID, **no deja guardar** y lo marca en rojo.
3. Fecha, **Forma de pago** (Contado/Crédito, que define el vencimiento) y **Medio de pago** (Efectivo,
   tarjeta, transferencia…).
4. Líneas: Ítem (buscador con "Nuevo ítem" al final) · Referencia · Precio · Desc % · Impuesto ·
   Descripción · Cantidad · Total. Al elegir el ítem se llenan solos precio, impuesto y descripción.
   **+ Agregar línea** y **Agregar remisión** (convertir entregas en factura).
5. Totales con IVA desglosado; términos, notas y pie de factura.
6. **"Pago recibido → Agregar pago"** en la misma pantalla: numeración (Recibo de caja), fecha,
   cuenta (Caja general, Caja chica, Banco…), método y valor. Así se registra un **abono parcial** al vender.
7. Al guardar: estado **Por cobrar / Cobrada**, asiento contable automático e inventario descontado.

### 8.2 Venta en el POS
1. Pantalla dividida: **catálogo en cuadrícula** (con chips de categoría, buscador y lector de códigos)
   y **ticket a la derecha** (lista de precio, numeración, cliente = Consumidor final por defecto).
2. Cada tarjeta muestra existencias ("Inv. 150") y un contador cuando ya está en el ticket.
   Tarjeta especial **"Venta simple"**: vender sin crear producto.
3. **[Vender $86,000]** → "Pagar factura": Efectivo · Tarjeta de crédito · Transferencia | Otros:
   Tarjeta débito · **Combinado** · Otros métodos.
4. Efectivo: monto con **botones rápidos** (exacto 86,000 · 90,000 · 100,000) y **cálculo del cambio**
   (14,000), vendedor y observaciones.
5. "Guardando venta" → **[Seguir vendiendo]**. La venta se **sincroniza en segundo plano**
   ("Sincronizando venta…", "Última sincronización"): sirve aunque se vaya el internet.
6. Abajo hay **pestañas de ventas abiertas** ("Venta principal" +): varias ventas a la vez.

---

## 9. POS: menú y caja

El riel de íconos se **expande al pasar el mouse** y muestra:

Facturar · Documentos electrónicos · **Ingresos ▾** (Historial de ventas, Comprobante de informe diario) ·
Registro de pagos · **Turnos ▾** (Historial de turnos, Reportes de turnos) · Devoluciones · Contactos ·
**Inventario ▾** (Productos y servicios, **Promociones**, Ajustes, Bodegas, Listas de precios, Gestión de
inventario) · Compras · Configuraciones · Mi suscripción · **Atajos del teclado (Ctrl+H)** · Portal de clientes ·
Última sincronización.

- **Turno:** se abre solo al entrar ("Turno abierto desde 2:20 PM · Cerrar turno").
- **Cerrar turno** muestra: fecha de inicio, total de ventas, **base inicial**, ventas por cada método
  (efectivo, débito, crédito, transferencia), devoluciones, total de movimientos, **dinero esperado en caja**,
  botón **Nuevo movimiento** (entrada o salida de efectivo), **dinero real en caja** (obligatorio) y
  observaciones. Bloquea el cierre si faltan permisos o hay pagos sin sincronizar.
- **Checklist "Activa tu POS"**: 1) Vende por primera vez (cuenta, productos, primera venta)
  2) Personaliza (métodos de pago, tirillas con logo, factura electrónica, conectar contabilidad).
- Configuración del POS en tarjetas: Negocio · **Terminal** (puntos de atención) · Detalles en ventas
  (vendedores, métodos de pago, preferencias) · Facturas (plantilla, numeraciones, impuestos) · Cuenta
  (seguridad, roles y usuarios) · **Dispositivos (báscula)** · "Activar POS Restobar".

---

## 10. Nómina

Barra lateral: Inicio · Bandeja de entrada · Asistente de habilitación · **Empleados** · **Liquidación** ·
Colilla de pago · Emisión · Pagos · Reportes y certificados · Suscripciones · Configuración.

- Al entrar pregunta **una sola cosa**: frecuencia de pago (Quincenal / Mensual).
- Inicio: pasos (información de la empresa → empleados → calcular nómina) + franja "Período a calcular ·
  N.º empleados · Total pago · Total costo · [Calcular nómina]" + gráficas de costo vs pago.
- **Nuevo empleado:** Agregar manualmente · Importar desde Excel · **Agregar desde contrato (IA)**.
  El manual es un **asistente de 4 pasos**: Datos personales → Contrato → Afiliaciones → Datos de pago.
- **Liquidación** por **período** ("Nuevo período"): calcula devengados y deducciones.
- Configuración: Empresa (datos, contabilidad, usuarios, habilitaciones) · **Conceptos (Devengados y
  Deducciones)** · Numeraciones.
- Para Guatemala habría que cambiar los conceptos: IGSS, IRTRA, bono incentivo, aguinaldo, bono 14,
  indemnización.

---

## 11. Compras

- Factura de compra: bodega y **centro de costo** arriba; proveedor (+ Nuevo proveedor), fechas de creación
  y vencimiento; columna **"Concepto"** que acepta **ítems inventariables** (suben existencias) **o cuentas
  de gasto**; agregar retención; traer **órdenes de compra**.
- Botones: Cancelar · **Guardar y agregar pago** · Guardar y crear nueva · Guardar.
- Detalle: KPIs (Valor total · Retenido · Notas débito · Pagado · **Por pagar**), cinta "POR PAGAR" y
  asiento automático (Inventarios al débito / Cuentas por pagar a proveedores al crédito).
- Promueve **"Compras automáticas"**: crear la compra desde el XML de la factura electrónica del proveedor.
  En Guatemala sería leer el XML/DTE de la FEL.

---

## 12. Reportes y configuración

**Reportes** en tarjetas por categoría con contador: Ventas (8) · Administrativos (7) · Financieros (1) ·
Contables (10) · Fiscales (4) · Para trabajar/Excel (3) · Información exógena (8) · **Favoritos**.
Hay buscador de reportes e **Historial de exportables**.
Ventas: generales · por ítem · por cliente · **rentabilidad por ítem** · por vendedor · estado de cuenta por
cliente · por bodega · ventas diarias (Excel). Ejemplo real: vendido 416,000 − costo 183,600 = rentabilidad
232,400 (pastel 50 %, agua 60 %, combo 61 %).

**Configuración** (índice de tarjetas): Empresa (empresa, usuarios, mi perfil, centros de costo, monedas) ·
Facturación (términos de pago, numeraciones, documentos, vendedores, **propinas**) · Plantillas de impresión ·
Impuestos (impuestos, retenciones) · Contabilidad avanzada · **Notificaciones y correos (cobro, plantillas
de correo y WhatsApp)** · Inventario (campos adicionales, variantes) · Integraciones · Historial (correos,
operaciones) · Suscripción.

---

## 13. EVI hoy contra Alegra

**Barra del ERP de EVI hoy** (`src/components/erp/navegacionErp.ts`): 10 entradas planas, sin submenús:
Panel · Vender · Caja · Productos · Inventario · Compras · Clientes · Pendientes · Miembros · Reportes.

Las subpantallas existen, pero **escondidas dentro de cada módulo**:

| Módulo | Subpantallas que hoy no se ven en la barra |
|---|---|
| Compras | `/compras/facturas`, `/compras/pedidos`, `/compras/recibir`, `/compras/por-pagar`, `/compras/proveedores` |
| Productos | `/productos/categorias`, `/productos/combos`, `/productos/etiquetas`, `/productos/listas` |
| Inventario | `/inventario/inicial`, `/inventario/movimiento`, `/inventario/lotes-pendientes` |
| Caja | `/caja/cuentas` |

Problemas que eso causa (lo que describiste como "todo en el mismo sector"):
1. Para llegar a "Por pagar" o a "Proveedores" hay que entrar a Compras y buscar. En Alegra está a un clic.
2. Venta rápida (POS) y administración (compras, reportes, miembros) están al mismo nivel y en la misma barra.
3. No hay buscador global ni botón "+" de crear rápido.
4. Lo que es "dinero que entra" (ventas, fiado, cobros) está repartido entre Vender, Caja y Clientes.

### 13.1 Propuesta de barra lateral para el ERP de EVI

Misma lógica que Alegra (agrupar por dirección del dinero, submenús, máximo ~11 entradas), usando **las
rutas que ya existen**. Las marcadas *(falta)* son pantallas nuevas.

```
Inicio                         /panel
Pendientes  (con contador)     /pendientes          ← equivale a "Bandeja de entrada"
──────────
Vender (abre el modo POS)      /vender              ← botón destacado, no un módulo más
Ventas ▾
   Historial de ventas         (falta: hoy dentro de Caja/Reportes)
   Cotizaciones                (falta)
   Cobros y fiado              /clientes (filtro "con saldo")
   Devoluciones                (falta)
Compras ▾
   Facturas de compra          /compras/facturas
   Pedidos a proveedores       /compras/pedidos
   Recibir mercadería          /compras/recibir
   Por pagar                   /compras/por-pagar
Contactos ▾
   Clientes                    /clientes
   Proveedores                 /compras/proveedores
Inventario ▾
   Productos                   /productos
   Existencias                 /inventario
   Movimientos y ajustes       /inventario/movimiento
   Inventario inicial          /inventario/inicial
   Lotes pendientes            /inventario/lotes-pendientes
   Categorías                  /productos/categorias
   Combos                      /productos/combos
   Listas de precios           /productos/listas
   Etiquetas                   /productos/etiquetas
Caja y bancos ▾
   Turnos de caja              /caja
   Cuentas (efectivo, bancos)  /caja/cuentas
Reportes                       /reportes-erp
Equipo ▾
   Miembros y roles            /miembros
   Nómina                      (futuro, otra "app" como en Alegra)
Configuración                  (falta: hoy repartida)
```

En el **modo Vender** (POS), un riel propio y corto, como el de Alegra POS: Vender · Ventas del turno ·
Cobros · Devoluciones · Clientes · Productos · Cerrar turno · Salir del modo venta.

En **celular** se queda la barra de abajo con 4 (Inicio · Vender · Productos · Más), y "Más" abre esta
misma lista agrupada. Hoy `NavInferiorErp` ya usa `enBarraInferior`; bastaría con que "Más" muestre los grupos.

### 13.2 Ideas para EVI, por prioridad

| # | Idea | Por qué | Esfuerzo |
|---|---|---|---|
| 1 | **Submenús en la barra lateral** (estructura de 13.1) | Es el problema principal; las rutas ya existen | Bajo: cambiar `navegacionErp.ts` para tener `hijos` y que `BarraErp` los despliegue |
| 2 | **Buscador global** con Ctrl+K: datos (productos, clientes, ventas) + acciones ("crear producto") + chips de filtro | Llegar a todo sin conocer el menú | Medio |
| 3 | **Botón "+"** de crear rápido arriba, y "+" al pasar el mouse en cada entrada del submenú | Crear sin abrir listas | Bajo |
| 4 | **Patrón de lista único** (título + descripción + [Más acciones] + [Nuevo] + buscador + filtros con chips + estado en etiqueta + acciones por fila) | Que todas las pantallas se sientan iguales | Medio (componente `CabeceraPantalla` ya existe) |
| 5 | **Franja de KPIs + cinta de estado** en el detalle de venta, compra y cliente (Total · Pagado · Por cobrar) | Se entiende el saldo de un vistazo | Bajo |
| 6 | **Combos que descuentan componentes**; tipo de ítem Producto/Servicio/Combo elegido primero | Ya hay `/productos/combos`; confirmar que descuente existencias | Revisar |
| 7 | **Pago dentro de la venta** (abono parcial al crear) | Ya existe el fiado; unificar en la misma pantalla | Medio |
| 8 | **Cierre de turno** con: base, ventas por método, entradas/salidas, esperado contra real y observaciones; bloquear si hay ventas sin sincronizar | Comparar con `/caja` actual | Revisar |
| 9 | **Inicio que cambia**: pasos de arranque al principio y tablero después, con tarjetas que el dueño elige | Mejor primera impresión | Medio |
| 10 | **Reportes en tarjetas por categoría** con favoritos y KPIs en forma de ecuación | Ordenar `/reportes-erp` | Bajo |
| 11 | **Asistente de IA** con plan visible, respuestas en tabla, preguntas con opciones antes de crear y sugerencias de siguiente paso | Lo más diferenciador de Alegra | Alto |
| 12 | **Nómina como app aparte** (Guatemala: IGSS, IRTRA, bonificación incentivo, aguinaldo, bono 14) | Pediste nómina; Alegra la separa del ERP | Alto |

---

## 14. Limpieza de la cuenta de prueba

Todo lo creado tiene nombres con "Prueba" o datos de eventos. Si se quiere borrar: anular las facturas 1 y 2
y la compra 1 (en su detalle → Más acciones), después borrar los ítems, categorías, bodega, lista y
contactos. Las pruebas de POS y Nómina vencen solas a los 15 días si no se paga.
