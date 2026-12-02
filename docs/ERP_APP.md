# Conversión de la app EVI al ERP

Plan para pasar las pantallas de EVI personal (movimientos, eventos, metas) a las del ERP, sobre la
base nueva de [`supabase/erp/`](../supabase/erp/README.md). Módulos y reglas: [`ERP_ESTUDIO.md`](ERP_ESTUDIO.md).

## Principios

- **Misma arquitectura** (EVI_SPEC §2.1): `services/erp/` habla con Supabase → `hooks/` orquesta →
  `lib/` funciones puras → `components/erp/` solo pinta.
- **Una empresa a la vez:** selector de empresa siempre visible; todo servicio recibe `companyId`.
- **Todo documento por RPC** (`confirm_sale`, `confirm_purchase_receipt`…), con clave de intento
  generada al abrir el formulario. Los errores `CODIGO: detalle` se traducen en `lib/erpErrores.ts`.
- **Visual básico:** gris, blanco y negro. Lo funcional primero.
- **Se reutiliza:** login y registro, `components/ui`, teclado en PC (`useTecladoFisico`,
  `useFocoConFlechas`), `useAsyncData`, `formatCurrency`, fechas de Guatemala.

## Fases

| Fase | Pantallas | Depende de |
|---|---|---|
| **1. Estructura** | Marco del ERP (barra lateral, navegación), selector de empresa, panel de inicio, crear empresa (Dueño), perfil desde `user_profiles` | 01, 13 |
| **2. Catálogo** | Productos (4 tipos), variantes, presentaciones, códigos de barras, precios y listas | 02, 04 |
| **3. Inventario y compras** | Proveedores, recepción, factura de proveedor, inventario inicial, ajustes, mermas, traslados, Kardex | 03, 06, 11 |
| **4. Punto de venta y caja** | Abrir caja, vender con lector, caja surtida, cobros, cierre a ciegas, cuadre, anulación | 07, 10 |
| **5. Clientes y cobros** | Clientes, crédito, abonos, estado de cuenta, pagos a proveedores | 04, 11 |
| **6. Dueño** | Pendientes del dueño (autorizaciones), límites, miembros, cierre de mes | 01, 11 |
| **7. Reportes** | Ventas del día, Kardex, existencias bajas, por vencer, cuentas por cobrar y pagar | vistas nuevas |
| **8. Limpieza** | Borrar pantallas, servicios y tipos de EVI personal | fases 1-7 |

Las pantallas viejas siguen en el código hasta la fase 8; ya no aparecen en la navegación.

## Para probar con datos reales

Hace falta un **proyecto de Supabase nuevo** con `supabase/erp/01-13` aplicados, y su URL y llave anon
en `.env.local`. Sin eso, la app abre pero no tiene datos (y lo dice en pantalla).
