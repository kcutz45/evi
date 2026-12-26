# Panel del ERP — investigación de lo que necesita (23-dic-2026)

Base: lo que pidió el dueño (ronda 16, punto 87c), la muestra de Aty en `/muestra-panel`, la referencia
`docs/capturas/ronda16/referencia-panel.png`, el Panel real (`/panel`, `components/erp/PanelInicio.tsx`) y los datos
de `supabase/erp/43_panel_hoy.sql` (`today_panel`).

Veredicto del dueño sobre la muestra: **le gusta, pero está saturada y hay partes que no se entienden.**

---

## 1. Para qué es el Panel

Es la primera pantalla al entrar. Tiene que contestar, **en 5 segundos y sin leer párrafos**, cinco preguntas:

| # | Pregunta del dueño | Cómo se contesta |
|---|---|---|
| 1 | ¿Cuánto vendí hoy? ¿Voy bien? | Una cifra, más la comparación en palabras contra ayer a esta hora |
| 2 | ¿Qué tengo que hacer hoy? | Lista corta de tareas que llevan a su pantalla |
| 3 | ¿Cuánto dinero tengo? | Total y, debajo, la caja abierta y cada cuenta |
| 4 | ¿Qué entró hoy a la tienda? | Entregas recibidas y su valor |
| 5 | ¿Qué se vende más? | Los 5 primeros productos |

Lo demás (gráfica del mes, categorías, por pagar y por cobrar) es **análisis**: sirve, pero no es lo primero.
La regla para cada bloque: si no contesta una de estas preguntas o no lleva a una acción, sale del Panel por defecto.

---

## 2. Por qué la muestra se siente saturada

Lo que encontré revisando la muestra a 1600, 1280 y 375 px:

**Demasiadas cosas a la vez**
- Son **13 bloques en una sola vista**: Hoy, Recordatorios, Semana, 4 cifras, gráfica, dona y 3 tablas. La
  referencia tiene 9 y ningún panel lateral.
- **Tres columnas** en PC (lo de hoy, la zona principal y la dona o las tablas): el ojo no sabe por dónde empezar.
- **Datos repetidos**:
  - «Dinero disponible» sale como cifra arriba y otra vez como tabla abajo.
  - «Por pagar» sale como cifra y como tarea.
  - Los clientes con plazo vencido salen en «Hoy» y en «Por pagar y cobrar».

**Cosas que no se entienden**
- **Rótulos de programador a la vista**: «existe», «falta», «Dato: existe (today_panel.ventas.dias)», «Propuesta»,
  «87c». Son notas para Claude y el cliente no tiene por qué verlas. Es lo que más confunde.
- **Porcentajes sin sentido claro**:
  - «Por pagar −6 %»: ¿bajó la deuda? ¿contra qué?
  - «Dinero disponible +3 % esta semana»: no hay dato que lo respalde.
  - Un porcentaje solo se entiende si dice contra qué compara.
- **Mini-gráficas sin escala** en las 4 cifras: decoran, pero no dicen nada. La de «Ventas de hoy» encima no
  tiene datos por hora (falta).
- **Dos selectores de fechas que se contradicen**: arriba «Este mes (dic 2026)» y en la gráfica «7 días / 30 días».
  Si arriba elijo «Hoy», la gráfica del mes y la dona ya no tienen sentido.
- **La dona** dice «Q115,100 Total» sin decir de qué periodo. Además los nombres de categoría salen cortados
  («Bebidas y gaseo…», «Abarrotes gener…»).
- **Calendario de la semana**: puntitos de color con una leyenda chiquita (Pedido / Pago). No se sabe qué hay cada
  día sin tocarlo.
- **Recordatorios**: no existen en la base ni en ninguna pantalla. Además el texto sale cortado y se marcan con un
  cuadrito sin decir quién los creó.
- **La cifra negra** de «Ventas de hoy» resalta sin explicar por qué es distinta de las otras.
- En **celular**, antes de ver la primera cifra de ventas hay que pasar por el título, el selector, los botones,
  las pestañas, «Hoy» y los recordatorios: **casi 2 pantallas de desplazamiento**.

---

## 3. Quién lo usa (cada rol ve otro Panel)

`today_panel` ya manda cada parte **solo si el rol tiene el permiso**. El Panel nuevo tiene que respetarlo:
un bloque sin permiso no se pinta, y tampoco se pinta vacío.

| Rol | Lo que le importa | Permisos que lo deciden |
|---|---|---|
| Dueño y gerente | Todo: ventas, dinero, deudas, tareas | todos |
| Cajero | Su turno, cuánto lleva vendido, cobros de fiado | `caja.abrir`, `cobro.registrar` |
| Bodega | Qué llega hoy, qué está atrasado, qué está bajo el mínimo | `compra.recibir`, `compra.pedir` |
| Contador | Por pagar, reportes | `pago.registrar`, `reportes.ver` |

Por eso no conviene un Panel fijo de 13 bloques: el cajero vería la mitad vacía.

---

## 4. Inventario de bloques (qué hay y qué falta)

Prioridad: **V1** = va en el primer Panel real · **Luego** = cuando haya datos · **No** = se quita.

| Bloque | Contesta | Cifra principal y detalle | Datos | Quién lo ve | Prioridad |
|---|---|---|---|---|---|
| **Lo de hoy** (tareas) | #2 | 2 a 5 renglones: turno, pedidos atrasados o que llegan hoy, bajo mínimo, cobros vencidos, pagos de la semana | **Existe** (`today_panel.tareas`, `lib/panelHoy.ts`) | según permiso | **V1** |
| **Ventas de hoy** | #1 | Q de hoy · «Q600 más que ayer a esta hora» · n.º de ventas | **Existe** | `reportes.ver` | **V1** |
| **Dinero disponible** | #3 | Total · caja abierta (efectivo esperado) · cada cuenta | **Falta en el Panel**; existe en `useCuentasDinero` y `useCaja` (`money_accounts`, `cash_sessions`) | dueño o gerente | **V1** |
| **Recibido hoy** | #4 | Q recibido · n.º de entregas · proveedor y valor de cada una | **Falta en el Panel**; existe en `purchase_receipts` (`business_date`, `status='confirmada'`) | `compra.recibir` | **V1** |
| **Lo más vendido** | #5 | 5 productos con unidades y Q **de hoy** | **Existe** (`today_panel.ventas.top`, solo hoy; del mes falta) | `reportes.ver` | **V1** |
| **Ventas del mes** (gráfica) | ¿voy bien este mes? | Q del mes · «8 % más que el mes pasado a esta fecha» · barras por día | **Existe** (`dias[]`, `mes`, `mes_anterior_a_la_fecha`) | `reportes.ver` | **V1** |
| **Por pagar** | ¿a quién le debo? | Total debido · vence esta semana · vencido | Semana y vencidos **existen**; el total de la deuda **falta** en el Panel (existe en `usePorPagar`) | `pago.registrar` | Luego (hoy va como tarea) |
| **Por cobrar** (fiado) | ¿quién me debe? | Total por cobrar · vencido | Lo vencido **existe**; el total **falta** en el Panel (existe en `useClientes`) | `cobro.registrar` | Luego (hoy va como tarea) |
| **Ventas por categoría** (dona) | ¿qué línea vende más? | % y Q por categoría del mes | **Falta**: consulta nueva `sale_lines → products.category_id` | `reportes.ver` | Luego |
| **Últimas ventas** | ¿qué pasó recién? | 5 ventas: hora, cliente, Q | **Falta en el Panel**; existe en el turno de caja | caja | Luego |
| **Semana (pedidos y pagos)** | ¿qué viene? | Días con pedidos que llegan y pagos que vencen | **Falta** como lista por día; los datos existen en pedidos y por pagar | compras o pagos | Luego, como **lista** y no como calendario de puntitos |
| **Recordatorios** | — | — | **No existe nada** (ni tabla ni pantalla) | — | **No** por ahora: es un módulo aparte |
| **Mini-gráficas en cada cifra** | — | — | Solo hay datos por día, no por hora | — | **No** |
| **% en Dinero y en Por pagar** | — | — | Sin base de comparación | — | **No** |

---

## 5. Propuesta: Panel más limpio (6 bloques por defecto)

**PC (≥ 1024 px), dos zonas y no tres:**

```
┌ Panel · Deposito Kandy ──────────────────────────────── [Ajustar] ┐
│ [Ventas de hoy] [Dinero disponible] [Recibido hoy] [Por pagar*]    │  ← 3-4 cifras, sin mini-gráfica
├──────────────────────────────────────┬─────────────────────────────┤
│ Lo de hoy (tareas, 2-5 renglones)    │ Ventas del mes (barras)     │
│                                      │                             │
├──────────────────────────────────────┼─────────────────────────────┤
│ Lo más vendido (5)                   │ Recibido hoy (entregas)     │
└──────────────────────────────────────┴─────────────────────────────┘
```
`*` Por pagar como cifra solo si el rol tiene `pago.registrar`.

**Celular (375 px), una columna en este orden:** cifras en franja deslizable (como `CabeceraPantalla`) →
lo de hoy → ventas del mes → lo más vendido → recibido hoy. **La primera cifra se ve sin desplazarse.**

**Reglas para que se entienda:**
1. **Cero rótulos técnicos**: nada de «existe», «falta», «Dato:» ni números de punto. Lo que no tiene datos no se
   muestra, o se muestra con su estado vacío («Hoy no ha llegado nada»).
2. **Comparaciones en palabras y en quetzales**: «Q600 más que ayer a esta hora». El % va solo de apoyo y
   siempre dice contra qué compara.
3. **Cada bloque dice su periodo en el título**: «Ventas de hoy», «Lo más vendido · hoy».
4. **Sin selector de fechas global en V1**: el Panel es **hoy y este mes**. Para otro rango están Reportes (que ya
   tiene `sales_report` con fechas). Se quita la contradicción entre los dos selectores.
5. **Una sola cifra destacada** (Ventas de hoy) y las demás iguales; o ninguna destacada.
6. **Nombres completos**: si no caben, se ven en dos líneas y no se cortan con «…» las categorías ni los productos.
7. Cada bloque tiene un solo enlace («Ver todo ›») a su pantalla.

**Ajustar panel (V1 sencillo):** mostrar u ocultar cada bloque y subirlo o bajarlo (con teclado), y un botón
«Listo». Lo que la persona elige se **guarda por persona y por empresa**.

---

## 6. Trabajo de datos que hace falta (para Claude)

| Pieza | Qué hacer | SQL | Tamaño |
|---|---|---|---|
| Dinero disponible | Agregar `dinero` a `today_panel`: saldo de cada `money_accounts` no archivada + efectivo esperado del turno abierto; solo dueño o gerente | Sí (`46_panel_v2.sql`, **escrito**) | Mediano |
| Recibido hoy | Agregar `recibido`: `purchase_receipts` confirmadas de hoy, con proveedor, n.º y valor (top 5 + total); permiso `compra.recibir` | Sí (mismo archivo) | Chico |
| Totales por pagar y por cobrar | Agregar `deuda_total` y `fiado_total` a las tareas | Sí (mismo archivo) | Chico |
| Preferencia de bloques | Tabla `panel_preferences` (una fila por persona y empresa; `company_members` tiene una por rol) + `save_panel_preferences`, validada con Zod | Sí | Chico |
| Ventas por categoría | `sale_lines → product_variants → products.category_id`, del mes | Sí | Mediano (Luego) |
| Recordatorios | Tabla, pantalla y permisos nuevos | Sí | Grande (no ahora) |

Todo va por el camino de siempre: SQL → `panelService.ts` → `usePanelHoy` → `lib/panelHoy.ts` (Zod) →
componentes que solo pintan. Antes de tocar `supabase/`, el usuario tiene que dar el visto bueno.

---

## 7. Decisiones que tiene que tomar el dueño

1. ¿Está bien el Panel de **6 bloques** de arriba como inicio, y lo demás (dona, semana, por cobrar) disponible en
   «Ajustar»?
2. ¿Se quita el **selector de fechas** del Panel (hoy y este mes fijos) y los rangos quedan en Reportes?
3. **Recordatorios**: ¿se quitan del Panel hasta hacer el módulo o se hace el módulo ahora?
4. ¿**Lo más vendido** de hoy o del mes? (Hoy los datos lo dan de hoy; el del mes pide un cambio chico en el SQL.)
5. ¿El **cajero** ve el Panel o entra directo a Vender?
