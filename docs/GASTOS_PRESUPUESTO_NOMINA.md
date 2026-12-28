# Gastos, presupuesto, nómina y notificaciones — plan

Pedido del dueño (28-dic-2026, por voz): registrar gastos operativos (luz, energía, agua, parqueos, salarios),
tener presupuestos, control de nómina y de ingresos, y notificaciones. **Nada de esto está programado todavía.**

## Qué ya existe

- Tablas `expense_categories`, `expenses` y `expense_shares` (`08_operacion.sql`): categoría, monto, fecha, factura,
  foto del comprobante, de qué caja o cuenta salió y si queda por pagar. **Falta** la función que lo guarda con su
  asiento contable, las categorías iniciales y todas las pantallas.
- En Caja ya hay ingreso y egreso de efectivo con motivo, sin categoría.
- En el Dashboard, la campana reúne los avisos; solo se ven con la aplicación abierta.

## Etapas

1. **Gastos.** Registrar: categoría, monto, fecha, de dónde salió el dinero y comprobante. Gastos que se repiten cada mes
   (luz, agua, alquiler): se proponen solos, aparecen en el calendario y se confirman a mano.
2. **Presupuesto.** Un monto por categoría y mes, contra lo gastado: cuánto queda y aviso al acercarse al límite.
3. **Resultado del mes.** Ingresos menos costo de lo vendido menos gastos.
4. **Pendientes y notificaciones.** Pendientes propios con fecha y persona, y avisos: autorización por decidir, factura por
   vencer, visitador del día, presupuesto por agotarse. Primero en la campana; después al teléfono con la aplicación cerrada
   (en iPhone requiere instalarla en la pantalla de inicio; comparte trabajo con la venta sin internet).
5. **Nómina.** Empleados, salario, adelantos y pago del mes con recibo. Los descuentos y prestaciones de ley (IGSS,
   bonificación incentivo, aguinaldo, bono 14) los revisa un contador antes de programarlos.

Cada etapa necesita SQL nuevo. Salarios: solo los ve el Dueño, salvo permiso expreso.

## Falta que decida el dueño

1. ¿Quién puede registrar gastos: solo el Dueño, o también gerentes y cajeros?
2. ¿Los salarios se pagan por mes, por quincena o por día?
