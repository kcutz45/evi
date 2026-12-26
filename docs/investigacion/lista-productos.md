# Investigación: Listas de productos con presentaciones y existencias por ubicación

**Fecha:** 17 de diciembre de 2026  
**Propósito:** Documentar cómo sistemas POS/ERP públicos y guías de diseño de tablas resuelven (1) listas de productos con varias presentaciones/variantes y precios, y (2) listas de existencias con múltiples bodegas o tiendas, para fundamentar las propuestas de `/productos` y `/inventario` en EVI ERP.  
**Regla seguida:** Solo documentación pública, centros de ayuda y guías oficiales abiertas, sin crear cuentas ni iniciar sesión.

---

## 1. Fuentes públicas consultadas (8 sistemas y guías)

| # | Sistema / Guía | URLs públicas | Productos / Presentaciones y precios | Existencias / Múltiples ubicaciones | En celular (`< 768 px`) | Qué conviene a una abarrotería de Guatemala |
|---|---|---|---|---|---|---|
| 1 | **Shopify Admin + Polaris (`IndexTable`)** | `https://help.shopify.com/en/manual/products/inventory` · `https://help.shopify.com/en/manual/products/inventory/getting-started/viewing-inventory` · `https://shopify.dev/docs/api/app-home/latest/patterns/compositions/index-table` · `https://polaris.shopify.com/` | Fila uniforme por producto; variantes contadas en resumen (`3 variants`) o desplegadas bajo el producto; guion `—` cuando no aplica valor; precios alineados a la derecha. | Matriz con **una columna numérica por ubicación** (*Main Warehouse*, *Retail Store*), más columna *Total*, filtro por ubicación y **scroll horizontal con columna izquierda fija (sticky)** si hay > 3–4 bodegas. | Lista compacta con título, badge de estado y cifras clave apiladas sin etiquetas repetidas en tablas; tap target >= 44 px. | **Mucho:** encabezados únicos en PC, números a la derecha y una columna por ubicación evita leer «DÓNDE / MÍNIMO / COSTO» repetido 50 veces. |
| 2 | **Square for Retail (Item Library)** | `https://squareup.com/help/us/en/article/5183-create-and-manage-items-online` | Ítem padre con rango o precio base y detalle expandible de variaciones (*Regular*, *Caja*, etc.); permite editar o ver SKU por variación. | Existencias y alertas de mínimo configurables **independientemente por ubicación**, o resumen con vista filtrada por sucursal. | Tarjetas compactas con el precio principal a la derecha y detalle secundario bajo el nombre. | **Sí:** la regla de mostrar precio principal/rango en la fila cerrada y abrir las presentaciones solo cuando interesa mantiene las filas parejas. |
| 3 | **Loyverse Back Office (Item List & Variants)** | `https://help.loyverse.com/help/how-use-variants-items` · `https://help.loyverse.com/help/inventory-management` | Fila principal con nombre, categoría, precio (o «Variable» / «Desde Q…») y **suma total de existencias**; las variantes/presentaciones se ven al expandir o entrar al artículo. | Stock, costo y alerta de stock bajo por tienda; filtro superior por tienda específica o «Todas las tiendas». | Vista móvil pensada para cajero/dueño: nombre en 2 líneas, cifra principal visible y resto secundario oculto o colapsable. | **Mucho:** es lo más parecido a una tienda/abarrotería chapina; evita llenar de cuadros la fila de un producto que tiene 4 o 7 presentaciones. |
| 4 | **Odoo Inventory (Stock Report)** | `https://www.odoo.com/documentation/17.0/applications/inventory_and_mrp/inventory/reporting/stock.html` | En la lista general muestra datos clave escaneables; en variantes usa agrupación colapsable bajo la plantilla del producto. | Columnas explícitas: *Producto · Costo unitario · Valor total · A la mano · Disponible · Entrante/Saliente*, con agrupación por almacén cuando hay más de uno. | Se transforma en tarjeta por producto con los totales arriba y etiquetas cortas debajo. | **Sí:** muestra *Costo unitario* y *Valor total* alineados a la derecha en la misma tabla, con encabezados claros sin repetir títulos dentro de cada celda. |
| 5 | **Zoho Inventory (Items & Warehouses)** | `https://www.zoho.com/inventory/help/items/item-management.html` · `https://www.zoho.com/inventory/help/settings/warehouses.html` | Lista limpia con columnas fijas (Nombre/SKU, Stock físico, Punto de reorden, Precio de venta); detalles extra en ficha o columna secundaria. | Reporte *Stock Summary / Inventory Valuation by Warehouse*: columnas separadas por bodega y estado frente al punto de reorden (*Reorder Point*). | Prioriza nombre + stock + punto de reorden; oculta columnas secundarias en celular. | **Sí:** separa claramente la lista de **Catálogo** (precio de venta) de la tabla de **Existencias** (bodegas, mínimo, costo y valor). |
| 6 | **Alegra (Productos, Listas de Precios y Bodegas)** | `https://ayuda.alegra.com/es/como-administrar-bodegas-o-almacenes-en-alegra` · `https://ayuda.alegra.com/es/crea-listas-de-precios-en-alegra` | Muestra precio general (o base) y columna de lista alterna/mayorista cuando aplica, evitando listar 6 precios apilados en la misma celda. | Bodega principal y bodegas adicionales explícitas; exige indicar bodega para descontar o consultar saldos reales por sucursal. | Diseño responsivo que reduce la tabla a ficha simple con acción principal al toque. | **Sí (parcial):** mostrar precio base vs. mayorista sirve en tiendas que venden unidad y fardo/caja, aunque cuando hay 4–7 presentaciones sigue conveniendo expandir. |
| 7 | **Lightspeed Retail (Inventory Item List)** | `https://retail-support.lightspeedhq.com/hc/en-us/articles/229137888-Adding-items` | Diferencia ítems simples, matrices y cajas/paquetes (*box*), con buscador rápido por código de barras y fila de una o dos líneas. | Desglose por tienda en columnas o desplegable rápido por sucursal para no perder contexto al pasar el lector. | En pantallas angostas agrupa atributos secundarios bajo el título del producto. | **Sí:** refuerza mantener **una fila escaneable rápida** para quien busca con lector o teclado sin saltos de altura entre productos de 1 y 7 presentaciones. |
| 8 | **IBM Carbon & Material Design 3 (Data Tables)** | `https://carbondesignsystem.com/components/data-table/usage/` · `https://m3.material.io/` | **Un solo encabezado de tabla**, filas de altura consistente y **Expandable Data Table** cuando un registro tiene sub-ítems (presentaciones). Cifras en `tabular-nums` alineadas a la derecha. | Encabezado fijo arriba, texto explícito junto al indicador visual (nunca solo una barra muda de color) para accesibilidad y lectura rápida. | En ancho angosto pasa de tabla a lista de tarjetas estructuradas sin scroll horizontal forzado. | **Regla clave:** prohíbe en la práctica repetir rótulos en cada fila en PC y garantiza lectura uniforme con `Enter`/`Tab`. |

---

## 2. Problemas detectados en EVI antes del rediseño

1. **Lista de Productos (`/productos`):**
   - `PreciosEnRenglones` apilaba hasta varias presentaciones dentro de cada fila, provocando filas de alturas muy desparejas (1 línea vs. 4 líneas) cuando un producto tiene 4 o 7 presentaciones.
   - Columna `Avisos` (`8rem`) quedaba vacía en la mayoría de productos con precios completos.
   - Cadenas de existencia (`24 Caja + 1 Media Docena + 2 Bolsa`) llegaban con mezcla de mayúsculas inconsistente respecto al catálogo.
   - En celular, cada presentación metida en un recuadro interno hacía tarjetas altas y densas.
2. **Lista de Existencias (`/inventario`):**
   - **No había un solo encabezado de columna en escritorio:** cada fila repetía en gris los 5 rótulos (`DÓNDE`, `MÍNIMO 15`, `COSTO / BOLSA`, `PRECIO / BOLSA`, `VALE`) como mini-formularios repetidos 50 veces.
   - **Total repetido dos veces:** `368 bolsas · 24 Caja + 1 Media Docena + 2 Bolsa` repetía el mismo dato cuando había equivalencia, o mezclaba mayúsculas.
   - **Barra muda:** `BarraExistencia` mostraba una línea sin texto claro que indicara cuánto falta (ej. `Bajo: faltan 12`).
   - En celular, las 4 tarjetas de resumen (`Vale el inventario`, `Con existencia`, `Sin costo`, `Bajos o agotados`) ocupaban demasiado alto vertical antes de llegar a los productos.

---

## 3. Recomendación para EVI

### 3.1 Para Lista de Productos (`/productos`) → **Propuesta A: Compacta expandible**
- **Por qué gana frente a B (subfilas) y C (base + mayorista):**
  - **Altura uniforme y escaneo veloz (Polaris + Loyverse + Carbon):** un producto con 1 presentación y otro con 7 presentaciones ocupan exactamente la misma altura en escritorio (`Producto · Categoría · Existencia · Precio · Avisos`).
  - **Resumen inteligente de precios:** si tiene 1 precio muestra `Q5.00` (`Unidad`); si tiene varios muestra `Desde Q5.00` y `4 precios` (o `3 de 4 con precio` si falta alguno); si no tiene muestra `Sin precio`.
  - **Expansión sin salir de la lista:** un botón accesible (`aria-expanded`) junto al enlace de la ficha abre una subtabla limpia debajo con *Presentación · Factor · Precio · Código* (incluyendo productos de 4 y 7 presentaciones o sin precio/código).
  - **Móvil (`375 px`) limpio:** tarjeta compacta con nombre (máx. 2 líneas), SKU, existencia en una línea, precio resumido a la derecha y botón `>= 44 px` para expandir presentaciones si tiene > 1.

### 3.2 Para Lista de Existencias (`/inventario`) → **Propuesta 1: Tabla con columnas por ubicación**
- **Por qué gana frente a 2 (bodega principal + desplegable):**
  - **Un solo encabezado en escritorio (`lg+`):** `Producto | [Ubicación 1] | [Ubicación 2]… | Total | Estado | Costo | Precio | Vale`. Cero rótulos repetidos fila por fila.
  - **Escala de 1 a 5+ ubicaciones (Shopify Polaris):** cuando hay hasta 3 ubicaciones cabe limpio en ancho completo sin scroll; cuando hay 4 o 5 ubicaciones activa `overflow-x-auto` con la columna `Producto` fija (`sticky left-0`) para comparar bodegas sin aplastar columnas ni romper la página.
  - **Estado del mínimo en texto legible:** reemplaza la barra muda por texto claro (`Agotado`, `Bajo: faltan 12`, `Al día`, `Sin mínimo`) junto con el mínimo (`Mín. 15`).
  - **Montos alineados a la derecha (`tabular`) y sin duplicar presentaciones:** `Total` en unidad base arriba y equivalencia en cajas/fardos en gris sutil solo si aporta presentaciones `factor > 1`.

---

## 4. Registro de capturas de referencia pública

- Captura pública guardada: `docs/capturas/ronda13/referencias/carbon-data-table-expandable.png` (IBM Carbon Design System · Data Table · variante Expandable, `1280×800`, acceso público sin inicio de sesión). Muestra filas uniformes con un único encabezado de tabla y chevron izquierdo para desplegar detalle secundario debajo de la fila.
