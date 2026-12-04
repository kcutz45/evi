# Progreso del ERP — bitácora para retomar

Para leer al empezar una sesión nueva (después de `/clear`). Dice qué está hecho, cómo se usa cada
pantalla, qué errores ya cometimos para no repetirlos, las líneas de diseño y el paso a paso de lo que falta.

- Empresa de prueba: **Deposito Kandy** (abarrotería, régimen general).
- Rama: `erp/base`. Fases y reglas generales: `docs/ERP_APP.md`. Diseño: `docs/ERP_DISENO.md`.
- SQL: `supabase/erp/` en orden (ver `supabase/erp/README.md`). **Corridos en Supabase: 01 a 30.** El 30 cambió después (bonificaciones en el pedido, índices y anular por lotes): **volver a correr 30 completo** (es re-ejecutable).
- Última actualización: 3 de diciembre de 2026.

---

## 1. Qué está hecho

| Módulo | Pantallas | SQL |
|---|---|---|
| Marco y empresas | Barra lateral, selector de empresa, panel, crear empresa | 01, 13 |
| Catálogo | Productos, nuevo producto en pasos, ficha, listas de precios, categorías, códigos y etiquetas | 14–18 |
| Inventario | Existencias, inventario inicial, ajustes/mermas/traslados, Kardex, lotes pendientes | 03, 11, 19 |
| Compras | Proveedores (con régimen), recibir mercadería, registrar compra en dos columnas, compras registradas con papeles pendientes, anular compra | 06, 11, 20, 21, 27 |
| Cuentas de dinero | `/caja/cuentas`: Cajón y bancos con saldo, agregar cuenta, archivar, movimiento con motivo en ventana emergente | 22, 24 (23 quedó reemplazada) |
| Reporte del contador | `/reportes-erp`: IVA del mes, libro de compras, movimientos, pagos, saldos al cierre, CSV, imprimir, corregir IVA de una factura | 25, 26 |

Pendiente de las fases 4 a 8 de `ERP_APP.md`: punto de venta y caja, clientes y cobros, pendientes del
dueño y cierre de mes, el resto de reportes y la limpieza de EVI personal.

## 2. Cómo se usa cada pantalla nueva

### Compras (`/compras`)
1. **Recibir mercadería**: bodega anota lo que llegó (recepción).
2. **Registrar compra**: se elige la recepción y se anota el papel (factura, recibo o sin documento) con
   el total que dice el papel. Si el proveedor es **régimen general** y es factura, EVI separa el 12 % de
   IVA solo. Sin número todavía → queda `PEND-…` para anotarlo después.
3. **Compras registradas**: arriba avisa «Te faltan N papeles por anotar»; desde ahí se completan.
4. **Anular** (dueño o gerente, botón en cada fila): ventana que pide el motivo y pregunta **qué pasa con
   la mercadería**:
   - *Se queda en bodega* (la compra se registró mal): la entrega vuelve a «Papeles que faltan» con la nota
     «Su compra se anuló el …: registrala de nuevo».
   - *No llegó o se anotó por error*: también se anula la entrega y la mercadería sale del inventario
     (no se puede si ya se vendió o se trasladó parte).
   En los dos casos sus pagos se anulan (el dinero vuelve a su cuenta) y los ajustes de IVA se revierten.
   No se puede si el mes (o el de un pago) está cerrado, si un pago cubrió otras compras o era anticipo,
   si salió de una caja ya cerrada o si tiene notas de crédito.
5. **Anular entrega** (en «Papeles que faltan»): para una entrega que no llegó; ya no pide papel.
6. Pestaña **Anuladas**: las compras anuladas en gris, con motivo, fecha y quién (el nombre solo lo ve el
   Dueño o quien la anuló). Las demás pestañas muestran solo las vigentes.

### Cuentas de dinero (`/caja/cuentas`)
- **Agregar cuenta**: banco (con últimos 4 dígitos) o efectivo, con saldo inicial.
- **Movimiento** (botón en cada tarjeta) abre una ventana solo de esa cuenta, en 4 pasos:
  1. ¿Sale, entra u otro? 2. ¿Por qué? (motivo) 3. ¿Cuánto? (con comas de miles y cómo queda el saldo)
  4. Revisá y confirmá → «Registraste … correctamente» en la misma ventana.
- Motivos: cargos del banco, gasto del negocio (pide nota), retiro del dueño, faltante, aporte del dueño,
  intereses, sobrante, pasar a otra cuenta, saldo al empezar (una sola vez).
- Ningún saldo se corrige «porque sí»: todo cambio lleva motivo y queda en el libro.

### Reporte para el contador (`/reportes-erp`)
- Elegí el mes con ‹ ›. Arriba: **IVA a pagar** (o remanente de crédito), compras y ventas del mes.
- Aviso dorado si faltan papeles de compras, con botón para completarlos.
- **Libro de compras** con totales. Marcas: «Falta papel» (número `PEND-…`) y «Sin IVA».
- **Sin IVA · Corregir** (dueño o gerente): separa el IVA de una factura que se guardó sin él; pide
  motivo, el total no cambia y deja un asiento de ajuste. Solo si el proveedor está como régimen general.
- **Descargar libro de compras** (CSV para Excel) e **Imprimir**.

## 3. Errores que cometimos (no repetir)

| Error | Qué pasó | Regla desde ahora |
|---|---|---|
| Corregir saldo sin motivo (SQL 23) | El contador no sabe qué pasó con el dinero | Todo cambio de dinero lleva motivo (SQL 24) |
| Convertir la ventana de movimiento en una pantalla aparte | Se perdía el contexto de la cuenta y mostraba otras cuentas | Acciones cortas = ventana emergente, centrada en lo que se eligió |
| Montos sin comas | No se distinguía 3000 de 3,000 | Campos de monto usan `escribirMonto` (comas al escribir) |
| Jerarquía débil | El saldo y lo importante se perdían | Una pregunta por paso, el dato clave grande arriba |
| `text-mint-ink` sobre `bg-mint-soft` | Ilegible en modo oscuro (el ink es fijo) | Usar `text-mint-ink dark:text-mint-dark` |
| Usar solo una parte del ancho | Pantallas angostas en PC | El contenido llena la pantalla (`ERP_DISENO.md`) |
| Factura guardada con IVA Q0 | Se perdían Q1,925.86 de crédito | El reporte marca «Sin IVA»; se corrige con SQL 26, nunca editando tablas |
| Tipos viejos en `.next/types` | tsc falla tras borrar una ruta | Borrar la carpeta de esa ruta en `.next/types` |
| Clases de Tailwind inexistentes (`min-w-208`) | No aplican y no dan error | Usar la escala o valores `[52rem]` |

## 4. Líneas de diseño (resumen)

- **Paleta**: violeta `primary`, menta `mint` = dinero/positivo, dorado `gold` = avisos suaves (nunca
  rojo), `fuerte` en vez de negro para botones principales. Solo tokens, nunca hex.
- **Jerarquía**: lo importante grande y arriba (saldo, IVA, total). Una pregunta por paso. Lo ya elegido
  queda como etiquetas para volver.
- **Ventanas emergentes** para acciones cortas, con confirmación y resultado en la misma ventana.
- **Pantallas anchas** en PC (dos columnas cuando ayuda); una columna en celular.
- **Siempre** estado de carga, vacío y error. Errores en la misma ventana, sin perder lo escrito.
- **Textos** en voseo de Guatemala, moneda `Q1,250.00`. Todo usable con teclado.
- **Revisar en modo oscuro**: el usuario trabaja en oscuro.

## 5. Cómo trabajamos

- **Reparto por modelo** (para ahorrar tokens):
  - Haiku: buscar en el código, mapear datos, correr comprobaciones.
  - Sonnet: armar pantallas con un patrón claro; agentes `database-reviewer` y `typescript-reviewer`.
  - Opus: diseño, SQL contable, decisiones e integración final.
- Cada SQL nuevo pasa por `database-reviewer` antes de correrlo.
- Antes de terminar: `npx tsc --noEmit` y `npm run lint` en verde, y probar en el navegador sin guardar
  datos reales.
- El usuario corre los SQL en el SQL Editor de Supabase y prueba en su navegador.

## 6. Lo que falta, paso a paso

### Ahora (cerrar compras y dinero)
1. Probar **Descargar libro de compras** e **Imprimir** con el contador.
2. ~~Anular una compra~~ hecho y probado (SQL 27): se anuló ADASD-351351 pagada; el Cajón subió Q17,974.70,
   el reporte la quitó y la entrega volvió a papeles pendientes.
3. **Notas de crédito de proveedores** y restarlas del IVA en el reporte (hoy es bruto).
4. Aviso si «Saldo al empezar» ya se usó en una cuenta.
5. Mensaje claro en el reporte cuando falla por permisos o falta un SQL (hoy dice «Revisá el internet»).

### Pedidos a proveedores (diseño en `docs/ERP_PEDIDOS.md`)
- ~~A. Días de cada proveedor y calendario~~ hecho (SQL 29, `/compras/pedidos`, «¿Cómo le pedís?» en la
  ficha del proveedor).
- ~~D. Recibir contra el pedido~~ hecho (SQL 30): «Nuevo pedido» (`/compras/pedidos/nuevo`, PE-000001),
  «Por llegar» con atrasados, «Recibir» desde el pedido (`/compras/recibir?pedido=…` trae lo que falta) y
  «Cerrar» con motivo. El estado del pedido lo cambia la base al recibir y al anular entregas.
- ~~C. Mandar el pedido~~ hecho (sin SQL): al guardar un pedido se abre «Pedido guardado: mandalo» con el
  mensaje escrito (se puede cambiar), el WhatsApp del proveedor y «Abrir WhatsApp» (`wa.me`, 502 + 8
  dígitos) o «Copiar». También «Mandar» en cada pedido por llegar; si ya llegó una parte, pide solo lo que
  falta. EVI no envía nada solo. Falta: imprimir o PDF, y guardar en el proveedor el número corregido ahí.
- Sigue: B. Sugerencia de qué pedir (mejor después del punto de venta: necesita ventas).

### Fase 4 — Punto de venta y caja
6. Abrir caja con fondo, vender con lector, cobrar (efectivo, tarjeta, transferencia).
7. Cierre a ciegas y cuadre; faltante/sobrante va a `money_movements`.
8. Anulación de venta con motivo (ya existe `void_sale`).

### Fase 5 — Clientes y cobros
9. Clientes con crédito, abonos y estado de cuenta.
10. Pagos a proveedores desde la pantalla de compras (cuentas por pagar).

### Fase 6 — Dueño
11. Pendientes del dueño (autorizaciones), límites por rol, miembros.
12. **Cierre de mes** (`close_period`): después de cerrar, el reporte de ese mes ya no cambia.

### Fase 7 — Reportes
13. Ventas del día, Kardex, existencias bajas, por vencer, cuentas por cobrar y pagar.
14. Libro de ventas para el contador cuando haya ventas con FEL.

### Fase 8 — Limpieza
15. Borrar pantallas, servicios y tipos de EVI personal.
