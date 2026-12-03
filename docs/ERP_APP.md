# Conversión de la app EVI al ERP

Plan para pasar las pantallas de EVI personal (movimientos, eventos, metas) a las del ERP, sobre la
base nueva de [`supabase/erp/`](../supabase/erp/README.md). Módulos y reglas: [`ERP_ESTUDIO.md`](ERP_ESTUDIO.md).

## Principios

- **Misma arquitectura** (EVI_SPEC §2.1): `services/erp/` habla con Supabase → `hooks/` orquesta →
  `lib/` funciones puras → `components/erp/` solo pinta.
- **Una empresa a la vez:** selector de empresa siempre visible; todo servicio recibe `companyId`.
- **Todo documento por RPC** (`confirm_sale`, `confirm_purchase_receipt`…), con clave de intento
  generada al abrir el formulario. Los errores `CODIGO: detalle` se traducen en `lib/erpErrores.ts`.
- **Visual:** gris, blanco y negro con acentos de marca; movimiento y patrones en [`ERP_DISENO.md`](ERP_DISENO.md).
- **Se reutiliza:** login y registro, `components/ui`, teclado en PC (`useTecladoFisico`,
  `useFocoConFlechas`), `useAsyncData`, `formatCurrency`, fechas de Guatemala.

## Fases

| Fase | Pantallas | Depende de |
|---|---|---|
| **1. Estructura** | Marco del ERP (barra lateral, navegación), selector de empresa, panel de inicio, crear empresa (Dueño), perfil desde `user_profiles` | 01, 13 |
| **2. Catálogo** | ✅ Lista con buscador y filtros, "Nuevo producto" en 4 pasos (por unidad/caja, peso, medicamento, servicio), archivar. **2b:** ✅ ficha del producto, listas de precios (Público, Mayorista…) y escalas por cantidad (16); categorías de dos niveles con sugeridas por giro (17); códigos de barras (del fabricante o internos EV000001) y etiquetas Code 128 en térmica 50 × 25 mm u hoja carta (18). Falta: talla y color, caja surtida | 02, 04, 14, 16, 17, 18 |
| **3. Inventario y compras** | ✅ Existencias por ubicación con costo promedio, valor, bajo mínimo y vencimiento; inventario inicial con costo por presentación (II-000001); ajustes (por conteo o diferencia), mermas y traslados paso a paso con motivo y lote (AJ-, ME-, TR-); inventario en lista o cuadrícula; Kardex por producto con saldo. Falta: proveedores, recepción, factura de proveedor | 03, 06, 11 |
| **4. Punto de venta y caja** | Abrir caja, vender con lector, caja surtida, cobros, cierre a ciegas, cuadre, anulación | 07, 10 |
| **5. Clientes y cobros** | Clientes, crédito, abonos, estado de cuenta, pagos a proveedores | 04, 11 |
| **6. Dueño** | Pendientes del dueño (autorizaciones), límites, miembros, cierre de mes | 01, 11 |
| **7. Reportes** | Ventas del día, Kardex, existencias bajas, por vencer, cuentas por cobrar y pagar | vistas nuevas |
| **8. Limpieza** | Borrar pantallas, servicios y tipos de EVI personal | fases 1-7 |

Las pantallas viejas siguen en el código hasta la fase 8; ya no aparecen en la navegación.

## Para probar con datos reales

Hace falta un **proyecto de Supabase nuevo** con `supabase/erp/01-13` aplicados, y su URL y llave anon
en `.env.local`. Sin eso, la app abre pero no tiene datos (y lo dice en pantalla).
