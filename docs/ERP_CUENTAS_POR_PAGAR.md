# Cuentas por pagar a proveedores — diseño

Fase 5, punto 11 de `docs/ERP_PROGRESO.md`. Diseño del 7 de diciembre de 2026, con las decisiones del dueño (§5). No hay código todavía.

## 1. Lo que ya existe (no se rehace)

| Pieza | Dónde | Qué hace |
|---|---|---|
| Factura del proveedor = deuda | `supplier_invoices` (06) | `total`, `amount_paid`, `payment_status` (pendiente/parcial/pagada), `due_date` |
| Vencimiento | `confirm_supplier_invoice` (21) | `due_date` = fecha de la factura + `credit_days` del proveedor, si no se manda |
| Pago y reparto | `register_payment` + `app.allocate_payment` (11) | Un pago puede cubrir varias facturas; asiento Caja/Banco contra CxP; boleta repetida → `BOLETA_DUPLICADA` |
| Límite del gerente | `pago_proveedor_monto` (13) | Arriba del límite, `register_payment` pide una autorización `pago_proveedor` |
| Pagar de contado | Registrar compra (`useCompra`, `CamposPago`) | Se paga al anotar el papel |
| Pagar al crédito | Facturas → `HojaPago` (`useFacturas`) | **Una factura a la vez**, completa o en abono |
| Del Cajón solo efectivo | `lib/pagos.ts` (`metodosDe`) | De un banco: transferencia, depósito o cheque |
| Anular | `void_supplier_invoice` (27) | Anula la compra **y** sus pagos; no hay forma de anular solo un pago |
| Reporte del contador | `25_reporte_contador.sql` | Lista los pagos del mes |
| Notas de crédito | `supplier_credit_notes` (06) | La tabla existe; **no hay RPC ni pantalla** |

## 2. Lo que falta o está mal

1. **(ALTO, error de dinero) El pago en efectivo no se liga al turno.** La app no manda `cash_session_id`. Si
   se le paga al del camión con efectivo de la caja mientras hay un turno abierto, el billete sale del cajón
   pero `session_expected` no lo resta: al cerrar, la caja sale **faltante** por lo que se pagó. (El abono de
   un cliente ya lo hace bien: `38` exige turno abierto y lo liga.)
2. **(ALTO) Pago arriba del límite.** La base pide autorización, pero `HojaPago` no la sabe pedir: el gerente
   ve un error y no puede seguir. El fiado ya resuelve esto con Pendientes; hay que hacer lo mismo.
3. **(MEDIO) Solo se paga factura por factura.** El proveedor que cobra cada 15 días trae 4 facturas; hoy son 4
   pagos y 4 boletas, cuando en el banco fue una sola transferencia (y la segunda choca con `BOLETA_DUPLICADA`).
4. **(MEDIO) No hay vista «a quién le debo».** Facturas muestra «deben» y «vencidas» en total, pero no por
   proveedor, ni qué vence esta semana, ni el estado de cuenta de un proveedor.
5. **(MEDIO) No se puede anular un pago equivocado** sin anular la compra entera.
6. **(BAJO, después) Notas de crédito** (devolución, descuento posterior): restan de la deuda y del IVA.

## 3. Propuesta

### Entrega A — base (`39_cuentas_por_pagar.sql`; la confirmación de transferencias pasa a ser el 41; el 40 fija el orden del estado de cuenta)

- **`pay_supplier(p_company, p_key, p_payload)`**: envoltorio de `register_payment`, igual que el abono de clientes:
  - Recibe proveedor, monto, cuenta, método, boleta y, si se quiere, las facturas.
  - Sin facturas, **reparte de la más vieja a la más nueva** por fecha de vencimiento.
  - Si sobra dinero, lo rechaza (`PAGO_MAYOR_A_LA_DEUDA`), porque no guardamos anticipos todavía.
  - En **efectivo de la cuenta de una caja con turno abierto**, liga el pago al turno abierto de quien paga.
    Si la cuenta tiene turno abierto y quien paga no es el del turno, `CAJA_DE_OTRO` (decisión §5.1).
  - Transferencia, depósito y cheque piden boleta o número de cheque.
  - Si pasa el límite, devuelve `NECESITA_PERMISO` y la app pide la autorización en Pendientes (como el fiado).
- **`void_supplier_payment(p_company, p_payment, p_reason)`**: anula un pago con motivo.
  - Devuelve `amount_paid` y `payment_status` a las facturas y hace el asiento contrario.
  - Bloquea si el mes está cerrado o si el turno de caja ya se cerró (`TURNO_CERRADO`).
  - Solo el Dueño de la empresa (`app.require_company_owner`, decisión §5.3).
- **`supplier_payables(p_company)`**: una fila por proveedor con deuda, con estas columnas:
  - total que se debe;
  - vencido;
  - vence en 7 días;
  - por antigüedad (al día, 1–30, 31–60, más de 60 días vencido);
  - la factura más vieja.
- **`supplier_statement(p_company, p_supplier, desde, hasta)`**: estado de cuenta (facturas, pagos y saldo
  corrido), con la misma forma que el de clientes.
- Índice para las facturas abiertas: `supplier_invoices (company_id, supplier_id, due_date)` con
  `where status = 'confirmada' and payment_status <> 'pagada'`.

### Entrega B — pantallas

- **`/compras/por-pagar`** (nueva entrada en Compras, al lado de Facturas):
  - Cabecera `CabeceraPantalla` con «Debés Q…», «Vencido Q…» (dorado) y «Vence esta semana Q…».
  - Lista de proveedores, primero los que tienen deuda vencida. Cada fila muestra cuánto se le debe, lo
    vencido y la factura más vieja, con el botón **Pagar**.
  - Celular: tarjetas; PC: tabla ancha.
- **Estado de cuenta del proveedor** (pestaña en la ficha del proveedor), con facturas abiertas, pagos, saldo,
  **Pagar** e **Imprimir**.
- **Hoja «Pagar a {proveedor}»**, paso a paso (`RielPasos`):
  1. **¿Cuánto le pagás?** Atajos «Todo lo vencido» y «Todo».
  2. **¿De dónde sale?** Cuenta y método; boleta si es banco. Si es la caja con turno abierto, aviso «Sale de
     tu turno: se resta al cuadrar».
  3. **¿Qué facturas cubre?** Ya viene repartido de la más vieja a la más nueva, y se puede cambiar.
  4. **Revisar y pagar**: el monto grande, la cuenta y las facturas que quedan pagadas o en abono.
  - Si pasa el límite: «Pedir permiso al Dueño» y la espera en la misma hoja, como `HojaFiado`.
- **`HojaPago` de Facturas** pasa a usar `pay_supplier`. Así arregla el turno de caja y el permiso, sin
  pantalla nueva.
- **Anular pago**, en el estado de cuenta: pide el motivo y confirma en la misma hoja.

### Entrega C — después

- Notas de crédito del proveedor (devolución o descuento) y restarlas del IVA en el reporte.
- Anticipos a proveedores (pagar antes de que llegue la factura).
- Recordatorio en el panel: «Mañana vence la factura de …».
- Cheques posfechados: se cuentan cuando se cobran, no cuando se entregan.

## 4. Pruebas que tienen que pasar

- Pagar Q100 en efectivo con turno abierto: el cuadre esperado baja Q100.
- Pagar con la cuenta de la caja sin turno abierto: lo bloquea o deja pagar según §5.1.
- Pagar Q500 contra 3 facturas (Q200 vieja, Q200, Q300 nueva): quedan pagada, pagada y abono de Q100.
- Pagar más de la deuda: rechazado.
- La misma boleta dos veces: rechazado.
- El gerente arriba de su límite: `NECESITA_PERMISO`. Después lo aprueba el Dueño y se guarda con la misma clave.
- Anular un pago: la factura vuelve a «pendiente», el asiento suma cero y no se puede si el turno ya cerró.
- El cajero no ve ni usa `/compras/por-pagar` sin `pago.registrar`.

## 5. Decisiones del dueño (7 de diciembre de 2026)

1. **Efectivo durante el turno:** sí se le puede pagar al proveedor con el efectivo del cajón. EVI liga el pago
   al turno abierto y lo resta del efectivo esperado al cuadrar. Si la cuenta de la caja tiene turno abierto y
   quien paga no es el del turno: `CAJA_DE_OTRO`.
2. **Quién paga:** el Dueño y el gerente; el gerente, hasta su límite, y arriba pide permiso en Pendientes. El
   cajero, solo si el Dueño le da «Pagar a proveedor» como permiso extra.
3. **Quién anula un pago:** solo el Dueño de la empresa, con motivo, y no si el turno de caja ya cerró.
4. **Reparto:** automático, de la factura que vence antes a la que vence después, y se puede cambiar antes de
   confirmar.
