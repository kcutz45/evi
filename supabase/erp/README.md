# Base de datos del ERP (EVI 3.0)

Reestructuración completa de la base de datos para pasar de EVI personal a un ERP multiempresa
(abarrotería, granos, calzado y farmacia). El diseño sale de [`docs/ERP_ESTUDIO.md`](../../docs/ERP_ESTUDIO.md).

> ⚠️ **No aplicar al proyecto de Supabase de EVI personal sin respaldo.** Lo recomendado es crear un
> **proyecto nuevo de Supabase** para el ERP: así la app actual sigue funcionando mientras se construye
> la nueva.

## Orden de aplicación

En el SQL Editor de Supabase, un archivo a la vez y en este orden:

| # | Archivo | Qué crea |
|---|---|---|
| 00 | `00_reset_evi_personal.sql` | **Solo si se reutiliza el proyecto viejo.** Borra todas las tablas de EVI personal |
| 01 | `01_base.sql` | Empresas, perfiles, roles, membresías, límites, periodos, numeración, bitácora, autorizaciones, claves de intento |
| 02 | `02_catalogo.sql` | Unidades, categorías, productos (6 tipos), variantes, presentaciones versionadas, códigos de barras, cajas surtidas |
| 03 | `03_inventario.sql` | Ubicaciones, lotes, existencias, Kardex, costos (promedio y PEPS), cajas abiertas, ajustes, conteos |
| 04 | `04_terceros_precios.sql` | Clientes, proveedores, listas de precios con escalas, promociones, cupones |
| 05 | `05_dinero.sql` | Plan de cuentas, cuentas de dinero, libro de partida doble, cajas y turnos, arqueos |
| 06 | `06_compras.sql` | Órdenes, recepciones, facturas de proveedor, notas de crédito, pagos y abonos |
| 07 | `07_ventas.sql` | Ventas con 4 estados, líneas, componentes de caja surtida, venta dividida, recetas, devoluciones |
| 08 | `08_operacion.sql` | Jornadas de granos, liquidación, reglas de venta dividida, entre empresas, gastos, FEL, alertas y destrucción |
| 09 | `09_motor.sql` | Funciones internas: permisos, límites, numeración, idempotencia, autorizaciones, Kardex, libro |
| 10 | `10_rpc_ventas_caja.sql` | RPC: confirmar y anular venta, abrir, cerrar y cuadrar caja, movimientos de efectivo |
| 11 | `11_rpc_compras_inventario.sql` | RPC: recepción, factura de proveedor, pagos y cobros, inventario, autorizaciones, administración |
| 12 | `12_seguridad.sql` | RLS en todas las tablas, permisos por columna, sin DELETE |
| 13 | `13_arranque.sql` | Roles, permisos, unidades, creación de empresa lista para vender |

Después de aplicar:

1. Registrarte en la app con tu correo y, en el SQL Editor, correr
   `select app.set_owner('tu-correo@ejemplo.com');` para quedar como **Dueño**. La app no puede llamar
   esta función: nadie que se registre por su cuenta puede adueñarse del sistema.
2. Ya como Dueño, desde la app (o el SQL Editor con tu sesión), crear las empresas: `select public.create_company('ABA', 'Abarrotería', '<NIT>', 'abarroteria');` y así con
   `granos`, `calzado` y `farmacia`. Cada una nace con ubicaciones, plan de cuentas, cajón, lista "Público",
   consumidor final y los límites del Gerente confirmados.

## Reglas que la base hace cumplir (no la pantalla)

- **Aislamiento:** cada usuario solo ve las empresas donde es miembro (el Dueño ve todas).
- **Nadie borra nada.** Los documentos se anulan; los maestros se archivan.
- **Documentos solo por RPC:** ventas, compras, pagos, existencias, asientos y bitácora no se pueden
  escribir desde el navegador. La app solo escribe datos maestros (productos, clientes, precios…) y
  con permiso de la acción.
- **Existencia nunca negativa** en tienda, bodega o cuarentena.
- **Lote vencido o bloqueado no se vende**; se despacha primero el lote que vence antes.
- **Libro siempre cuadrado:** un asiento con debe ≠ haber no se puede guardar.
- **Reintentos seguros:** la misma clave de intento devuelve el mismo documento; con otro contenido da error.
- **Numeración sin huecos** por empresa y tipo (V-000001, R-000001…).
- **Autorizaciones atadas a un intento y a su contenido:** si el documento cambia, la aprobación no vale;
  quien pide no aprueba; nadie aprueba más allá de su límite.
- **Bajo costo solo con autorización** (o liquidación por vencimiento aprobada por el Dueño).
- **Mes cerrado** no acepta documentos.

Los errores llegan como `CODIGO: detalle` (ej. `EXISTENCIA_INSUFICIENTE: …`) para que la app los traduzca.

## Pruebas

`tests/run.mjs` levanta un Postgres en memoria (PGlite) con lo mínimo de Supabase (`auth.users`,
`auth.uid()`, roles `anon` y `authenticated`), aplica 01-13 y corre **56 pruebas** de ruptura del estudio
(K01, V01, C08, D01, A01, A03, A05, FA02, FA07, LQ04, LQ06, P03, BC06…).

PGlite no es dependencia del proyecto; se instala aparte:

```powershell
mkdir $env:TEMP\evi-pgtest; cd $env:TEMP\evi-pgtest; npm init -y; npm install @electric-sql/pglite@0.3
```

```powershell
node "<repo>\supabase\erp\tests\run.mjs" "<repo>\supabase\erp"
```

Lo que PGlite **no** prueba: dos transacciones a la vez (bloqueos reales), Storage, ni la API de Supabase.
Eso se verifica en un proyecto de Supabase de prueba.

## Qué falta (siguientes fases)

Las tablas ya existen; faltan sus RPC:

- **Venta dividida** abarrotería + granos (dos ventas, dos FEL y la deuda entre empresas).
- **Devoluciones** de clientes y **notas de crédito** de proveedores.
- **Entre empresas** (préstamos de mercadería y dinero) y **gastos** con reparto.
- **Jornadas de granos** (habilitar, cargar camión, liquidar).
- **Conteos físicos** y **cajas abiertas** (venta fraccionada de farmacia).
- **FEL** con CARI (etapa 3) y topes de cantidad de la liquidación.
- **Reportes** (vistas de Kardex, estado de cuenta, ventas por día, pendientes del Dueño).
