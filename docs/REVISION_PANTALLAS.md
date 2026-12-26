# Revisión de la estructura de las pantallas (24-dic-2026)

Pedido del dueño: revisar cada pantalla para que esté bien estructurada y sea profesional.
Se revisó **leyendo el código**, sin ver cada pantalla con datos reales. Nada de «Propuesto» está aprobado todavía.

## Hecho en esta sesión

| Pantalla | Cambio |
|---|---|
| Ficha del producto | Seis pestañas: Resumen, Precios, Estadísticas, Compras, Movimientos, Variantes y códigos. Interruptor «Disponible para la venta» por presentación. Marco dorado al editar |
| Comprar | Carrito: − / +, subtotal, quitar, precios anteriores y de otros proveedores, y resumen con total. «Ya la tengo / Viene en camino» se elige en el resumen |
| Cuenta del cliente | Cuatro pestañas: Resumen, Compras, Abonos, Datos y crédito. Historial con buscador, gráfica y productos que más lleva |
| Ficha del proveedor | Cinco pestañas: Resumen, Compras, Precios (último precio, cuánto cambió y quién lo da más barato), Por pagar y Datos. Compras y Precios solo para quien compra; Por pagar solo para quien paga |
| Por pagar | Los números de la cabecera parecían botones sin serlo. Corregido «Debés» |
| Pendientes y mensajes de error | Textos que quedaban con voseo o de tú |

## Propuesto, en orden

| # | Pantalla | Problema encontrado | Cambio propuesto | Quién |
|---|---|---|---|---|
| 3 | Menú lateral | Compras y Proveedores suman seis entradas; «Resumen» no dice que contiene Entregas y Pedidos | Renombrar a «Entregas y pedidos»; «Por pagar» queda en un solo lugar; ordenar por frecuencia de uso | Aty |
| 4 | Combos | «Cambiar» solo aparece en pausa; cinco acciones en la misma fila; no hay filtro por estado | Lista con filtro Activos / Pausados, un interruptor y el resto en un menú | Aty |
| 5 | Reportes | Solo Ventas y Contador | Agregar Artículos, Categorías, Clientes y Compras, con el mismo selector de fechas | Claude datos, Aty diseño |
| 6 | Miembros | Una tarjeta por persona sin agrupar; los permisos quedan en una hoja aparte | Agrupar por rol en orden de jerarquía; mostrar qué puede hacer cada uno | Aty |
| 7 | Panel | «Lo de hoy» mezcla tareas y autorizaciones; estas también están en Pendientes | Separar «Por autorizar» de «Tareas» y usar el mismo conteo en el menú | Aty |
| 8 | En ruta | Los filtros repiten los números de la cabecera | Dejar solo los números como filtro; agrupar por día de llegada | Aty |
| 9 | Categorías | Para crear la primera hay que entrar a «Editar» | «Nueva categoría» siempre visible; mostrar cuántos productos tiene cada una | Aty |
| 10 | Guía de inicio | Los mismos cinco pasos para todos | Pasos según el rol (Cajero, Bodeguero, Gerente) | Claude |
| 11 | Compra sin terminar | Si se va la luz o se recarga, el carrito se pierde | Guardar el borrador en el dispositivo | Claude |

## Requieren una decisión del dueño

- **Vender sin internet:** se había descartado (`ERP_PROGRESO.md` §8.4), porque la base valida existencias, límites y
  permisos. Guardar solo el borrador de la venta sí es posible sin cambiar esa decisión.
- **Varios vendedores por proveedor**, con días y precios propios: necesita tablas nuevas.

## Falta comprobar con datos reales

- El interruptor de disponibilidad: que el producto deje de salir en Vender.
- Guardar una compra completa desde el carrito, con «Ya la tengo» y con «Viene en camino».
