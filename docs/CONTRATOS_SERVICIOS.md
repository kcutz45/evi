# Contratos de servicios con cuota mensual — plan

Pedido del dueño (28-dic-2026, por voz): los mismos negocios alquilan parqueos; cada persona paga una cuota al mes,
como un contrato. **Hoy no se cobra mora: se espera.** Nada de esto está programado todavía.

## Qué necesita

- **Contrato:** cliente, servicio (parqueo), espacio o referencia, cuota, día de pago, inicio y fin (opcional).
- **Cuota de cada mes:** se crea sola y queda como saldo del cliente, junto a su crédito y sus abonos.
- **Cobro:** en Caja o desde la ficha del cliente, con comprobante que diga el mes pagado. Permite pagar varios meses.
- **Seguimiento:** quién está al día, quién debe y cuántos meses. Atrasado solo se avisa; el saldo no crece.
- **Terminar o pausar** un contrato sin perder su historial.

## Cómo encaja

- El servicio ya existe como tipo de producto («Servicio»), sin inventario.
- Módulo nuevo «Contratos» y una sección en la ficha del cliente. Necesita SQL nuevo; no cambia la venta.
- La mora queda apagada; si después la quieren, sería una opción por contrato.

## Falta que decida el dueño

1. ¿La cuota se cobra por adelantado o al terminar el mes?
2. Si alguien entra a mitad de mes, ¿paga completo o la parte que falta?
3. ¿Cada parqueo tiene número y solo se alquila a una persona a la vez?
