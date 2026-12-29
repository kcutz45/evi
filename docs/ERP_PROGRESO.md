# Progreso del ERP — bitácora para retomar

Para leer al empezar una sesión nueva (después de `/clear`). Dice dónde estamos, qué está hecho, cómo se
usa cada pantalla, qué errores ya cometimos para no repetirlos, cómo trabajamos y **cuál es el siguiente paso**.

- Empresa de prueba: **Deposito Kandy** (abarrotería, régimen general). Proveedor de prueba:
  **Distribuidora Prueba** (NIT 12345678, contacto Pablo, teléfono guardado con 9 dígitos: está mal a propósito
  hasta que el usuario lo corrija).
- **Rama de trabajo: `erp/venta-guia-excel`** (ver §0; antes `erp/punto-venta`, que salió de `main` en `646d3a5`). `erp/base` ya se fusionó y no se usa más.
- **Estudio de Alegra (11-dic-2026):** `docs/ALEGRA_ESTUDIO.md` — orden de la barra lateral, buscador, «+»,
  IA, ítems, ventas, POS y nómina, con propuesta de barra con submenús para el ERP (§13.1).
  **Aplicada la barra con submenús (11-dic-2026):** `gruposNavErp.ts` (grupos y ruta activa),
  `EntradaBarraErp.tsx` (enlace o grupo desplegable), `BarraErp.tsx` (un grupo abierto a la vez, el de la
  pantalla actual) y en celular «Más» en `NavInferiorErp.tsx` abre `HojaMasErp.tsx` con el mismo menú.
  `MODULOS` de `navegacionErp.ts` sigue igual para el Panel.
  **Buscador global y «+» (11-dic-2026):** Ctrl K (o el botón Buscar de la barra / la lupa del celular) abre
  `BuscadorErp.tsx`: acciones de crear, pantallas, productos (también por código de barras), clientes y
  proveedores, con filtros y ↑ ↓ Enter. Lógica en `lib/buscadorErp.ts`, datos en `hooks/useBuscadorErp.ts`.
  El «+» de la barra (`MenuCrearErp.tsx`) usa las mismas `ACCIONES_CREAR`; en la barra compacta y en celular
  el buscador vacío muestra «Crear» primero. `/clientes?nuevo=1` y `/compras/proveedores?nuevo=1` abren la
  hoja de nuevo (`useAbrirNuevoDesdeUrl`). Commit `6378cc2`, subido.
  **Qué sirve de Alegra según la lógica de EVI: §8 al final de este archivo.**
- Fases y reglas generales: `docs/ERP_APP.md`. Diseño: `docs/ERP_DISENO.md`. Pedidos: `docs/ERP_PEDIDOS.md`.
  Reglas del código: `AGENTS.md` y `EVI_SPEC.md`.
- SQL: `supabase/erp/` en orden (ver `supabase/erp/README.md`). **Corridos en Supabase: 01 a 31** (el 30, en
  su versión final con bonificaciones; es re-ejecutable).
- Última actualización: 23 de diciembre de 2026 (ver §0, «ÚLTIMO ESTADO»).
- **Cambios recientes (5–6 dic 2026 — rediseño Apple/Vercel, POS dual, Fase 4 Partes D–E y pruebas de estrés):** ver detalle completo en `docs/ERP_CAMBIOS_SESION.md` antes de continuar o revisar la rama `erp/punto-venta`.

---

## 0. Dónde quedamos (leer primero)

### Compras más clara, movimientos de caja y lenguaje de sistema (29-dic-2026)

- **Ticket:** cada producto con sus presentaciones y sabores elegibles; lo que falta completar se lista y lleva al renglón.
- **Sugerencias:** panel lateral de 672 px por bloques. Cada producto dice el motivo, la existencia, el mínimo y cuánto comprar. «Por reponer» incluye lo que está bajo el mínimo; lo agregado sigue visible como «En el ticket».
- **Revisión final:** una tarjeta por dato (recepción, pago, documento; en pedido, entrega, visitador y fecha de pago) y el resumen de la compra a la derecha. En teléfono, tarjetas apiladas y barra fija con total y botón.
- **Compra trabada:** si falla el pago después de guardar la mercadería, la pantalla dice qué quedó registrado, el motivo, y permite reintentar o terminar sin pago. La causa en el caso del dueño no se pudo confirmar.
- **Movimiento de caja:** una sola ventana (`HojaMovimiento`): Ingreso, Egreso o Transferencia, monto, concepto, tipo de gasto y saldo resultante. El tipo de gasto se guarda al inicio de la nota. Más conceptos de ingreso (préstamos, otros ingresos) requieren un SQL nuevo.
- **Textos:** más de 500 textos pasados a lenguaje de sistema.
- **Pruebas:** 375, 1024, 1280 y 1600 px en la empresa de muestra con las escrituras simuladas; no se guardó ninguna compra ni movimiento real.

### Compras, etapa 5: pedido con visitador y lugar en el ticket (28-dic-2026)

- **SQL 63 corrido el 29-dic-2026** y comprobado en la empresa de muestra: guardar a medias, continuar y descartar.
- `63_pedido_visitador.sql` corrido el 29-dic-2026. Sin él, los pedidos siguen como antes: no aparecen «Guardar y seguir después», visitador ni fecha de pago.
- Pedido: `hooks/usePedidoArmado.ts`, `hooks/useAcuerdoPedido.ts`, `lib/pedidoArmado.ts`, `services/erp/pedidoArmadoService.ts`, `compras/comprar/FlujoPedido.tsx` y `RenglonesPedido.tsx`, `compras/pedidos/PedidosArmados.tsx`.
- Pago: la fecha acordada llega a la compra por `plazoInicial` (`lib/facturas.ts`), al recibir o al registrar después.
- Ticket: `lib/tomarDe.ts` escribe «Tomar de Tienda (6 u) y Bodega 2 (19 u)» solo si se vende desde varios lugares.
- La prueba `seguridad.mjs` falla a veces al cargar la muestra de abarrotería (`REQUIERE_AUTORIZACION: credito`): la muestra elige ventas al azar. Falla igual sin el 63; al repetirla pasa.

### Compras, etapa 4: «Cotizar después» (28-dic-2026)

- En Comprar, cada producto del ticket tiene «Cotizar después»: sale del ticket y queda en «Lista del día», con el costo escrito y su proveedor. Si nadie escribió el costo, no se guarda como cotización.
- La lista se ve en los tres tipos de compra, aun sin proveedor elegido. «Agregar» devuelve el producto al ticket; ahí se ve «Cotizado: …», en dorado si otro proveedor dio menor costo.
- Al guardar la compra o el pedido, el producto sale solo de la lista (lo hace la base).
- `62_cotizar_despues.sql` corrido el 28-dic-2026. Piezas: `hooks/useCotizar.ts`, `lib/cotizar.ts`, `services/erp/cotizarService.ts`, `compras/comprar/ListaDelDia.tsx` y `CotizarLinea.tsx`.
- Probado con respuestas simuladas en 375 y 1600 px. **Siguiente (con el sí del dueño):** la etapa 5.

### Vender, fichas, Dashboard e ingreso (28-dic-2026)

- **Publicado en el PR 27 (28-dic-2026):** Vender en pantalla grande, unidades sueltas, fichas, Dashboard y ticket en columnas. **Sigue solo en local:** portada nueva y pedidos (SQL 58, sus pruebas y hooks). Las notas de abajo que dicen «local, sin commit» del 28-dic ya están publicadas.

- Botones de acceso en azul liso (sin degradado) y fondo sin rojo (daba morado); sin mayúsculas espaciadas.
- **Vender:** se quitaron las cantidades sugeridas (+1, +5, +10) al agregar un producto; quedan −, el campo y +. También se quitó «Ver productos» con su lista (`ProductosVista`, `useProductosVista`, `productosVista`, `productosVistaService`): se agrega buscando o escaneando. La ventana del producto ya no sale a media pantalla en iPhone (`useFondoQuieto` solo mide el teclado si se escribe dentro de la ventana) y el total va siempre a la derecha.
- **Dashboard:** todos los widgets cambian de tamaño con dos botones (más pequeño / más grande); en teléfono «grande» solo se ofrece si muestra más (`tamanosDe` en `lib/widgetsPanel.ts`). Al ajustar, «Deshacer» regresa el último cambio y «Cancelar» devuelve tamaños, orden y figuras como estaban, y la barra con «Cancelar» y «Listo» queda fija arriba.
- **Vender, diseño (publicado en el PR 26):** una sola hoja con el cliente en su primer renglón (en PC va junto al cobro), «Cobrar» en azul como único botón lleno, cámara clara y sin íconos de relleno. En el cobro, las formas de pago van en una fila, los billetes en otra y el vuelto sin recuadro.
- **Barra de abajo (teléfono):** se aparta mientras se baja y siempre vuelve al detenerse o llegar al final (`useBajando`).
- **Vender, unidades sueltas:** pregunta «Sumar al pedido» o «Aparte / consumo» (`lib/unidadesSueltas.ts`, `HojaSueltas`). SQL 57 (`57_unidades_sueltas.sql`) **corrido el 28-dic-2026** y probado con la venta de muestra V-000171 (caja + una al pedido + una aparte = Q66.65). Si se vuelve a correr 34, 38 o 54, hay que correrlo otra vez.
- **Vender, ventana de cambio:** se trababa porque Enter no guardaba y el botón se movía al salir del campo; corregido.
- **Fichas:** cliente y proveedor con tarjeta a todo el ancho y pestañas; producto volvió a su columna izquierda con menú vertical. Reglas en `REFERENCIAS_DISENO.md`.
- **Pedidos y «por recaudar»:** en pausa: el SQL 58 está escrito, **sin aplicar** y fuera del repositorio; propuesta en `docs/IMPRESORAS_SIN_INTERNET.md`. «Después» y «Pedido» están **ocultos** en el cobro con `PEDIDOS_ACTIVOS` (`lib/pedidosCliente.ts`): ponerlo en `true` solo después de correr el 58. No publicar pantallas que lo usen antes de correrlo.
- **Portada nueva:** en pausa por decisión del dueño, sin publicar.

### Venta, guía y Excel (28-dic-2026, publicado en el PR 24)

- **Vender** ya no muestra la lista de productos: el dueño la quitó («ocupa pantalla en teléfonos»). «Ver productos» también se quitó el 28-dic-2026.
- **«+» y «−» en Fardos** suman y quitan un fardo completo, aunque se haya armado con unidades sueltas (`piezasDeUna` en `lib/cantidadTicket.ts`). La línea muestra qué es, a cómo, la cantidad y su total.
- **Guía completa** (`guia/MapaGuia.tsx`, `lib/mapaGuia.ts`, `lib/ayudaTemas.ts`): cada módulo con dónde está y cómo se hace, buscador, y «Crear un producto» de primero. Al agregar una pantalla al menú aparece sola; escríbale su línea en `QUE_PANTALLA`.
- **Subir productos desde Excel** (`/productos/importar`): plantilla en `public/assets/plantillas/`, lee .xlsx y .csv sin librería (`lib/excel/`), revisa con las reglas de «Nuevo producto», crea las categorías que falten y reintenta sin duplicar. Hasta 1,000 por archivo. No carga existencias: van en Inventario inicial.
- **`lib/leerTodo.ts`:** Supabase entrega máximo 1,000 filas por consulta; productos e inventario ya se leen completos.
- **«Cuentas de dinero» ahora es «Caja»** en toda la aplicación.
- **Falta decidir:** precio de la unidad sobrante (5 fardos + 1). Hoy: 31 unidades = Q458.50. Con la escala «desde 30 a Q14.67» en Unidad = Q454.67, sin cambiar código.
- **Lápiz en cada producto vendido** (`VentanaCambiar.tsx`): variante, presentación y cantidad con el total antes de guardar.
- **Siguientes grandes:** venta sin internet (`docs/VENTA_SIN_INTERNET.md`), impresoras (`docs/IMPRESORAS_SIN_INTERNET.md`), contratos mensuales (`docs/CONTRATOS_SERVICIOS.md`) y gastos, presupuesto, nómina y notificaciones (`docs/GASTOS_PRESUPUESTO_NOMINA.md`).
- **Prueba de estrés de cantidades (28-dic-2026):** 400 tickets y 15,622 cambios al azar (+, −, escribir, ventana de cambios; con fardos, tarimas y variantes): sin fallas; el cambio más lento tomó 12 ms. Es prueba de cálculo, no de muchas cajas a la vez.
- **Venta en teléfono:** cada producto ocupa un renglón y se toca para abrirlo y modificarlo, uno a la vez (`CabeceraLinea.tsx`); desde tableta va siempre abierto.
- **Calendario, detalle del día:** línea de tiempo con lo que toca hacer; lo primero pendiente en celeste.
- **Dashboard por widgets** (28-dic-2026): cada persona arrastra, cambia tamaño (chico, mediano, grande) y figura, quita o agrega desde «Ajustar»; hay siete reportes de 30 días para agregar. Reglas en `lib/widgetsPanel.ts`, dibujo en `components/erp/panel/widgets/`. El diseño se guarda **en el dispositivo**, por empresa y aparte en teléfono y PC (`useDisenoPanel`); para que viaje entre dispositivos hace falta un SQL nuevo: `save_panel_preferences` descarta tamaños y claves nuevas, y ya no se usa.
- **Carga rápida** (28-dic-2026): `lib/unaVez.ts` junta las consultas iguales que salen al mismo tiempo; `lib/memoria.ts` pinta al instante lo último visto y refresca detrás (vence a las 24 h, con cada publicación y al entrar o salir). En `/panel`, en desarrollo, las consultas pasaron de unos 1.9 s a 0.6 s.
- **Caja y Bancos separados** (28-dic-2026): `/caja/cuentas` es solo efectivo y `/bancos` solo cuentas de banco; comparten `PantallaCuentas`. Un traslado sí puede ir de una a otra.
- **Paleta nueva** (28-dic-2026): ver la regla 1 de `REFERENCIAS_DISENO.md`. El blanco sobre el azul exacto da 3.97:1, debajo de lo recomendado para letra pequeña (4.5): decisión del dueño de usar el código exacto; en botones, letra seminegrita.
- **Notificaciones siempre arriba** (`useNotificaciones`, `components/erp/notificaciones/*`): revisa cada minuto, suena y mueve la campana cuando llega algo; al tocar una se ve de qué se trata y se va a resolverla. Solo con EVI abierto. En teléfono, tema y salir pasaron al menú «+».
- **Días festivos en el calendario del Dashboard** (`lib/festivos.ts`): asuetos de Guatemala calculados para cualquier año, con Semana Santa y el traslado del 30 de junio. Falta la feria de cada municipio (es un dato de cada empresa).
- **Pendientes por hacer en el calendario** (dueño, 28-dic-2026): anotar tareas propias con fecha y persona, y marcarlas como hechas (su ejemplo: «hoy le toca regresar el pedido de tal persona»), junto a pedidos, pagos y vencimientos. **Sin programar**; necesita una tabla nueva (SQL). `/pendientes` hoy es solo para autorizaciones.
- Datos de prueba en la farmacia de muestra: 5 productos «Prueba Excel…» y la categoría «Prueba Excel».

### Clientes ordenados (27-dic-2026, publicado en el PR 23)

- **Ficha del cliente con lateral derecho:** saldo con «Registrar abono» y las secciones Resumen, Crédito, Historial de compras e Historial de abonos. El menú es `ficha/NavFicha.tsx`, el mismo de la ficha del producto.
- **Crédito** (`ficha/CreditoFicha.tsx`) junta las ventas por cobrar, el límite, el plazo y su botón de editar.
- **Crear tipo de precio** sin salir de la hoja del cliente (`CampoTipoPrecio.tsx`).
- **Foto del cliente** (`FotoCliente.tsx`, `fotoClienteService.ts`): cuadro JPG de 512 px en un almacén privado; se ve en la ficha y en la lista. `56_foto_cliente.sql` **ya se corrió** en Supabase (27-dic). Pruebas: `tests/foto_cliente.mjs` (14).
- **Probado en la muestra:** subir, cambiar y quitar la foto, verla en la lista, archivo que no es imagen, enlace sin firma rechazado, y guardar un cliente con «Mayorista». **Sin probar:** la cámara de un teléfono real.

### Venta sencilla (27-dic-2026, publicado en el PR 22)

- **Productos a la vista en Vender** (`ProductosVista.tsx`, `useProductosVista.ts`, `productosVistaService.ts`): primero lo más vendido en 30 días, después por nombre; sin existencia al final. Con productos en el ticket, «Agregar otro producto» abre la misma lista al lateral.
- **El cliente ya no se pregunta al agregar el primer producto.** Se ve en la venta y otra vez al cobrar (`ClienteCobro.tsx`); al elegirlo regresa al cobro con los precios de su lista.
- **NIT:** «Consumidor final (CF) / Ingresar NIT» (`CampoNit.tsx`), en Vender y en Clientes.
- **Guía:** botones de los pasos del mismo ancho.
- **Sin probar:** confirmar una venta, un cliente con otra lista de precios desde el cobro y el tema oscuro.
- El registro con código y el correo propio (Gmail) ya funcionan en producción; lo confirmó el dueño.

### Primera prueba con cliente (27-dic-2026, publicado en el PR 21)

**Hecho y probado en la muestra (Farmacia San Rafael):**
- **Registro con código** (`RevisarCorreo.tsx`, `useConfirmacion.ts`, `confirmacionPendiente.ts`): el contador no se reinicia al recargar. Probado con respuestas de Supabase simuladas.
- **Guía de primero y práctica temporal** (`guia/practica/`): comprar, precio, vender y resultado; nada se guarda.
- **Precios guiados** (`precios/guiado/`, `lib/preciosGuiados.ts`): «Cambiar precio» → un solo precio / más barato por cantidad / según el cliente, con ganancia y ejemplo. No hace falta entrar a «Editar».
- **Venta:** el buscador perdona tildes y errores (`busquedaTolerante.ts`) y avisa si no hay resultados; la ventana muestra los precios por cantidad y el total que cobrará el ticket (`cobroPrevisto.ts`).
- **Compra:** costo editable en el renglón, «Agregar bonificación» visible (empieza en 1), «Pagado completamente / Pago parcial / Crédito» y aviso si la cuenta queda en negativo. «Compra rápida» ahora es «Compra normal».
- **Abrir y cerrar caja:** conteo en tabla (`FilaDenominacion.tsx`); sin efectivo contado, el botón deja de ser el principal.
- Bodegas y tiendas (`/inventario/ubicaciones`), categorías sugeridas con casillas, clic en la lista abre la ficha, ajustes con ícono, costo por caja o por unidad a 4 decimales.

**Sin probar:** la ventana «Abrir caja» en pantalla (se vio «Cerrar caja», que usa el mismo conteo), guardar una compra o una venta reales con estos cambios, un registro real.

**Sigue, en este orden sugerido:**
1. Vender: hecho en `erp/venta-sencilla` (ver arriba).
2. Ficha en edición: ordenar variantes y códigos.
3. Clientes: hecho en `erp/clientes-ordenados` (ver arriba).
4. Miembros: activar y desactivar, PIN nuevo, roles explicados, permisos por módulo, gerente con accesos limitados, cuenta máster + PIN + bloqueo arriba.
5. Compras y pedidos: número de factura en la lista, cómo recibir, quitar la duplicidad Pedidos / En ruta, proveedor con lateral derecho.
6. Caja y dinero: lateral con cobro, abono, ingreso, egreso, retiro y gastos; guiar la creación y el control de cuentas de banco; ampliar movimientos.
7. Panel editable: mover y cambiar el tamaño de las tarjetas; calendario más pequeño.
8. Combos más claros; varios puntos de venta (pide SQL: `cash_session_summary` toma solo la primera caja); Formato de datos en una sola pantalla (aclarar con el dueño).

### Correo de registro (27-dic-2026, rama `erp/registro-correo`)

- El enlace del correo vuelve al sitio desde donde se registró (`enlaceDeCorreo` en `lib/routes.ts`); antes no se enviaba y Supabase usaba Site URL (localhost).
- `/registro` → «Revise su correo» (`RevisarCorreo.tsx`, reenviar cada 60 s) → `/auth/confirm` → `/cuenta-confirmada` → Ingresar. Enlace vencido: la misma ruta permite pedir otro. Ingresar sin confirmar también lleva a «Revise su correo».
- Si el correo ya tiene cuenta confirmada, Supabase responde bien pero no envía nada: se detecta por `identities` vacío.
- **Falta en Supabase (dueño):** Site URL y Redirect URLs, plantilla `docs/correos/confirmar-cuenta.html` y **SMTP propio** (el de prueba solo envía a miembros del proyecto). Ver `docs/VERCEL.md` §4.
- **Falta probar:** un registro real de punta a punta; se probó con las respuestas de Supabase simuladas.

### Barras, cámara, ficha y rubros (27-dic-2026, rama `erp/barras-camara-ficha`)

- **Publicado** (PR 18 y 19, merge `98f0e4f`). El dueño probó la cámara en su iPhone: lee bien.
- **Barra flotante** (`NavInferiorErp.tsx`, `HojaMasErp.tsx`): píldora y «+» que se extiende. Se esconde con un botón; en Vender y en los asistentes (`CON_BARRA_PROPIA` en `useBarraCompacta.ts`) empieza escondida y queda una pestaña para abrirla.
- **Barra lateral en PC** (`BarraErp.tsx`): se achica o se esconde del todo. Achicada, cada módulo abre sus pantallas en un panel aparte (`PanelGrupoErp.tsx`).
- **Cámara en Vender** (`HojaCamara.tsx`, `useCamaraCodigos.ts`, `lectorCodigos.ts`): en Android usa el lector del navegador; en iPhone y PC, `@zxing/browser` (`lectorZxing.ts`, se descarga al abrir la cámara). Pide dos lecturas iguales antes de aceptar. Necesita https.
- **Ficha del producto** (`FichaProducto.tsx`): secciones al lateral con ícono y ficha técnica (`DatosTecnicos.tsx`). «Disponible para la venta» y la categoría se cambian solo dentro de «Editar».
- **Nuevo producto:** formas de venta habituales del rubro y las demás tras un botón (`FormasVenta.tsx`), ayuda que se despliega (`ui/Ayuda.tsx`), categorías sugeridas y ejemplos en gris según el rubro (`lib/ejemplosRubro.ts`).
- Sin SQL nuevo. Rubros actuales: abarrotería, granos, calzado, farmacia y otro; agregar más (mayoreo, consumo diario) pide un SQL.

### Estado al cerrar el chat (27-dic-2026)

- **Publicado** en https://evi-murex.vercel.app hasta el PR 17 (commit `5442237`, merge `0bb5174`): portada nueva, arreglos de iPhone y app sin gatita. No hay SQL pendiente de esa entrega. Las notas de abajo que dicen «SIN commit» hasta el 26-dic ya están publicadas.
- **Solo en esta computadora, sin commit:** `CLAUDE.md` (ya sin la gatita), `docs/CAMBIOS_PRUEBA_CLIENTE.md`, `src/app/(erp)/muestra-panel/`, `MuestraCompraRapida.tsx` y `MuestraEnRutaSeguimiento.tsx`. Salvo `CLAUDE.md`, son de otro chat o de Aty: preguntar antes de subirlos o borrarlos.
- **Falta probar:** pantallas internas con una sesión iniciada; `/vender` y el cobro en un iPhone real.
- **Falta confirmar con el dueño:** en Supabase, Site URL `https://evi-murex.vercel.app` y Redirect `https://evi-murex.vercel.app/**`; si el registro queda abierto; que el repositorio sea privado.
- **Next.js 16:** está en otra copia, rama `claude/brave-kowalevski-a85e3f`, sin commit y sin probar con sesión. Pide Node 20.9 o más y `npm install`. No unir sin orden del dueño.
- **Al revisar la portada:** probar también ventanas anchas y bajas (1917×915, 1366×680); ahí la gatita tapaba un botón y no se vio a 1440×900.
- **Para publicar:** commit en `erp/punto-venta`, PR nuevo a `main`, esperar comprobaciones y unir con merge commit, solo si el dueño lo pide.

### Etapa 1 «Destrabar la venta» (27-dic-2026) — SQL 54 corrido el 27-dic-2026

- Pedido: `docs/CAMBIOS_PRUEBA_CLIENTE.md`. **SQL 54 y la app nueva se publican juntos**: con uno solo, la venta de blísteres + unidades con escala o a un cliente Mayorista falla.
- **Escala:** la presentación de 1 cuenta todas las unidades del producto (3 blísteres + 5 u = 35). Regla repetida en `enEscala` (`lib/lineasMadre.ts`) y `app.sale_scale_qty`: cambiar las dos.
- **Tipo de precio por cliente:** en crear o editar cliente (Dueño y Gerente). `confirm_sale` ya no acepta otra lista que la del cliente (`LISTA_NO_AUTORIZADA`). Al cambiar de cliente, el ticket se vuelve a preciar (`useClienteDeVenta`).
- **Cantidad escrita** en el ticket (`CampoCantidad`, `lib/cantidadTicket.ts`).
- **Vender desde Bodega:** «¿Desde dónde vende?» en Inventario (`DondeVende`).
- **Comprobante agrupado** por producto al cobrar y al reimprimir (`lib/ticketAgrupado.ts`).
- Probado: SQL en PGlite (todas las pruebas), cuentas del ticket y piezas con datos de ejemplo a 1600 y 375 px. **Falta:** probar con sesión y la base real.
- **No hecho:** cambiar el precio al vender (1B, pide autorización), aviso «Hay 24 en Bodega» y trasladar desde Vender.

### Imágenes de productos, sin gatita (27-dic-2026)

- **El dueño pidió quitar la gatita de toda la app**: portada, acceso, bienvenida, despedida, estados vacíos y mascota flotante. No volver a ponerla.
- La bienvenida y la despedida usan el logo (`auth/PantallaSaludo.tsx`). Los vacíos volvieron a su ícono.
- `components/landing/Recurso.tsx` es la única forma de poner los PNG de productos.
- Se quitaron el borde y los puntos blancos de los 15 PNG. Los originales están en `docs/referencias/originales/` (solo local, fuera de git).
- Los PNG de la gatita siguen en `public/assets/mascota/`, sin uso.

> **26-dic-2026 — Pendiente prioritario en móvil (iOS Safari):** el dueño reportó con grabación de pantalla (`ScreenRecording_12-26-2026_16-49-26_1.mov`) que en iPhone / Safari la app aplica auto-zoom y mueve toda la pantalla al interactuar con campos y hojas, sobre todo al vender en `/vender` (campos con `font-size < 16px`, `autoFocus` sin `tieneMouse()`, hojas `fixed inset-0` / `dvh` sin ajuste a `visualViewport` ni bloqueo del fondo, y `touch-action`). Diagnóstico en `docs/ERRORES_MOVIL_SAFARI.md` y lista ejecutable para Claude en `docs/CLAUDE_TAREAS_MOVIL.md`.

> **26-dic-2026 — Paleta Cielo, jerarquía y menú (Claude, SIN commit):**
> - SQL 49, 50, 51 y 52 (`52_guardar_presentacion.sql`): corridos en Supabase por el dueño el 26-dic-2026.
> - Azul y celeste en vez de violeta (`tokens.ts`, `globals.css`); el celeste vivo `cielo` es solo para gráficas.
> - Fichas de producto, proveedor y cliente con `ficha/CabeceraFicha.tsx`. En la ficha del producto se agregan y corrigen presentaciones.
> - Menú: sin Pendientes; «Ventas» abre `/ventas` (el reporte); «Productos» reúne lista, combos, listas de precios, categorías y etiquetas.
> - Dashboard: los avisos pasaron a `panel/CampanaAvisos.tsx` (por prioridad, `lib/avisosPanel.ts`) y la caja se ve como estado.
> - Reportes: se escribe qué reporte se necesita (`BuscadorReportes`, `lib/buscadorReportes.ts`); entiende hoy, ayer y meses solo para ventas.
> - Compra y pedido: varias presentaciones del mismo producto (`GrupoCarrito`, `lib/carritoCompra.ts`).
> - Nuevo combo: dos bloques, nombre opcional y vista previa. Un combo tiene el mismo precio en todas las listas.
> - Falta probar con la cuenta real.

> **26-dic-2026 — Unidad en ventas y recorrido guiado (Claude, SIN commit):** las líneas de venta y los tickets dicen «3 u de Jabón», «3 libras de Frijol negro», «3 cajas de Aceite» (`lib/textoVenta.ts`; pieza suelta = «u», medidas por su nombre). La guía ahora es un recorrido sobre las pantallas reales (`components/erp/recorrido/`, paradas en `lib/recorrido.ts`): se abre solo la primera vez en Panel o Guía, respeta el rol y se repite desde `/guia`, que ahora ven todos los roles. `PasoEnPantalla` muestra el paso pendiente en su pantalla.
>
> **26-dic-2026 — Texto de existencia (Claude, SIN commit):** al dueño no le gusta «3 cajas x12 + 3 botellas». Ahora: total en la unidad chica («39 botellas») y debajo «3 cajas y 3 botellas» (`textoExistencia` en `lib/inventario.ts`). «Caja x12» se muestra «Caja de 12» (`nombrePresentable` en `lib/catalogo.ts`); el dato guardado no cambia.
>
> **26-dic-2026 — Cuentas y sesión (Claude, SIN commit):** reporte del dueño: al salir solo ofrecía la cuenta de prueba.
> - Las cuentas de correo también se recuerdan (`cuentasDispositivo.ts`; `EntrarConContrasena`, `MarcoCuenta`). Nunca se guarda la contraseña.
> - La empresa activa se guarda por usuario (`useEmpresaActiva(userId)`, llave `evi-empresa-por-usuario`); sin elección previa abre una propia.
> - Cerrar sesión es solo en ese navegador (`scope: 'local'`); antes la cerraba en todos los dispositivos de la persona.
> - Animaciones al entrar: aro en la cuenta, círculo en `BotonAcceso` (también registro y recuperación) y `EntradaExitosa` mientras abre el sistema.
> - Falta probar con cuentas reales.
>
> **24-dic-2026 — Ficha del proveedor (Claude, SIN commit):**
> - `/compras/proveedores/[id]` (`components/erp/compras/proveedor/`): Resumen, Compras, Precios, Por pagar y Datos. `/compras/por-pagar/[id]` redirige a `?ver=por-pagar`.
> - Cliente y proveedor comparten `ficha/HistorialCompras`, `ListaHistorial`, `ProductosPrincipales`, `TarjetaDatos`, `types/historialCompras.ts` y `lib/historialCompras.ts`.
> - Costos con IVA si el proveedor da factura. Compras y Precios solo para quien puede comprar.
> - Probada con datos ficticios (la sesión había vencido). **Falta verla con la tienda de muestra** e imprimir el estado de cuenta.
>
> **24-dic-2026 — Registro propio, guía de inicio, módulos y textos formales (Claude, SIN commit):**
> - **`48_registro.sql` ya corrido en Supabase (24-dic).** Vista la guía con datos reales. Falta probar un registro completo de cliente y la entrada de un gerente real.
> - Registro en 2 pasos: `/registro` y luego `RegistrarEmpresa` (nombre y giro) → `/guia`. `useEmpresas.esDueno` incluye al Dueño de la empresa; `esDuenoGeneral` es quien ve todas (`/gerentes`).
> - `/guia`: pasos con avance real y mapa de módulos sacado de `gruposNavErp.ts`. `AvisoGuia` en el Panel hasta completarla. Clientes ya es módulo aparte de Ventas.
> - Acceso rediseñado (gradiente, ondas, mascota) y PIN que entra solo. Textos de toda la app en usted.
> - **Ronda 19 de Aty (Compras) revisada y corregida (24-dic):** cambiar entre «Ya lo tengo» y «Va en camino» conserva los productos (`useLineasHeredadas`); Confirmar vuelve a decir qué costos revisar y si hoy ya se recibió de ese proveedor (`AvisosConfirmar`); «Llegó todo» deja pasar a Armar; tras un guardado a medias no permite agregar productos; el Bodeguero vuelve a poder pedir y recibir desde Compras; fechas en hora de Guatemala.
> - Vista sin guardar nada: falta una compra real de punta a punta, el reintento tras fallar el pago, el rol Bodeguero y enviar el ticket.
> - Sin uso desde la ronda 19: `AsistenteRecepcion`, `AsistentePedido` y sus pasos (borrar cuando se confirme el flujo nuevo).
>
> **26-dic-2026 — Rediseño con las referencias del dueño (Claude, SIN commit):**
>
> - **Ya corridos (26-dic):** también `50_visitadores.sql` y `51_quitar_presentacion.sql`. Con ellos: varios visitadores en la
>   ficha del proveedor (Resumen) y eliminar presentaciones en la ficha del producto (Editar → Precios), con columna Contenido.
> - **Ya corrido (26-dic):** `49_reporte_negocio.sql` (solo lectura). Sin él, Reportes → «Análisis del negocio» avisa
>   que falta la actualización; lo demás funciona. Prueba: `tests/reportes.mjs`.
> - **Hecho:** Dashboard, lista y ficha de productos, clientes y su ficha, Comprar (compra rápida o pedido, buscador de
>   proveedor, sugerencias, compra pendiente en este navegador, panel animado al guardar, dónde y quién recibe), Resumen de
>   compras (`compras/inicio/TableroCompras.tsx`), En ruta con detalle, ficha del proveedor, Reportes, proveedor y producto
>   nuevos en panel lateral. `/compras/pedidos/nuevo` lleva a Comprar.
> - **Estilo único:** `--c-fuerte` es violeta; `CabeceraPantalla`, `FranjaNumeros`, `Pestanas` y las tarjetas cambian todas
>   las pantallas a la vez. Referencias y reglas: `docs/REFERENCIAS_DISENO.md`.
> - **Visto solo con datos ficticios** (el navegador de Claude no tenía sesión): falta recorrerlo con una cuenta real,
>   sobre todo guardar una compra, un pedido y una recepción.
> - **Ya no se usan** (sin borrar): `compras/ListaCompras.tsx`, `compras/inicio/PanelCompras.tsx`,
>   `compras/proveedor/DatosProveedor.tsx`, `clientes/ficha/DatosClienteFicha.tsx`.
> - **Falta decidir o hacer:** calendario, guía por pantalla, fotos de productos,
>   agrupar Ventas en el menú, quitar o no «Pendientes».

> **24-dic-2026 — Gerentes, inicio de sesión nuevo, muestras y Vercel (Claude, SIN commit):**
>
> - **SQL ya corridos en Supabase (24-dic):** `47_gerentes.sql`, `muestras/farmacia.sql`, `muestras/abarroteria.sql`. Vistos con datos reales: Gerentes, aviso de teléfono sin cuenta y las dos empresas de muestra. Falta probar entrar con un gerente real.
> - **Decisión:** una sola base para todas las empresas, separadas por RLS (no una base por gerente). El dueño general ve
>   todas; cada gerente, solo la suya.
> - **`/gerentes`** (solo dueño general): empresas con sus gerentes, crear con teléfono y PIN, cambiar PIN, suspender y
>   reactivar, última entrada. **`/miembros`** ahora también abre para el Gerente; `editable` (lo decide la base) dice a
>   quién puede cambiar.
> - **Inicio de sesión:** `useEntrar` dice qué campo falló (pregunta a la base solo después de un rechazo; sin el SQL 47
>   sale el mensaje general). Dispositivo conocido → solo el PIN (`useCuentasDispositivo`: nombre y teléfono en
>   localStorage, nunca el PIN; hasta 5 personas). Quien solo es cajero o vendedor va a Vender; los demás, al Panel.
> - **Vercel:** pasos en `docs/VERCEL.md`. Falta que el dueño lo monte y ponga sus llaves.
> - La ronda 19 de Aty sigue en curso en la misma carpeta, sin revisar.

> **ÚLTIMO ESTADO (23-dic-2026, antes del `/clear`) — leer esto primero.**
>
> - **Git:** rama `erp/punto-venta`, PR #11 (https://github.com/kcutz45/evi/pull/11) abierto hacia `main`. Último
>   commit `331756c` (subido). Árbol limpio. Commits de esta etapa: `8ebf935`/`c29f8a1` ronda 14 de Aty,
>   `52d0d72` ficha del producto, `422c765` compra al instante fase 1, `b120a25` ronda 15 (Compras compactas),
>   `331756c` menú por módulos + ronda 16 escrita.
> - **Meta del dueño:** dejarlo presentable **hoy/ya** para que **el cliente** lo revise. Lo que pide en todo:
>   menos texto, que lo entienda alguien sin conocimiento de sistemas, compacto (sobre todo en celular), acciones
>   arriba como en «Compras registradas», cifras alineadas, animaciones sutiles.
> - **Menú nuevo (`components/erp/gruposNavErp.ts`, 23-dic):** Panel · Pendientes · Vender · **Ventas** (Clientes y
>   fiado, Combos, Listas de precios) · **Compras** (Resumen, Nueva compra, Pedidos a proveedores, En ruta, Recibir
>   mercadería, Recomendación) · **Proveedores** (Lista de proveedores, Compras registradas, Por pagar) ·
>   **Inventario** (Productos, Existencias, Movimientos, Inventario inicial, Lotes, Categorías, Etiquetas) · Caja y
>   bancos · Reportes · Miembros. Salieron «Pagos a proveedores» y «Contactos». Las rutas NO cambiaron.
>   El dueño corrigió: Compras y Proveedores son módulos **separados** (no juntarlos). **No visto en pantalla** (el
>   navegador del panel quedó sin sesión; Claude no escribe contraseñas).
> - **Ronda 16 de Aty: REVISADA por Claude (23-dic), sin commit.** Lint y tsc en verde; visto a 375 y 1280.
>   Claude corrigió: migas «Proveedores» de Compras registradas/Por pagar (y su esqueleto) ahora llevan a
>   `/compras/proveedores` (antes iban a Compras); `TarjetaCliente` ya no deja `<dt>/<dd>` fuera de un `<dl>`;
>   `CifraTabla` anuncia el monto con texto `sr-only` (no `aria-label` en un `span`). `/muestra-panel` **sigue**
>   (bloqueada en producción) hasta que el dueño elija; sus piezas están en `components/erp/panel/` y
>   `lib/panelGadgets.ts`. Contadores de la barra lateral: prop lista, sin datos todavía.
> - **Ronda 19 de Aty ESCRITA (23-dic)** (`ANTIGRAVITY_TAREAS.md`, puntos 98–104; informe en §26): el dueño dice
>   que Compras se volvió compleja. Pedir/comprar en 2 pasos (Armar → Confirmar, con cuándo/dónde/pago ya puestos),
>   una sola entrada «Comprar» («Ya lo tengo» / «Va en camino»), «Llegó todo» en un toque desde En ruta con «¿Ya le
>   pagaste?», menú Compras de 3 entradas, y ticket del pedido en imagen. **Punto 98 HECHO por Claude (23-dic), sin
>   commit**: `lib/pasosCompra.ts` (`PASOS_ARMAR_CONFIRMAR`, `PASOS_LLEGO_TODO`, `esPasoFinal`), `forma.final` en
>   `useRecepcion` y `usePedidoNuevo` (`PASOS_PEDIDO_CORTO`), ubicación sugerida = la de la última recepción
>   (`ultimaUbicacionRecepcion`, probado: Tienda), `useRecibirYPagar` (Bodeguero solo recibe), `useCompartirTicket` +
>   `lib/imagenSvg.ts` (SVG → PNG, compartir o bajar; **sin probar en pantalla**, no hay ticket todavía). La tabla
>   para Aty está en el punto 98 de `ANTIGRAVITY_TAREAS.md`. Las pantallas de hoy siguen con los pasos largos.
> - **Ronda 18 de Aty: REVISADA por Claude (23-dic), commit `2ce7975`, subido.** «Se te está acabando» en el paso Productos de
>   Nueva compra y Nuevo pedido (`components/erp/compras/sugerencias/`), aviso de agotados en Revisar; Recibir
>   mercadería no lo tiene. Lint y tsc en verde; probado en Nuevo pedido con Distribuidora Prueba (4 sugerencias,
>   «Agregar» las pasa a la lista) a 1280 y 375. Claude: `useItemsRecomendados` para no volver a cargar inventario y
>   proveedores; la fila muestra el total de la línea (2 fardos → Q176, no Q88); `useEsMovil` arranca en false.
>   **Datos de prueba corridos en Supabase** (`pruebas/sugerencias_preparar.sql`): falta correr
>   `sugerencias_deshacer.sql` cuando el dueño termine de probar. Sin ver: «Agotado» de un proveedor y «Ver más».
> - **Ronda 18 de Aty ESCRITA (23-dic)** (`ANTIGRAVITY_TAREAS.md`, puntos 94–97; informe en §25): sugerencias
>   «Se te está acabando» dentro del paso Productos de Nueva compra y Nuevo pedido, según el proveedor elegido.
>   Claude dejó los datos: `hooks/useSugerenciasProveedor.ts` (filtra la recomendación por `ultimoProveedorId`,
>   agotados primero, sin los ya puestos; `agregar()` pone la cantidad sugerida) y exportó `lineasSugeridas` de
>   `useSugeridosAlLlegar`. Al revisar: ver que no duplique cargas (el hook vuelve a pedir inventario y
>   proveedores), y con el dueño decidir si se quita «Recomendación de compras».
> - **Ronda 17 de Aty: REVISADA por Claude (23-dic), commit `501c94c`, subido.** Panel real de 6 bloques en `PanelInicio.tsx` +
>   `components/erp/panel/` (Cifras, Lo de hoy, Ventas del mes, Lo más vendido, Recibido hoy, Dinero), sin «Ir a».
>   Lint y tsc en verde; visto a 375 y 1280 con datos reales. Claude: título sin cortar en celular, «Sin ventas
>   ayer a esta hora» (sin «en»), y **«Ajustar» guardado** en `app/(erp)/panel/page.tsx` con
>   `useGuardarPreferenciaPanel` (probado: ocultar → recargar → sigue oculto; dejado como estaba).
>   SQL 46 corrido y conectado (commit `8557287`). **`/muestra-panel` sigue** porque guarda las propuestas de
>   En ruta (seguimiento de llamadas) y Compra rápida, que el dueño aún no decide.
> - **Lo que pedía la ronda 16** (`docs/ANTIGRAVITY_TAREAS.md`, puntos 86–88; informe en §23 de
>   `ERP_CAMBIOS_SESION.md`; referencias del dueño en `docs/capturas/ronda16/`):
>   86 cifras de `CabeceraPantalla` compactas en celular · 87 revisar TODAS las pantallas (la que está bien se queda)
>   · 87b menú del celular tipo píldora flotante + «Más» (`referencia-menu-movil.webp`) · 87c Panel nuevo con
>   gadgets ajustables, columna izquierda chica (hoy, recordatorios, calendario), 4 cifras + gráfica + dona por
>   categoría + tablas (`referencia-panel.png`), en muestra `/muestra-panel` · 87d barra lateral (activa en píldora,
>   grupos con flecha y línea guía, contadores, quién trabaja al pie) · 87e `CifraTabla` («Q» a la izquierda, cifra a
>   la derecha, usa `formatCifra`) en todas las tablas · 87f menos texto, En ruta como tablero de seguimiento
>   (fecha esperada, atrasado, botón Llamar), compra al instante en una pantalla (propuesta), animaciones
>   150–300 ms con `motion-reduce` e iconos con micro-animación, horarios con interruptores (solo referencia),
>   celular compacto y **prueba de estrés** de todas las pantallas.
> - **Al revisar la ronda 16 (Claude):** leer §23; borrar `/muestra-panel` y cualquier muestra temporal; conectar
>   sus «Pendientes para Claude». Ya se sabe que faltan datos para:
>   - Panel: lo recibido hoy, dinero por cuenta, ventas por categoría, últimas ventas, recordatorios, y **guardar la
>     preferencia de gadgets por persona** (tabla nueva o JSON en el miembro: necesita SQL).
>   - En ruta: marcar «ya llamé / viene bien / con problema» (no existe en BD) y el destino del pedido.
>   - Recomendación de compras: el dueño quiere que las sugerencias salgan **dentro** de Nueva compra/pedido al
>     elegir proveedor (lo que se le compra a ese proveedor y está agotado o por acabarse, cantidad según ventas;
>     los datos ya existen en `useRecomendacionCompras`/`lib/armarRecomendacion`). Luego quitar la pantalla aparte.
>     Historial del año (temporadas): después.
> - **Pendientes viejos que siguen:** fase 2 de la compra al instante (SQL: anticipo «Va en ruta» pagado antes de
>   llegar y medio «tarjeta»); guardado real de Nueva compra ya probado por el dueño (Q1.90, 23-dic).
>
> **Último estado (15-dic-2026) — leer esto antes que la lista de abajo, que es histórica.**
>
> **RESUMEN PARA RETOMAR (15-dic, antes del `/clear`):**
> - **Git:** `main` tiene todo hasta hoy (PR #10 fusionado, `5548109`). Seguimos en la rama `erp/punto-venta`
>   (larga, la usa Aty; **no** crear otra): lo próximo se sube a esta rama y necesita **un PR nuevo** a `main`.
>   Commit/push solo si el dueño lo pide; merge commit, nunca squash.
> - **En curso:** Aty hace la **undécima ronda** (`docs/ANTIGRAVITY_TAREAS.md`, puntos 62–66; informe en §18 de
>   `ERP_CAMBIOS_SESION.md`). La décima está en el PR #11 (`6fc3c5c`), abierto hacia `main`.
>   Al revisar la undécima: **borrar `src/app/(erp)/estres/`** (página de prueba temporal), conectar
>   `PasosArranque` en `PanelInicio` (calcular `hecho` de cada paso; «agregar a tu equipo» solo para el Dueño).
> - **Cajero (17-dic, sin commit):** arreglado en la pantalla y en la base; **SQL 42 corrido** y visto con la
>   cuenta de cajero: Caja con 0 ventas y sin total, Registro igual, Reportes fuera del menú y del Panel,
>   `/reportes-erp` dice «Tu rol no ve los reportes». El Dueño sigue viendo todo.
> - **Ya no hay archivos «de Alegra» protegidos**: las ideas 1 y 2 están en `main`.
> - **Siguiente después de Aty** (§8.2): «Guardar y crear otro» en Inventario inicial → crear categoría desde el
>   selector → atajos en la ficha del producto → Inicio en dos etapas → ventas en espera → devoluciones (SQL).
> - **Decisiones pendientes del dueño:** qué hacer con V-000025 y el abono de Q2 de prueba; qué pasa con una
>   transferencia «no llegó» (¿deuda del cliente o anular?). Falta probar el menú con una cuenta de cajero (punto 60).
> - **Fases que faltan:** cierre de mes, reportes (Fase 7), limpieza de EVI personal (Fase 8).
>
> **RETOMAR AQUÍ (detalle, lo más nuevo arriba):**
> 0. **17-dic: Nueva compra guarda mercadería, comprobante y pago JUNTOS (fase 1 de la compra al instante).**
>    - /compras/directa tiene 5 pasos (`PASOS_COMPRA_DIRECTA`): el nuevo «Documento y pago» (`hooks/useCompraDirecta`,
>      `lib/compraDirecta`, `compras/compraInstante/{PasoDocumentoPago,ModalidadPago,ResumenCompraDirecta}`).
>      Pago: todo, una parte (abono + vencimiento) o a crédito. Al guardar: `confirm_purchase_receipt` →
>      `confirm_supplier_invoice` → `pay_supplier` (reparto a esa factura), con claves fijas: reintentar sigue desde lo
>      que faltó. Ya no salta a /compras/facturas/nueva. Muestra de Aty (`/muestra-compra-instante`) borrada.
>    - Probado sin guardar (COCA JUMBO ×30 = Q2,640.00: parcial Q1,000 y crédito). El dueño hizo un guardado real el
     23-dic (Distribuidora Prueba, sin documento R-000014, Q1.90).
>    - **Fase 2 (necesita SQL):** compra «Va en ruta» pagada antes de llegar (anticipo al proveedor, hoy
>      `pay_supplier` falla con PAGO_MAYOR_A_LA_DEUDA) y medio «tarjeta» (hoy solo efectivo/transferencia/depósito/cheque).
>      «Efectivo que llevaba» ya se puede: una cuenta de efectivo aparte en Cuentas de dinero.
> 0. **17-dic: diseños de la ronda 12 de Aty CONECTADOS (sin commit); /muestra-compras borrada.**
>    - Recomendación (/compras/que-comprar): `useRecomendacionCompras` + `lib/armarRecomendacion` (urgencia: agotado /
>      ≤7 días al ritmo de 30 días / bajo mínimo), ventas de 30 días (`services/erp/ventasRecientesService`, por
>      páginas) y última compra (`cargarUltimasCompras` en costoPapelService: proveedor, fecha, costo del papel).
>      «Armar pedido» / «Comprar ahora» (todos o por proveedor) llevan ?productos=…&proveedor=… al pedido o a la compra.
>    - En ruta (/compras/en-camino): `PantallaEnRuta` con `lib/enRutaDesdePedidos` (pedidos abiertos; pago =
>      «Pendiente de documento»; destino null porque el pedido no lo guarda). Borrados enCamino/* y lib/enCamino.
>    - Nueva compra: `PasoTipoCompra` arriba del paso Proveedor; «Va en ruta» sigue como pedido. Acepta ?proveedor y
>      ?productos (`hooks/useSugeridosAlLlegar`, compartido con el pedido). PasoDestinoCompra/ResumenNuevaCompra/
>      lib/nuevaCompra borrados: repetían pasos que ya existen y pedían forma de pago antes de la factura.
>    - Sin probar con datos: tarjetas de En ruta (no hay pedidos abiertos). Falta en BD: destino del pedido.
> 0000000000000000000000000000000000. **17-dic: doble IVA del costo sugerido ARREGLADO (sin commit).** La base guarda el costo
>    de régimen general SIN IVA y el de pequeño/inventario inicial tal cual; sugerir «promedio × 1.12» duplicaba el
>    IVA (COCA Q93.29). Ahora el sugerido es el costo del ÚLTIMO comprobante (`services/erp/costoPapelService`,
>    `hooks/useCostoPapel`: unit_cost × IVA del régimen de ese proveedor ÷ factor) × factor; sin compras, el
>    promedio sin sumar IVA. Lo mismo para el aviso «antes costaba». Probado: COCA sugiere Q88.00. Pedidos igual.
>    «Guardar y pagar» de R-000013: revisado, la compra (recibo 320321, Q2,700) quedó registrada y pagada UNA vez
>    (transferencia ref. 54). Sin el mensaje no se pudo saber qué falló el primer intento; ahora el error se ve
>    dentro de HojaConfirmarCompra. Si vuelve a pasar, pedir el texto exacto.
> 000000000000000000000000000000000. **17-dic: ficha, segunda vuelta con notas del cliente (sin commit; vista 1280/375).**
>    Precios: se editan DENTRO de la tabla (lápiz por celda, editor debajo de la presentación; ya no sale el
>    editor por lista aparte). Textos formales («Existencia», «Valor de la existencia al costo / a precio
>    público», «Al vender toda la existencia…»). Intervalo: Hoy/7 días/mes/año/Elegir fechas (desde-hasta);
>    cifras Ventas, Costo de lo vendido, Ganancia total (%), Ganancia cobrada y por cobrar (ventas no pagadas).
>    Movimientos: módulo desplegable cerrado («Movimientos (22) · El último…»); cada movimiento se abre con
>    de→a, costo, lote, cliente/proveedor, lo que llevó, total, pago y «Ver ticket» (`HojaTicketVenta`).
> 00000000000000000000000000000000. **17-dic: ficha del producto con panel (sin commit; vista como Dueño 1280/375).** Con la
>    referencia del cliente: sin pestañas. Arriba `productos/ficha/PanelFicha` (hay, costo, precio y ganancia por
>    unidad; lo que hay vale a costo y a precio público; ganancia esperada; ventas del período Hoy/7 días/mes/año
>    con ganancia generada — `hooks/useVentasProducto`, `reporteService.cargarVentasProducto` lee `sale_lines` de
>    ventas confirmadas). Precios de TODAS las listas en una tabla (`ficha/TablaPrecios`, ganancia con la
>    principal); el editor por lista sale al tocar Editar. Derecha: categoría, variantes, códigos, lotes. Abajo,
>    `MovimientosRecientes` (15 y «Ver los N»). `rutaKardex` = ficha#movimientos. Combos (variant_id null) no
>    cuentan en las ventas del producto.
> 0000000000000000000000000000000. **17-dic: ficha ÚNICA del producto (vista en pantalla como Dueño a 1280 y 375).** `/productos/[id]`
>    tiene pestañas Resumen · Movimientos · Lotes (`?vista=`, `productos/ficha/PestanasFicha`) y los botones Ajuste /
>    Merma / Traslado arriba. El Kardex dejó de ser pantalla: `kardex/KardexProducto` ahora exporta
>    `AccionesInventario` e `InventarioFicha`; `/inventario/[id]` redirige a la ficha; `rutaKardex` = ficha en
>    Movimientos; la lista de Existencias abre la ficha (Resumen). Lotes agrupados por lote+ubicación+vence
>    (`lib/lotes.agruparLotes`), ya no 6 pastillas «Pendiente · Bodega». Idea de Aty.
> 000000000000000000000000000000. **17-dic: rondas 12 y 13 de Aty REVISADAS POR CLAUDE y en commit.** Bien: Compras con
>    el orden del cliente y sin modismos; lista de Productos «compacta» (`productos/lista/PropuestaCompacta`,
>    `lib/listaProductosVisual`) y Existencias por columnas de ubicación (`inventario/lista/PropuestaExistenciasMatriz`,
>    `lib/listaExistenciasVisual`). Claude: borró `/muestra-productos` y las propuestas no elegidas; `text-[11px]` →
>    `text-xs`; `FranjaNumeros` en 2 líneas; En ruta oculta «Ver recomendación» a quien no pide; «¿Quién la trajo?» →
>    «Proveedor». **Se queda `/muestra-compras`** hasta conectar `nuevaCompra/*`, `enRuta/*`, `recomendacion/*`.
>    **Bugs anotados por Aty, sin arreglar:** costo sugerido con doble IVA (`lib/recepcion.ts` `costoSugerido`, COCA
>    Q93.29 > Q90.00) y error en «Guardar y pagar» de R-000013 (Señorial, transferencia). Claude no vio las listas
>    nuevas en pantalla (el panel quedó sin sesión); Aty las probó como Cajero en 16 combinaciones.
> 00000000000000000000000000000. **17-dic: el cliente vio las listas de Productos («aquí hacemos lo mismo») y de Existencias («igual esta pantalla») → DECIMOTERCERA RONDA PARA ATY (puntos 72–77).**
>    Investigar primero cómo otros sistemas muestran productos con varias presentaciones y precios
>    (`docs/investigacion/lista-productos.md`), tres propuestas en `/muestra-productos` (compacta, con subfilas, la
>    suya), el dueño elige y Aty la aplica en `FilaProducto`/`ListaProductos`; punto 75, lo mismo para `/inventario`
>    (`FilaExistencia`/`ListaInventario`: una cabecera de columnas, un lugar por columna, mínimo con texto); punto 76,
>    validar lo de Claude del 17-dic (Clientes, Movimientos, Inventario inicial, ficha y alta de producto, Compras) y
>    la regla de ancho. Claude rompió la regla de ancho en Movimientos y Productos (`max-w-*`): ya corregido. Informe en §20 de ERP_CAMBIOS_SESION.
>    La duodécima ya tiene informe (§19): **falta que Claude la revise.**
> 0000000000000000000000000000. **17-dic: INVENTARIO — historial de movimientos e inventario inicial (sin commit; visto a 1280 y 375).**
>    - Nueva `/inventario/movimientos` (RUTA_MOVIMIENTOS; el menú «Movimientos y ajustes» ahora lleva aquí): cada
>      documento (compra, venta, anulada, ajuste, merma, traslado, inventario inicial) en una tarjeta `<details>` con
>      «Entraron / Salieron», y al abrirla cada producto (sabor si tiene varios), cantidad en unidad base y de → a.
>      Filtros por tipo; `?tipo=inicial`. Botones Ajuste / Merma / Traslado según el rol (siguen en `/inventario/movimiento`).
>      Lee las últimas 500 filas de `stock_moves` (`movimientosService`, `lib/movimientos.ts`, `useMovimientos`).
>    - Inventario inicial: «cómo se hace» en 3 pasos mientras está vacío, lista «Sin existencia todavía (n)» con
>      «Agregar» por producto y «Agregar los n» (máx. 30), enlace «Ver los ya cargados». No se confirmó nada.
> 000000000000000000000000000. **17-dic: CLIENTES en lista (sin commit; visto a 1280, 768 y 375).**
>    - PC: renglones con columnas Cliente / NIT / Teléfono / Debe / Vencido / Límite (con «Disponible» abajo) / Abonar;
>      toda la fila abre la cuenta (enlace con `after:inset-0`), «Abonar» va a `?abonar=1`. Tablet: 2 tarjetas;
>      celular: 1 tarjeta con los datos rotulados. Filtros «Todos / Deben / Vencido (n)» (`Segmentado`).
>    - `lib/listaClientes.ts` (filtros y texto de columnas), `TarjetaCliente.tsx` reescrita, `PantallaClientes.tsx`
>      con cabecera de columnas; la página guarda el filtro.
> 00000000000000000000000000. **17-dic: PRODUCTOS (sin commit; SQL 45 corrido; visto en PC y celular).**
>    - Lista: columnas Producto (marca · SKU) / Categoría / Hay / Precio de venta (una presentación por renglón) / Avisos;
>      en celular, tarjeta con «Hay» y precios en renglones. Cuadrícula: tarjetas más grandes (máx. 3 por fila a 1280).
>      `useExistenciasPorProducto` + `textoHay`. Aviso «N variantes».
>    - Ficha: arriba Hay / Costo por unidad (promedio o **estimado**) / Precio / Ganancia (`lib/fichaCosto.ts`); tabla
>      «Presentaciones: costo y ganancia» (`CostoProducto`); campo de costo estimado si no hay existencia.
>    - Variantes una por una (`lib/variantes.ts`, `useVarianteProducto`, `productos/variantes/*`): nombre, código por
>      presentación y precio propio. Se borraron `SaboresProducto`, `saborService` y lo de «separados por coma».
>      Vender ya cobraba el precio propio del sabor (`precios_sabor`, 32).
>    - Nuevo producto: paso «Costo y precio de venta» con costo opcional por presentación y «Ganás Q…»; se guarda con
>      `set_estimated_cost` después de `create_product` (si falla, la ficha dice «Sin costo»).
>    - Probado al guardar: corregir una variante de Golosina (sin cambios); en «PRUEBA Galleta Chiky» la original pasó a
>      «Chocolate» y se agregó «Vainilla» (P-000001-02, código PRUEBAVAI01, precio propio Unidad Q3.00); costo estimado Q1.90
>      → ficha «Estimado», ganancia Q0.60 (24 %). Compra directa R-000014 (1 u Vainilla a Q1.90, Distribuidora Prueba, sin factura ni pago) → en Vender, escanear PRUEBAVAI01 pone «1 × Unidad a Q3.00 · Vainilla» (ticket vaciado, sin cobrar).
> 0000000000000000000000000. **17-dic: el cliente vio Compras → DUODÉCIMA RONDA PARA ATY (puntos 67–71 de `docs/ANTIGRAVITY_TAREAS.md`).**
>    - Orden: Resumen, Nueva compra, Pedidos, En ruta (antes En camino), Recomendación de compras (antes Qué comprar), Recibir al final.
>    - Nueva compra con dos tipos: «Ya la tengo aquí» (entra al inventario) y «Va en ruta» (queda en tránsito). Proveedor nuevo ahí mismo.
>    - Recomendación de compras con detalle (por lugar, ventas de 30 días, días que alcanza, porqué, costo y proveedor).
>    - Aty solo diseña con datos de muestra y deja las interfaces; **a Claude le toca después** la lógica: compra «Va en ruta»
>      (guardarla como compra en tránsito), datos de En ruta (destino, pagada/crédito) y el SQL de la recomendación.
> 000000000000000000000000. **17-dic: COMPRAS EN CINCO PANTALLAS (sin commit; sin SQL nuevo; visto en PC y celular).**
>    - Menú: Compras = Resumen, Qué comprar, Pedidos a proveedores, En camino, Recibir mercadería, Compra directa;
>      grupo nuevo «Pagos a proveedores» = Facturas de compra y Por pagar. Portada de Compras con los mismos accesos.
>    - **Qué comprar** (`/compras/que-comprar`, `lib/queComprar.ts`, `useQueComprar`): bajo el mínimo menos lo que
>      ya viene en pedidos abiertos, cantidad sugerida en la presentación más grande; «Armar pedido» abre el pedido
>      nuevo ya lleno (`?productos=id:cant,…`, `useSugeridosEnPedido`).
>    - **En camino** (`/compras/en-camino`, `lib/enCamino.ts`): pedidos abiertos en Atrasados / Llegan hoy /
>      Esta semana / Más adelante, con etapas tipo paquetería y botón Recibir.
>    - **Compra directa** (`/compras/directa`): el asistente de Recibir en modo directa; al guardar va a
>      `/compras/facturas/nueva?recepcion=ID` (contado o crédito). «Producto nuevo» (`lib/productoRapido.ts`,
>      `useProductoRapido`, `HojaProductoRapido`) crea el producto y lo agrega con su costo.
>      `useRecepcion.seguir()` ahora devuelve el id de la recepción (o null).
>    - **No probado de punta a punta:** crear un producto desde la hoja y guardar una compra directa (no metí datos).
>    - Preguntas al cliente sin respuesta: «doble pantalla», si el costo estimado se reemplaza solo con la primera compra.
> 00000000000000000000000. **17-dic: REPORTES EN DOS PESTAÑAS (SQL 44 corrido; visto en PC y celular).**
>    - `supabase/erp/44_reporte_ventas.sql`: `sales_report(p_company, p_desde, p_hasta)` con `reportes.ver`.
>    - `/reportes-erp?vista=ventas|contador`: «Ventas» (Día/Mes con flechas: vendido, ventas, ganancia y margen,
>      anuladas, por hora o por día, «Qué se vendió» con ganancia por producto) y «Para el contador» (lo de antes).
>      El Contador entra directo a su pestaña. `lib/barrasMes.ts` → `lib/barras.ts` + `components/erp/GraficaBarras.tsx`.
> 0000000000000000000000. **17-dic: PANEL «HOY» (sin commit; SQL 43 corrido y visto en PC y celular).** «Bajo el mínimo» cuenta por producto con el mínimo de la primera variante, como `lib/inventario.ts`.
>    - `supabase/erp/43_panel_hoy.sql`: `today_panel(p_company)` → `{fecha, ventas|null, tareas}`. Ventas (solo
>      `reportes.ver`): hoy, cantidad, ayer a esta hora, mes, mes pasado a la misma fecha, días del mes, top 5 de hoy.
>      Tareas por permiso: bajo mínimo (`compra.pedir`), pedidos hoy/atrasados/en camino (`compra.recibir`), cobros
>      vencidos (`cobro.registrar`), facturas a 7 días (`pago.registrar`), turno propio sin montos (`caja.abrir`).
>    - Front: `lib/panelHoy.ts` (Zod + `tareasDeHoy`, `variacion`, `cantidadConUnidad`), `lib/barrasMes.ts`,
>      `services/erp/panelService.ts`, `hooks/usePanelHoy.ts`, `components/erp/panel/{ResumenDeHoy,TareasDeHoy,
>      VentasDeHoy,BarrasDelMes}.tsx`; `PanelInicio` arriba «Hoy», abajo «Ir a» con los módulos. Inventario acepta
>      `?bajos=1` (abre filtrado en los bajos). Sin el SQL, el Panel muestra el aviso y los módulos siguen.
>    - Falta: Reportes de ventas (día, producto, mes) separado de lo del contador.
> 000000000000000000000. **17-dic: PEDIDO DEL CLIENTE (lista grande) y Vender arreglado (sin commit).**
>    - **Pedido, en este orden:** (1) Vender ✅; (2) Panel «Hoy» por rol + Reportes de ventas (día, producto, mes),
>      lo del contador aparte; (3) Compras en 5 pantallas: Qué comprar (sugerencias por bajo mínimo), Pedidos
>      (pre-compra, no mueve nada), En camino (tarjetas tipo paquetería), Recibir, Compra directa (inventario +
>      costo en un paso, con «Producto nuevo» rápido); Facturas y Por pagar en «Pagos a proveedores»; (4) Productos:
>      lista con «Desde Q… · N presentaciones», ficha en secciones con costo y ganancia, costo estimado opcional al
>      crear, «Sabores» → «Variantes» una por una con códigos y precio propio; (5) Clientes en lista (NIT, tel.,
>      debe, vencido, límite), Inventario (movimientos por tipo, inicial), revisión de celular (Aty). Sin modismos.
>    - **Preguntas abiertas al dueño:** qué es el módulo de «doble pantalla»; si la compra directa puede quedar
>      como deuda; si el costo estimado se reemplaza solo con la primera compra.
>    - **Vender hecho:** F8 con texto marca primero la coincidencia (Enter la elige, ↑ ↓ mueven, «Consumidor final»
>      al final, NIT y teléfono) en `BuscarClienteVenta.tsx`; ventana del producto solo ← → y 1–9, Enter pasa a la
>      cantidad (o al primer sabor), sin ↑ ↓ en cantidad, `tamano="medio"` y botones de 52 px desde `md`. Atajos al día.
>    - **Bug arreglado en `useVentana`:** en desarrollo (StrictMode) el foco volvía al botón que abrió la hoja y el
>      autoFocus de adentro se perdía (F8 no dejaba escribir). Ahora solo devuelve el foco si el panel salió del DOM
>      y no se lo quita a un campo de adentro. Visto en pantalla a 1280.
> 00000000000000000000. **17-dic: undécima ronda de Aty TERMINADA Y REVISADA (sin commit). Aty NO dejó el informe §18.**
>    Hizo: `print:` en reportes, estado de cuenta y `MarcoHoja` (`print:hidden`; seguro: ticket y etiquetas salen
>    por portal), 44 px hasta `lg` en `LineaMadre` y reportes, cabecera de números en 1 columna bajo 360 px,
>    Inventario/Clientes/Registro sin desbordes, `PasosArranque.tsx` + `lib/pasosArranque.ts` (sin conectar) y
>    `/estres` (temporal). 13 capturas en `docs/capturas/ronda11/`. Lint y tsc en verde.
>    - **Corregido por Claude:** la hoja de atajos le mostraba al cajero «Cuentas por pagar» → `GrupoAtajos.ruta`
>      y `atajosPara(puedeEntrar)` en `MarcoErp` (visto como cajero: 3 grupos). `PasosArranque`: hover
>      `primary-dark`; textos sin «invitá» (el personal se agrega, no se invita) ni «comprobante» (no hay FEL).
>    - **`/estres` borrada** por Claude (era temporal). Sin informe no se sabe qué tamaños probó Aty ni si vio
>      la vista previa de impresión: solo hay sus 13 capturas.
>    - **Siguiente:** conectar `PasosArranque` en `PanelInicio` (saber qué está hecho: conviene una RPC nueva).
> 0000000000000000000. **17-dic: SQL 42 escrito y CORRIDO en Supabase (sin commit).** `app.session_report` sin detalle manda
>    `total` en null y solo las ventas que la persona puede leer (misma regla que `cash_row_visible`), así
>    «Turno actual» y Registro de ventas del cajero cuentan lo mismo. `ventaSchemas`: `total` nullable;
>    `PantallaCaja` muestra «vendido» solo si llega y quien mira supervisa (por si la base todavía es la vieja).
>    Ojo: quien abrió el turno igual ve cada venta con su monto en la lista; sumarlas a mano sigue siendo posible.
> 000000000000000000. **16-dic: lo del cajero que encontró Aty, ARREGLADO (sin commit, sin ver como cajero).**
>    - `/reportes-erp`: regla `VEN_REPORTES` (gerente, contador; la base pide `reportes.ver`) en `accesoErp`, así
>      sale del menú, «Más», Panel y Ctrl+K; la página dice «Tu rol no ve los reportes» en vez de «No pudimos
>      cargar». Quien tenga `reportes.ver` como permiso extra queda bloqueado en pantalla (igual que Cuentas).
>    - Flash de «Miembros»: mientras no hay rol, `useAccesoErp` oculta todo lo que tiene regla (`tieneRegla`).
>    - «vendido en el turno» ya no se muestra a quien no supervisa la caja (cierre a ciegas: fondo + vendido
>      en efectivo = esperado).
>    - Registro de ventas del cajero vacío: **no es error de pantalla**. RLS (`35_cierre_a_ciegas.sql`) le deja ver
>      solo lo que registró él o los turnos que abrió él; V-000028 la hizo otra persona en un turno abierto por
>      otra persona. El aviso ahora lo dice. **Para decidir con el dueño (SQL):** `cash_session_summary` /
>      `session_report` le mandan al cajero la lista y el `total` de TODO el turno (se ve en la red aunque la
>      pantalla lo esconda): ¿mandar `total` solo con detalle y la lista solo con lo que él puede ver?
> 00000000000000000. **16-dic: décima ronda en commit `6fc3c5c` (PR #11 abierto). Undécima ronda para Aty escrita**
>    (`ANTIGRAVITY_TAREAS.md`, puntos 62–66): impresión leyendo las clases `print:` y con vista previa del dueño,
>    estrés con una página de prueba temporal (`/estres`, datos en un archivo), hoja de atajos en pantalla,
>    diseño de `PasosArranque` (idea 5, sin conectar) y cajero en oscuro/tablet si el dueño puede entrar.
> 0000000000000000. **15-dic: décima ronda de Aty REVISADA POR CLAUDE. SIN COMMIT.** Bien: Inventario a 320,
>    íconos en 17 vacíos (textos intactos), placeholder de Vender, `HojaAtajos` + `lib/atajosErp.ts` (atajos
>    comprobados contra el código), rol cajero recorrido. Saltó impresión (57.1) y estrés inyectado (57.2).
>    - **Corregido por Claude:** el campo de Vender volvía a `text-xs` en celular (letra de 12 px al escribir e iOS
>      hace zoom): queda `text-sm`; `usePlaceholderVenta` sale de `BuscadorVenta` (198 líneas) a `hooks/` con
>      `ANCHO_MIN_PLACEHOLDER_CON_TECLA` en `constants.ts`; `HojaAtajos` sin `autoFocus` en «Cerrar» (abría a media
>      lista).
>    - **Conectado:** `hooks/useHojaAtajos.ts` (estado + «?» fuera de campos de texto y Ctrl+/) en `MarcoErp`, y
>      `BotonAtajos` (teclado, solo `lg:`) junto a Promos en Vender. Visto en pantalla a 1280 y 320.
>    - **Pendientes que dejó Aty:** `/reportes-erp` deja entrar al cajero y falla con «No pudimos cargar» (debería
>      bloquear por rol o salir del menú); flash de «Miembros» en la barra mientras carga el rol; Registro de ventas
>      del cajero vacío aunque el turno tiene V-000028; ¿el cajero debe ver «Q695.60 vendido» en cierre a ciegas?
>      Impresión y estrés siguen sin verse.
> 000000000000000. **15-dic: PR #10 FUSIONADO a `main`** (merge commit `5548109`, verificación de GitHub en verde).
>    La rama `erp/punto-venta` sigue viva (Aty trabaja ahí la décima ronda): lo próximo que se suba necesita
>    **un PR nuevo**.
> 00000000000000. **15-dic: ideas 1 y 2 de Alegra SUBIDAS** (franja de números en detalle de venta y ficha de
>    producto; «Guardar y crear otro» en Nuevo producto). Antes de subir: «Atrás / Seguir» de `BarraAccionesPaso`
>    y dos enlaces de volver (FichaProducto, AsistenteProducto) pasan de `md:` a `lg:` → 44 px en tablet (visto: 768
>    = 44, 1280 = 40). Ya no hay archivos «de Alegra» protegidos para Aty.
> 0000000000000. **15-dic: novena ronda en commit `d15d031` (PR #10). Décima ronda para Aty escrita**
>    (`ANTIGRAVITY_TAREAS.md`, puntos 57–61): impresión y estrés que nadie vio, Registro de ventas y Pedidos, pulido
>    (Inventario a 320, vacíos parejos, placeholder de Vender), diseño de `HojaAtajos` (sin conectar: lo conecta
>    Claude) y prueba en pantalla con una cuenta de cajero (el dueño entra; Aty no escribe el PIN).
> 000000000000. **15-dic: novena ronda de Aty TERMINADA Y REVISADA (Sonnet código + Haiku pantallas). SIN COMMIT.**
>    Informe en `ERP_CAMBIOS_SESION.md` §16. Aty: Vender en pantallas bajas, Productos/Caja a 320, 7 asistentes
>    recorridos sin guardar, Tab sin focos ocultos, contraste medido, `VacioErp` con 32 vacíos (Sonnet: ningún
>    texto ni condición perdidos). Quedó sin ver: vista previa de impresión y estrés con datos inyectados.
>    - **Corregido por Claude:** (1) `--c-muted-faint` subido a ≥ 3:1 en claro y oscuro (era 2.5:1) y los
>      placeholders de `Input` y `CampoMonto` pasan a `muted-soft`; (2) `useVentana` guarda el botón que abrió la
>      hoja en el primer render: un `autoFocus` de adentro hacía que al cerrar el foco se perdiera (visto: vuelve a
>      «Agregar» en Miembros y en Ctrl+K); (3) Vender: Aty había puesto la barra de Cobrar `static` en alturas
>      ≤ 580 px, que también afectaba a PC con ventana baja (Cobrar se iba con el scroll) → vuelve a ser fija;
>      con `min-h-0` y `content-start` ya no flota sobre el ticket vacío; (4) la marca verde de cliente confirmado
>      ya no se esconde con la palabra «Cliente»; (5) cabecera de números con `line-clamp-2`.
>    - **Para una ronda futura (BAJO):** /inventario a 320 corta «VALE EL INVENTA…»; vacíos de /clientes,
>      /compras/facturas y /proveedores en versión de una línea mientras otros llevan ícono y título.
> 00000000000. **15-dic: novena ronda de Aty A MEDIAS.** Solo hizo el punto 49 (73 capturas de la ronda 8) y parte
>    del 50 (10 capturas en ronda9/); sin código ni informe §16. Sus capturas muestran: Vender con el celular
>    acostado sin lugar para vender (la barra del carrito tapa), Productos a 320 con el selector en dos renglones,
>    Caja a 320 con «vendido en el…» cortado. Quedó anotado en ANTIGRAVITY_TAREAS.md («Estado al 15-dic») para
>    que Aty siga desde ahí.
> 0000000000. **15-dic: novena ronda para Aty escrita** (`docs/ANTIGRAVITY_TAREAS.md`, puntos 49–56): sobre todo
>    comprobar en pantalla lo que la octava dejó a ciegas: capturas del «después», pruebas de estrés pendientes
>    desde la séptima, asistentes completos sin guardar, foco en elementos ocultos (Tab caía en «Crear» oculto en
>    /miembros), oscuro en tablet y PC con contraste medido, vista previa de impresión, y un `VacioErp` común.
>    Regla nueva: si el navegador no anda, Aty para y avisa. Informe en §16.
> 000000000. **15-dic: octava ronda de Aty REVISADA (Sonnet código + Haiku pantallas). SIN COMMIT.** Informe en
>    `ERP_CAMBIOS_SESION.md` §15. Aty no pudo ver nada en el navegador (se le colgó), así que no hay capturas del
>    «después»; Haiku recorrió las 25 pantallas a 375/768/1280 y en oscuro: ninguna rota, sin scroll lateral,
>    sin letra < 12 px. No tocó archivos de Alegra ni permisos.
>    - **Corregido por Claude:** (1) `Input` (ui) a 44 px hasta PC con el input a todo el alto: los buscadores
>      medían 40 px con un área de toque de 20; (2) otros botones de 40 px (EditorEscalas, chips de BuscadorVenta);
>      (3) «archivada / pasado» usaban `cn` para pisar `bg-surface` (`cn` no resuelve conflictos) → ternarios en
>      TarjetaCuenta, ListaProveedores y SemanaPedidos; (4) RegistrarCompra tenía el botón de guardar dos veces en
>      celular → quitada la barra fija nueva; (5) imprimir con tema oscuro salía con texto claro → el tema oscuro
>      va en `@media screen` (globals.css); (6) PanelVentasCaja movía la página al cargar → solo mueve la fila;
>      (7) **lógica que Aty dejó para Claude:** `EstadoErp` con `onReintentar` y «Reintentar» en las 14 pantallas
>      que mostraban el error sin salida; Miembros sin permiso con `EstadoErp`; `Segmentado` con ← → como grupo de
>      radios (visto en pantalla); `BuscadorProducto` con ↑ ↓, Enter y Esc (y roles de combobox).
>    - **Pendiente (archivos de Alegra):** «Atrás / Seguir» de `BarraAccionesPaso` miden 40 px en tablet
>      (`md:h-10`): arreglarlo cuando se suban las ideas de Alegra.
> 00000000. **14-dic: octava ronda para Aty escrita** en `docs/ANTIGRAVITY_TAREAS.md` (puntos 42–48): las pantallas
>    que ninguna ronda revisó (Compras, Inventario, Catálogo, Miembros, Cuentas, Reportes), estados de carga /
>    vacío / error en todas, teclado en PC, impresión (etiquetas, ticket 80 mm, reportes), detalles de la séptima y
>    las pruebas de estrés que faltaron. Informe en §15. `/productos/nuevo` y `/productos/[id]` quedan fuera
>    (ideas de Alegra sin commit). Cuando avise, revisar como la séptima (Sonnet código + Haiku pantallas).
> 0000000. **14-dic: séptima ronda de Aty REVISADA (Sonnet código + Haiku pantallas). SIN COMMIT.** Informe en
>    `docs/ERP_CAMBIOS_SESION.md` §14, capturas en `docs/capturas/ronda7/`. Veredicto: bien, sin ALTO; no tocó
>    los archivos de Alegra ni la lógica de permisos.
>    - **Corregido por Claude:** (1) quedaban ~45 botones en 23 archivos que bajaban de 44 px en tablet → `md:` a
>      `lg:` en alturas (Caja, Compras, Miembros, Precios, Códigos, Vender, reportes…); (2) `SelectorCategoria`
>      a 44 px hasta PC; (3) un solo hook `hooks/useDesbordeDerecho.ts` (con ResizeObserver) para la pista de
>      «hay más» en pestañas de Caja y chips de Productos, antes repetido y sin recalcular al cambiar contadores;
>      (4) `ResumenTurno`: fondos sólidos (con `gap-px bg-line` el menta/dorado translúcido se veía gris);
>      (5) `TarjetaAutorizacion`: `key` única y nombres largos con `truncate`.
>      Visto en pantalla a 768: 0 controles menores de 44 px en /caja y /productos; la pista sale y se va.
>    - **Detalles chicos para una ronda futura:** /productos a 1920 la lista (`max-w-6xl`) queda pegada a la
>      izquierda con hueco a la derecha; en /pendientes el «·» puede quedar suelto al inicio de un renglón.
> 000000. **12-dic: Cajón fuera del abono no en efectivo + séptima ronda para Aty (Antigravity). SIN COMMIT.**
>    `cuentasParaAbono` (lib/fiado.ts) quita las cuentas de efectivo en `useCuentaCliente`: con transferencia,
>    depósito o tarjeta, «¿A qué cuenta entró?» ya no ofrece el Cajón (visto en pantalla, sin guardar).
>    Séptima ronda en `docs/ANTIGRAVITY_TAREAS.md` (puntos 36–41): botones de 44 px en tablet, pestañas de Caja a
>    768, Productos en pantalla grande, detalles de la revisión, menú con pocas entradas; informe en §14.
> 00000. **12-dic: menú según el rol (pedido del dueño). SIN COMMIT.** `lib/accesoErp.ts` (`puedeEntrar`) es la
>    única regla, con las mismas listas de roles que usan las pantallas (`constants.ts`, más VENDEN, USAN_CAJA,
>    PAGAN_PROVEEDORES, EDITAN_CLIENTES). La usan la barra lateral, «Más», la barra de abajo, el Panel, el «+» y el
>    buscador (`hooks/useAccesoErp.ts`, `gruposVisibles` en `gruposNavErp.ts`); un grupo sin hijos desaparece.
>    Solo oculta: la base sigue validando. Las listas que todos pueden leer (Productos, Existencias, Facturas,
>    Pedidos, Proveedores, Clientes, Pendientes, Reportes) se ven siempre. Probado con los 7 roles (función pura) y
>    en pantalla como Dueño (ve todo). **Ojo:** los permisos extra por persona no llegan al navegador; quien los
>    tenga no ve el enlace pero entra por la dirección. Falta probar en pantalla con una cuenta de rol limitado.
> 0000. **11-dic (noche): sexta ronda de Antigravity REVISADA (Sonnet código + Haiku pantallas). SIN COMMIT.**
>    Informe de Antigravity en `docs/ERP_CAMBIOS_SESION.md` §12 (puntos 28–35) y §13 (pedidos del dueño en el
>    teléfono: carrito en Vender, hojas centradas al confirmar venta, abono con «Procesando…» → «¡Abono registrado!»,
>    «Fiado» → «Crédito» en Clientes, ventana `HojaRevisionTransferencia` para revisar transferencias).
>    - **Corregido por Claude:** (1) ALTO, el comprobante de abono restaba el abono dos veces del «Saldo restante»
>      (la cuenta se recarga al guardar): `HojaAbono` guarda `debeAntes` y `ConfirmacionAbono` calcula en centavos;
>      (2) ALTO de pantalla, en /productos a 375 px el último precio se salía de la tarjeta (`min-w-0` en
>      `FilaProducto` → `Precios`); (3) fila desplegable de ventas en Caja: el botón usaba `lg:contents` (pierde rol y
>      foco) y tenía `div` adentro → `subgrid` y `span`; (4) «Disponible de Q500» → «Crédito disponible»;
>      (5) `HojaRevisionTransferencia` partida (función de 42 líneas) y `RevisionEnLinea.tsx` borrado (sin uso).
>      Lint y tsc en verde. Se revisó sin guardar nada (Haiku solo miró).
>    - **Sin cambios (bien):** Cobro, Fiado, carrito y «Vaciar carrito» hacen lo mismo; F6–F9 y lector igual; Anular
>      conserva permisos; ningún archivo pasa de 200 líneas (cuatro de Vender rondan 181–194: no sumarles).
>    - **Decidido con el dueño (11-dic): «Crédito» en toda la app.** Cambiados solo los textos visibles (nombres
>      internos `fiar`, `HojaFiado`, `ticket.fiado`, `lib/fiado.ts` y rutas, igual): «Dar crédito a X», «Venta a
>      crédito lista», «Dar Q… a crédito», «A crédito (queda en su cuenta)» en ticket y pantalla, «Crédito arriba del
>      límite» y «A crédito: Q…» en Pendientes, «Sin crédito» / «Crédito bloqueado», «Abono a su cuenta» en
>      transferencias, mensajes de error de crédito; el buscador encuentra «credito» y también «fiado».
>    - **Aprobado por el dueño (12-dic): flujo nuevo del abono** en `HojaAbono`: formulario → «Procesando…» →
>      «¡Abono registrado!» con comprobante (`ConfirmacionAbono`, saldo calculado con lo que debía antes).
>    - **Detalles pendientes de pantalla (MEDIO/BAJO):** en tablet (768) las pestañas de Caja no dan pista de que hay
>      más a la derecha; botones de 36–40 px en tablet (`Button` común `md:h-10`, previo); /productos a 1920 con filas
>      muy anchas y SKU cortado a 1280; Panel a 1280 deja «Reportes» sola; /pendientes «Se fía: Q8.00» partido;
>      venta anulada con poco contraste en oscuro; «Remanente de crédito» claro en oscuro (`ResumenIva.tsx`).
>    - Notas del dueño en §13 para Claude: ocultar módulos sin permiso en menú/Panel/buscador; filtrar el Cajón de las
>      cuentas cuando el abono no es en efectivo (`useCuentaCliente`).
> 000. **11-dic (noche), otro chat: sexta ronda de Antigravity + Entrega 1B (cola manual de transferencias). SIN COMMIT.**
>    Estos son los archivos que la nota «00» marca como «no son de este chat»: son de aquí.
>    - **Sexta ronda para Antigravity** (puntos 28–35 de `docs/ANTIGRAVITY_TAREAS.md`): celular compacto (cabecera,
>      pestañas en una fila, Panel a 2 columnas), filas de ventas con columnas fijas, ticket en pantalla, pantalla
>      grande y **pruebas de estrés** (320–2560 px, datos largos desde la consola, zoom 200 %, script de medida).
>      Le prohíbe tocar la 1B y los archivos de las ideas de Alegra. Revisar su entrega cuando avise.
>    - **Entrega 1B, decidido con el dueño: cola manual primero** (leer Gmail solo, después).
>      - SQL `supabase/erp/41_confirmacion_transferencias.sql` (**falta correrlo en Supabase**; revisado por
>        `database-reviewer`, sin críticos, correcciones aplicadas): columnas `verification` (`por_confirmar` /
>        `confirmada` / `no_llego`), `verified_by/at`, `verification_note` en `payments`; trigger que marca «por
>        confirmar» toda transferencia o depósito que entra (venta o abono); al correrlo entran a la cola solo los de
>        los últimos 60 días. RPC `transfer_queue` (todas las pendientes, sin tope, + revisadas de 60 días) y
>        `verify_transfer` (llegó = final; no llegó pide motivo y se puede corregir a llegó). Revisa quien pasa
>        `app.sees_cash` (Dueño, gerente, contador). **Ninguna de las dos mueve dinero.**
>      - App: `types/transferencias.ts`, `types/supabaseErpTransferencias.ts`, `lib/transferencias.ts`,
>        `services/erp/transferenciaService.ts`, `hooks/useTransferencias.ts`, `components/erp/caja/transferencias/`
>        (Panel, Fila, RevisionEnLinea) y la pestaña **«Transferencias»** en /caja con el número de pendientes
>        (`BarraPestanasCaja`, `PantallaCaja`, `caja/page.tsx`). Constantes al final de `constants.ts`; mensajes
>        `YA_CONFIRMADA`, `NOTA_LARGA`, `ESTADO_INVALIDO` en `erpErroresPorPagar.ts`.
>      - **SQL 41 corrido en Supabase (11-dic).** Probado en vivo, con permiso del dueño, en V-000011 (Q100):
>        «No llegó» con motivo → salió de pendientes (6 → 5), aviso dorado «1 quedó como no llegó», pasó a
>        Revisadas; después «Sí llegó» con nota → queda «Llegó», sin botones, con «revisó Kilmer Cutz, hoy 4:56 p. m.».
>        La nota nueva reemplaza la de «no llegó» (las dos quedan en `audit_log`). En celular cabe sin scroll lateral.
>        Quedan 5 por confirmar (V-000010, V-000015, V-000018 y dos abonos de «Cliente de prueba EVI»): las decide el dueño.
>        Ojo: la fila plegable con flecha de `FilaTransferencia` no es de Claude (cambio de pantallas del 11-dic).
>        Menor: tras marcar, la fila pasa a la otra lista y el foco cae en la página.
>      - Pendiente (otra entrega): qué hacer con «no llegó» (pasarlo a deuda del cliente o anular), y leer Gmail.
> 00. **11-dic (tarde), orden de Alegra aplicado al ERP. Seguir por aquí:**
>    - **Ya subido** (`6378cc2`, push a `erp/punto-venta`): barra lateral con submenús, «Más» en celular, buscador
>      global (Ctrl K) y botón «+» de crear rápido, `?nuevo=1` en Clientes y Proveedores, `docs/ALEGRA_ESTUDIO.md`.
>    - **Hecho y SIN COMMIT** (pedir permiso antes de hacerlo):
>      - Idea 1, franja de números: `FranjaNumeros.tsx`, `lib/cifrasDetalle.ts`, `HojaDetalleVenta.tsx`
>        (Total · Pagado · Todavía debe/Vuelto · Descuento) y `FichaProducto.tsx` (Hay · Precio desde · Con precio · Escalas).
>      - Idea 2, «Guardar y crear otro» en Nuevo producto: `useFormaProducto.ts` (`BaseProducto`, `baseDe`),
>        `useNuevoProducto.ts`, `BarraAccionesPaso.tsx` (`secundario`), `AsistenteProducto.tsx`, `productos/nuevo/page.tsx`.
>        Probado en vivo con «PRUEBA EVI 1/2 borrar» (ya **archivados**).
>      - Esta bitácora (§8 y esta nota).
>    - **Pendientes, en este orden** (lista completa y por qué en §8.2):
>      1. «Guardar y crear otro» también en **Inventario inicial** (resto de la idea 2).
>      2. Idea 3: **crear categoría desde el selector** de Nuevo producto (solo quien edita categorías).
>      3. Idea 4: atajos en la ficha del producto: «Vender este», «Pedir este», «Ajustar».
>      4. Idea 5: Inicio en dos etapas (pasos de arranque → tablero; dinero solo para Dueño/gerente/contador).
>      5. Ideas 6–12: ventas en espera en Vender, devoluciones (SQL), notas de crédito de proveedores,
>         recordatorio de cobro por WhatsApp, reportes por tema con ganancia, hoja de atajos, Configuración en tarjetas.
>    - Notas: «Hay» sale dos veces en la ficha para quien ve costos (franja y «Costo y existencia»); se dejó así porque
>      el mostrador no ve la segunda. La factura de compra no tiene pantalla de detalle (la tarjeta ya dice «Debés»).
>      Los pendientes de antes (puntos 0–6 de abajo) siguen vigentes.
>    - **Ojo, cambios que NO son de este chat** (aparecieron en el árbol el 11-dic, de otro chat o de Antigravity):
>      `docs/ANTIGRAVITY_TAREAS.md`, `src/lib/constants.ts`, `src/lib/erpErroresPorPagar.ts`, `docs/capturas/ronda6/`,
>      `src/lib/transferencias.ts`, `src/types/transferencias.ts`, `supabase/erp/41_confirmacion_transferencias.sql`.
>      Revisarlos aparte; no mezclarlos en el commit de las ideas 1 y 2.
> 0. **11-dic: quinta ronda revisada en código (Sonnet: sin críticos) y corregida por Claude**: fechas
>    `fechaConAnio`/`fechaCorta` movidas a `lib/dates.ts`, `ANCHO_BARRA_PORCENTAJE` en constants, foco visible en la
>    tabla de PC, sin enlace doble en la tarjeta, `textoCredito` reutilizado, «Vence hoy» en el paso 3 de la hoja
>    (antes salía `2026-12-11`). Hoja «Pagar a …» probada en pantalla los 4 pasos **sin pagar**. Lint y tipos en
>    verde. Sin tocar (decisión del dueño): el acceso «Por pagar» se ve aunque no tengas `pago.registrar` (ocultarlo
>    por rol escondería a quien lo tiene como permiso extra; haría falta saber los permisos extra en el cliente).
>    **Pantallas (Haiku, 375/768/1024/1600 claro y oscuro): OK**, sin desborde ni textos < 12 px. Claude subió
>    «Anular» (36 → 40 px en tablet) y «Ver cuenta» de Proveedores (20 → 40 px en tablet). Quedan, previos y
>    comunes: botones de 40 px en tablet (`Button` común), Editar/Archivar de 36 px pegados en Proveedores, filtros
>    de Compras de 36 px y nombre cortado «Distribuidora Prue…» en Proveedores; el foco vuelve a «Pagar» al cerrar
>    con Esc. Puntos 1 y 2 de abajo: **hechos**. **Pago real desde la hoja (11-dic, con permiso del dueño):** Q1 en
>    efectivo del Cajón a Distribuidora Prueba → «Pago guardado», deuda Q2,200 → Q2,199, abono a R-000011; **anulado**
>    desde «Anular pago» con motivo → deuda de vuelta en Q2,200 y el pago tachado. El Dueño no tuvo que pedir permiso.
>    Ojo: los pagos de antes del SQL 39 (sin turno) muestran «Anular» y la base los deja anular (`coalesce(…, true)`
>    en `supplier_statement`); es coherente, pero anular uno de esos devuelve deuda vieja. Decidir si se bloquea.
>    Siguen 3–6. **Punto 4 hecho:** commit `83b50cb` subido a `erp/punto-venta` (PR #10); fuera quedaron
>    `src/app/layout.tsx` y `tailwind.config.ts`, que después se **descartaron** (11-dic, con el dueño): Inter no
>    se veía porque la caché `.next` estaba desfasada (HTML con `__variable_4d2437`, CSS con `__variable_176161`).
>    Arreglo: cerrar el servidor y borrar `.next` (en cmd: `rmdir /s /q .next`). Con el código original ya carga Inter.
> 0b. **11-dic, decisiones del dueño (punto 5) resueltas:**
>    - **V-000025 anulada** desde Caja (turno del 7-dic seguía abierto): vendido Q728 → Q718, efectivo Q108 → Q106.
>      El **abono de Q2 no se puede anular**: no existe RPC para anular abonos de clientes (falta, si se quiere).
>    - **«Cobrar abono» se oculta** a quien no cobra: `cobraAbonos` (`lib/fiado.ts`, `COBRAN_ABONOS` =
>      gerente, vendedor, cajero; el Dueño siempre). Permisos extra no llegan al navegador: quien tenga
>      `cobro.registrar` como extra cobra desde Clientes. `PantallaCaja` se dividió (nuevo `ContenidoTurno.tsx`).
>    - **Aviso al cerrar la hoja «Pagar a …» esperando permiso** (`AvisoCerrarEsperando`: «Seguir esperando» /
>      «Cerrar igual»). Sin probar en pantalla: el Dueño nunca espera permiso; hace falta una cuenta de cajero.
>    - **Bloquear anular pagos viejos: descartado.** No hay columna que distinga los pagos de antes del 39 (un
>      efectivo sin turno abierto también queda sin turno hoy) y anular solo devuelve la deuda y revierte el libro,
>      sin descuadrar turnos; solo el Dueño, con motivo.
>    - Siguen sin commit.
> 1. **Revisar la quinta ronda de Antigravity** (cuentas por pagar, puntos 22–27 de `docs/ANTIGRAVITY_TAREAS.md`;
>    informe en `docs/ERP_CAMBIOS_SESION.md` §11, capturas en `docs/capturas/ronda5/`). Archivos suyos:
>    `src/app/(erp)/compras/por-pagar/` (lista y `[id]`), `components/erp/compras/porPagar/*` (menos
>    `HojaPagarProveedor`, `PasosPagoProveedor`, `RevisarPagoProveedor`, que son de Claude), `lib/porPagarTextos.ts`,
>    `ListaProveedores.tsx`, `PanelCompras.tsx`. Código con `typescript-reviewer` (Sonnet): que no haya tocado el
>    contrato de Claude (`types/porPagar.ts`, `lib/porPagar.ts`, `lib/porPagarEsquemas.ts`, `lib/pagoProveedor.ts`,
>    `services/erp/porPagarService.ts`, hooks `usePorPagar`/`useCuentaProveedor`/`usePagarProveedor`), reglas
>    anti-spaghetti. Pantallas con Haiku + skill `revision-pantallas` (375/768/1024/1600, claro y oscuro). El navegador
>    integrado necesita que el usuario inicie sesión **en el panel de la app** (no en su Chrome).
> 2. **Probar en pantalla la hoja «Pagar a …»** (4 pasos, permiso del Dueño) montada desde `/compras/por-pagar`,
>    **sin guardar**. Un pago real solo con permiso del dueño (Distribuidora Prueba, montos chicos) y anularlo después.
> 3. Pendientes que anotó Antigravity: al cerrar la hoja con Esc el foco vuelve a «Pagar» y no al nombre (menor);
>    nombre truncado en `/compras/proveedores` (previo). No vio: impresión real, «turno ya cerrado», vacíos, `SIN_PERMISO`.
> 4. **Commit** de la Entrega B (con el SQL 40 y los docs) solo cuando el dueño lo pida, y push a `erp/punto-venta`
>    (va al PR [kcutz45/evi#10](https://github.com/kcutz45/evi/pull/10), abierto). **Fuera del commit:**
>    `src/app/layout.tsx` y `tailwind.config.ts` (cambio de fuente del 8-dic que no hizo Claude; preguntar).
> 5. Decisiones pendientes del dueño: ocultar «Cobrar abono» en Caja según permiso; qué hacer con V-000025 y el abono
>    de Q2 que Antigravity creó; si al cerrar la hoja esperando permiso se debe avisar (hoy, reabrir pide otro permiso).
> 6. Después: fiado con descuento o bajo costo, reimpresión del ticket fiado desde Caja (necesita dato de la base),
>    Entrega 1B (`41_confirmacion_transferencias.sql`), quitar `registrarPago` sin uso, Entrega C de cuentas por pagar.
>
> - Rama `erp/punto-venta`, subida; PR abierto [kcutz45/evi#9](https://github.com/kcutz45/evi/pull/9) a `main` (verificación en verde). `gh` ya tiene sesión. Commits: punto de venta y caja → cierre a ciegas y Miembros →
>   personal con PIN → **Fase 5 fiado + tercera ronda de Antigravity** (este commit).
> - SQL corridos en Supabase (`sqqkxdhxusbjtcamzlrs`): del 31 al **40** (el 38 en su versión final; el 39 el 7-dic y el 40, orden del estado de cuenta del proveedor, el 8-dic).
> - **Fiado probado en vivo** en Deposito Kandy con «Cliente de prueba EVI» (límite Q500; queda debiendo Q534 de
>   prueba): V-000022 fiada, abono de Q4, V-000024 pasó el límite → aprobada en Pendientes → guardada.
>   En Pendientes quedó esperando una solicitud vieja de «Julia Prueba» (Q130).
>   **Tercera ronda de Antigravity revisada** (Sonnet código + Haiku pantallas): sin cambios de lógica, pantallas OK;
>   Claude corrigió detalles (pie fijo `scroll-pb-24`, botones de 44 px, textos de 12 px, monto de cabecera) en un
>   commit aparte.
> - **Cuarta ronda asignada a Antigravity** (puntos 16–21 de `docs/ANTIGRAVITY_TAREAS.md`): ticket impreso de venta
>   fiada, «Cobrar abono» desde Caja, tema oscuro dentro del ERP, `/compras/nueva`, y lo que no se vio en pantalla
>   (modo oscuro, pestañas de Caja, bandeja de sabores). Esta vez **sí puede tocar hooks/lib/types** (no SQL ni RPC
>   nuevas). Informe esperado en `docs/ERP_CAMBIOS_SESION.md` §10.
> - **PR #9 fusionado en `main` con merge commit `53b69ce` (7-dic, noche).** La rama `erp/punto-venta` sigue viva: lo que venga va en un PR nuevo.
> - **Antigravity terminó la cuarta ronda (7-dic, noche), sin commit.**
> - **8-dic: cuarta ronda revisada y subida** (commit `ee51dc9` en `erp/punto-venta`, con el SQL 39 y
>   `ERP_CUENTAS_POR_PAGAR.md`). Sonnet: sin cambios de reglas de negocio ni de hooks/services/SQL. Haiku: pantallas
>   OK en 375/768/1024/1600 claro y oscuro. Claude corrigió la referencia del pago en el ticket fiado y «Paga todo»
>   a 44 px. **El PR #9 ya estaba fusionado: hace falta un PR nuevo** desde `erp/punto-venta` a `main`.
>   Pendientes de decisión: ocultar «Cobrar abono» según permiso; qué hacer con la venta V-000025 y el abono de Q2
>   que Antigravity creó en vivo. Quedaron sin commit `src/app/layout.tsx` y `tailwind.config.ts` (cambio de
>   fuente del 8-dic, 20:08, que no salió de esta revisión). Sin tocar: botones de 40 px en tablet (es el `Button`
>   común) y `PantallaCaja.tsx` en 180 líneas (dividir en el próximo cambio). PR nuevo: [kcutz45/evi#10](https://github.com/kcutz45/evi/pull/10).
> - **Entrega B de cuentas por pagar (8-dic, sin commit; Antigravity terminó su parte el 8-dic, falta revisarla), repartida:**
>   - **Claude (hecho):** contrato `types/porPagar.ts`, `lib/porPagar.ts`, `lib/porPagarEsquemas.ts`,
>     `services/erp/porPagarService.ts`, `hooks/usePorPagar.ts`, `hooks/useCuentaProveedor.ts`, rutas
>     `RUTA_POR_PAGAR`/`rutaCuentaProveedor`; hoja «Pagar a …» en 4 pasos con permiso del Dueño
>     (`HojaPagarProveedor`, `PasosPagoProveedor`, `RevisarPagoProveedor`, `hooks/usePagarProveedor.ts`,
>     `lib/pagoProveedor.ts`); `HojaPago` de Facturas y el pago de contado ya usan `pay_supplier`
>     (`aPagoFactura` en `lib/pagos.ts`; la boleta ahora es obligatoria en pagos de banco). `registrarPago`
>     (`register_payment`) quedó sin uso en la app.
>   - **Antigravity (quinta ronda, puntos 22–27 de `docs/ANTIGRAVITY_TAREAS.md`):** `/compras/por-pagar`, la
>     cuenta del proveedor `/compras/por-pagar/[id]`, «Anular pago», imprimir y la entrada en Compras.
>   - Revisión de Sonnet de la parte de Claude: aprobada y corregida (SIN_PERMISO propio solo al leer, CAJA_CERRADA
>     con texto de pago, autorización atada a su clave, «Cambiar el pago», sin doble envío). SQL 40 (orden fijo de
>     `supplier_statement`) aprobado por `database-reviewer` y **corrido el 8-dic**.
>   - Falta: probar la hoja en pantalla (se monta desde las páginas de Antigravity) y un pago real con permiso
>     del dueño. NECESITA_PERMISO desde `HojaPago` manda a pedir el permiso desde Por pagar.
> - (Histórico 7-dic) Siguiente paso de entonces: revisar la cuarta ronda — **hecho el 8-dic** (ver arriba).
> - **Cuentas por pagar (7-dic, diseño listo y decidido con el dueño):** `docs/ERP_CUENTAS_POR_PAGAR.md`. Hallado un
>   error de dinero: el pago a proveedor en efectivo no se liga al turno y el cuadre sale faltante.
>   **`39_cuentas_por_pagar.sql` escrito (Entrega A), revisado por `database-reviewer` y corregido (columna
>   `requested_at`, bloqueo del turno contra el cierre, huella de la autorización sin reparto ni turno, orden de
>   bloqueos al anular, solo bancos para transferencia/depósito/cheque). Corrido en Supabase el 7-dic.**
>   Probado en lectura: `supplier_payables` (Distribuidora Prueba Q2,200 vence el 11-dic; Señorial Q10,299.97) y
>   `supplier_statement`. **`pay_supplier` probado con permiso del dueño:** 6 rechazos correctos (más de la deuda,
>   efectivo de banco, sin boleta, reparto que no cuadra, documento ajeno, monto con coma); pago real de Q1 en
>   efectivo a Distribuidora Prueba (R-000011 en abono, asiento cuadrado, ligado al turno abierto de Caja 1, la
>   misma clave devuelve el mismo pago) y **anulado** con `void_supplier_payment` (pide motivo, no anula dos
>   veces, la deuda volvió a Q2,200 y el libro neto en cero). Sin probar: permiso del gerente y `CAJA_DE_OTRO`; después la Entrega B (pantallas) y cerrar `register_payment`
>   para pagos a proveedores. Ojo: el cajero con el permiso extra «pago.registrar» tiene límite 0 (no hay fila
>   en `role_limits`): cada pago suyo pide permiso al Dueño. La confirmación de transferencias pasa a ser el **41** (el 40 fija el orden de `supplier_statement`).

1. Todo lo de compras y pedidos está en `main`: PR [kcutz45/evi#8](https://github.com/kcutz45/evi/pull/8),
   fusionado con «squash» como `646d3a5 Erp/base (#8)`. La verificación de GitHub («Lint, tipos y build») pasó.
2. Estamos en la rama nueva `erp/punto-venta`, sin cambios, todavía **sin subir** a GitHub.
3. **Fase 4, punto de venta y caja**: diseño listo en `docs/ERP_VENTAS.md` con las decisiones del dueño
   (el dueño puede cuadrar su caja, sin existencia se bloquea, una sola caja).
4. **Parte A hecha, sin commit**: `supabase/erp/31_punto_venta.sql` (revisado por `database-reviewer` y
   corregido), `services/erp/ventaService.ts`, `services/erp/cajaService.ts`, `lib/ventaSchemas.ts`,
   `types/ventas.ts`. SQL 31 **corrido** en Supabase (3 de diciembre de 2026).
5. **Parte B hecha, sin commit**: `/caja` abre la caja contando billetes y monedas (con confirmación) y muestra
   el turno: ventas, total, anuladas, lo cobrado por forma de pago (solo si la base lo manda: cierre a ciegas)
   y la lista de ventas. Archivos: `hooks/useCaja.ts`, `hooks/useConteo.ts`, `lib/conteoCaja.ts`,
   `lib/formasPago.ts`, `components/erp/caja/turno/*`. El conteo es una ventana ancha con tarjetas
   (`Hoja amplia`); sin moneda de 1 centavo. Al abrir, lleva a `/vender`.
6. **Parte C hecha, sin commit**: `/vender` con buscador (lector o texto, ↑ ↓ Enter, F2), ticket (suma si se
   repite, −/+/escribir, quitar con confirmación, precio por escala), avisos dorados sin precio o sin
   existencia (bloquea «Cobrar» y ofrece «Ajustar existencia» a quien puede) y cobro en efectivo con vuelto
   (F9, Exacto/Q50/Q100/Q200, resultado «Venta V-…»). Archivos: `lib/ticketVenta.ts`, `hooks/useVender.ts`,
   `useTicket.ts`, `useBuscadorVenta.ts`, `useCobroVenta.ts`, `useAtajosVenta.ts`, `components/erp/vender/*`.
   Probado en PC, tablet y celular **sin cobrar**: ningún producto tiene existencia en la Tienda todavía, así
   que una venta real queda pendiente (con permiso del dueño; se anula hasta la parte F).
7. **Rediseño: vender por producto madre (programado, sin commit; SQL 32 corrido y probado en navegador el
   4 de diciembre de 2026 sin cobrar)**: búsqueda, ventana, pregunta con teclas, repetir, F4/F6/Supr, forma A,
   pasar/quitar por línea y celular, con Bom Bom (13 bolsas en Tienda). Pendiente: la Bodega todavía no es
   vendible (Coca sale «Sin existencia») y una venta real con permiso.
   **Simplificado el mismo día** (estudio §14): «qué y cuántas» como en papel (`3d`, `5u`, `2f`), escala por
   madre y forma A solo si conviene al cliente; se quitaron pregunta, F4, F6, Supr y repetir (se borraron
   `useEscaneo`, `useAvisoEscaneo`, `PreguntaPresentacion`, `BarraEscaneo`, `lib/escaneoMadre.ts`; nuevo
   `lib/entradaVenta.ts`). Probado en PC y celular sin cobrar; la Bodega ya es vendible.
   **Combos programados** (estudio §15, «Cómo quedó»; `33_combos.sql` **corrido** y probado en navegador el 4 de diciembre de 2026
   sin cobrar: combo de prueba con Bom Bom, extra suelto aparte, tope y combo incompleto; el combo de prueba quedó terminado).
   **Primera venta real: V-000001, Q20.00 en efectivo** (combo «Combo prueba Bom Bom 2»: 2 bolsas pagadas + 1 de
   regalo; el cupo bajó a 0, el combo dejó de salir en Vender y quedó terminado): combo con
   regalo y cupo («Pagá 6, llevá 1») y combo de precio fijo para liquidar («3 por Q25»), con topes. Se
   administran en `/productos/combos`; activar y sumar regalos solo lo hace el Dueño. En `/vender` salen
   como botones bajo el buscador. Nuevos: `lib/ticketCombo.ts`, `lib/cobroTicket.ts` (el total y el payload
   salieron de `lineasMadre.ts`), `lib/comboSchemas.ts`, `lib/comboBorrador.ts`, `services/erp/comboService.ts`,
   `hooks/useCombos.ts`, `hooks/useCombosVenta.ts`, `components/erp/combos/*`, `HojaVenderCombo`,
   `ComboEnTicket`, `CombosDisponibles`.
   **Sabores y primera factura real (4 de diciembre de 2026, sin SQL nuevo)**: la ficha del producto tiene
   «Sabores» (se escriben separados por coma; el primero le pone nombre a la variante con que nació; se
   insertan directo en `product_variants`, que RLS deja con `catalogo.editar`). La recepción, los pedidos y
   las bonificaciones, el inventario inicial y los ajustes, mermas y traslados piden el sabor por línea
   («Lo mismo» hereda el de la línea; lo disponible es el del sabor). Inventario, Kardex y la ficha
   suman todos los sabores y pesan el costo por existencia. Pendiente menor: líneas de pedido de un sabor
   archivado no se pueden recibir (no se avisa por nombre). Nuevos: `lib/sabores.ts`,
   `services/erp/saborService.ts`, `SaboresProducto`, `SelectorSabor`. Datos reales: producto
   «Golosina Señorial Q1» (P-000007, Unidad Q1, Docena Q12, 16 sabores), proveedor «Señorial» (NIT CF,
   factura) y la recepción de su factura: 1,000 docenas pagadas a Q10.30 + 150 docenas de Chich BBQ
   bonificadas = 1,150 docenas en Bodega, Q10,300.00 con IVA (Q9,196.77 sin IVA; la docena sale a Q8.00).
   **«Combo Señorial» activo**: pagá 6 docenas de cualquier sabor + 1 docena de regalo de cualquier sabor,
   cupo 75 (la mitad de la bonificación). **Venta real V-000002, Q72.00 en efectivo**: 2 Chbx BBQ + 2 Chich BBQ +
   2 Maní Jap pagadas y 1 Tortllama de regalo; el cupo quedó en 74 y la Bodega en 1,143 docenas.
   Falta registrar la factura de Señorial en Compras registradas. Siguiente: el SQL de escala por madre en `confirm_sale`. Estudio y
   simulación en `docs/ERP_PUNTO_VENTA_ESTUDIO.md` y `docs/simulacion_pos/` (`python docs/simulacion_pos/pruebas.py`; en Windows con `PYTHONIOENCODING=utf-8`).
   Madre (fija el precio) → sabores (costo, existencia, código propio) → presentaciones (factor) → precios.
   Lector: forma habitual del catálogo o pregunta «¿unidad o docena?» (teclas 1, 2, 3; «repetir en esta venta»;
   «siempre así» para quien edita catálogo); aviso «+1 docena» con «Era unidad» (F6) y «Deshacer» (Supr);
   F4 = próxima es unidad (dos veces = fija). Por nombre: ventana con presentación y cuántas de cada sabor.
   Forma A: 14 sueltas de Q1 = 1 docena Q10 + 2 unidades. Vende de todas las bodegas en orden de recorrido.
   Archivos: `lib/ticketMadre.ts`, `lineasMadre.ts`, `escaneoMadre.ts`, `madreSchemas.ts`;
   `hooks/useTicketMadre.ts`, `useEscaneo.ts`, `useAvisoEscaneo.ts`, `useVentanaProducto.ts`, `useVender.ts`;
   `components/erp/vender/HojaProducto`, `PreguntaPresentacion`, `BarraEscaneo`, `LineaMadre`, `TicketVenta`,
   `PantallaVender`. Se borraron `useTicket.ts` y `LineaTicket.tsx`. Falta
   marcar la docena de golosinas como surtida, las bodegas como vendibles con su `pick_order`, y probar.
8. **Rediseño Apple/Vercel + POS dual (5 dic 2026, sin commit):** tipografía `Inter` + `JetBrains Mono`,
   paleta neutra claro/oscuro y alineación de tablas; `/vender` suma cantidad bidireccional (`5 coca` / `coca 5`),
   `F6` Promos en ventana amplia, bandeja multi-presentación/multi-sabor con `Tab` continuo, cambio/borrado
   rápido en ticket y `F7` Resumen agrupado por producto madre con copia para WhatsApp.
9. **Fase 4 — Parte D (hecha, sin commit):** cobro multi-pago (**Efectivo, Tarjeta, Transferencia, Mixto**)
   en centavos, vuelto exclusivo en efectivo, cuentas bancarias desde `/caja/cuentas`, cliente por NIT (`F8`,
   barra superior destacada y solicitud única al agregar el 1.er ítem) y recibo «Cobro listo» alineado por prioridad.
10. **Fase 4 — Parte E + pruebas de estrés (5–6 dic 2026, sin commit):** `/caja` unificado en 3 pestañas por
    permiso (**Turno actual · Turnos y arqueos · Cuentas y bancos**), cierre a ciegas en 3 pasos, `Q1` movido
    a Monedas (sin `Q0.01`), **Gestión de efectivo** y tono formal en Caja/Cuentas. Se corrieron 21 pruebas
    adversarias y se corrigieron 5 fallos reales (carrera `Enter` en `F8`, carga asíncrona de bancos en Mixto,
    aviso de faltante al cambiar presentación masiva, tono visual de `ListaVentasTurno` y códigos con espacios).
11. **Fase 4 — Parte F (6 dic 2026, sin commit):** anulación de venta con motivo obligatorio desde `/caja`
    (`void_sale` vía `HojaAnularVenta`) e impresión/reimpresión de comprobante térmico **80 mm** desde «Cobro
    listo» (`/vender`, sin equivalencia en unidades base) y desde `ListaVentasTurno` (`/caja`) con `Ticket80mm`.
12. **Historial de ventas y arqueos aprobados — Entrega 1A (6 dic 2026, sin commit):** `/caja` suma la pestaña
    **Registro de ventas** (`PanelVentasCaja`, `HojaDetalleVenta`, filtros por período/estado/NIT/número, KPIs,
    reimpresión 80 mm y anulación si pertenece al turno abierto) e incorpora en **Turnos y arqueos** el
    **Historial de arqueos aprobados** (`PanelArqueosCaja`, `HojaDetalleTurno` con conteos por denominación,
    movimientos de efectivo y ventas). 6/6 pruebas adversarias (`stress_test_historial.cjs`), 7/7 Parte F y
    21/21 Fase 4 en verde.

## 1. Qué está hecho

| Módulo | Pantallas | SQL |
|---|---|---|
| Marco y empresas | Barra lateral, selector de empresa, panel, crear empresa | 01, 13 |
| Catálogo | Productos, nuevo producto en pasos, ficha, listas de precios, categorías, códigos y etiquetas, combos | 14–18, 33 |
| Inventario | Existencias, inventario inicial, ajustes/mermas/traslados, Kardex, lotes pendientes | 03, 11, 19 |
| Compras | Proveedores (con régimen y días de pedido), recibir mercadería paso a paso (con bonificaciones y desglose de unidades), registrar compra, facturas, papeles pendientes, anular compra y anular entrega | 06, 11, 20, 21, 27, 28 |
| Pedidos a proveedores | Calendario semanal, nuevo pedido paso a paso, «Por llegar», recibir contra el pedido, cerrar/anular, mandar por WhatsApp | 29, 30 |
| Punto de venta (`/vender`, sin commit) | Buscador PC/táctil, bandeja multi-sabor/presentación, combos (`F6`), resumen (`F7`), cliente NIT (`F8`) y cobro multi-pago (`F9`) | 31, 32, 33 |
| Caja y cuentas (`/caja`, `/caja/cuentas`, sin commit) | Turno actual, apertura/cierre a ciegas, registro histórico de ventas/tickets, historial de arqueos aprobados, gestión de efectivo y cuentas por permisos | 10, 22, 24, 31 |
| Reporte del contador | `/reportes-erp`: IVA del mes, libro de compras, movimientos, pagos, saldos al cierre, CSV, imprimir, corregir IVA de una factura | 25, 26 |

## 2. Cómo se usa cada pantalla

### Compras (`/compras`)
1. **Recibir mercadería** (`/compras/recibir`), en 4 pasos: ¿Quién la trajo? → ¿Dónde la guardás? (tienda o
   bodega) → ¿Qué llegó? (presentación, cantidad, costo, lote; «Agregar bonificación» en el mismo ticket) →
   **Revisar y guardar**: tarjeta grande «Entra a Tienda/Bodega», unidades que entran por producto, total,
   aviso si hoy ya se recibió del mismo proveedor y casilla «Sí, los revisé» si algún costo se ve raro.
   Quitar una bonificación pide confirmación. Cada línea muestra «Vas a recibir: … = 612 bolsas».
2. **Registrar compra**: se elige la recepción y se anota el papel con el total que dice. Si es régimen general
   y factura, EVI separa el 12 % de IVA. Compara con lo recibido en bodega y antes de guardar abre «¿Todo
   bien?» con de qué cuenta sale el dinero. Sin número → `PEND-…` para después.
3. **Facturas / compras registradas**: cabecera con números (deben, vencidas…), filtro por pestañas, buscador
   y grupos por mes. «Te faltan N papeles por anotar» lleva a completarlos.
4. **Anular compra** (dueño o gerente): pide motivo y qué pasa con la mercadería (se queda o sale). Sus pagos
   se anulan y el IVA se revierte. No se puede con mes cerrado, pagos compartidos, caja cerrada o notas de crédito.
5. **Anular entrega** (en «Papeles que faltan»): para una entrega que no llegó.
6. **Proveedores**: al escribir un NIT que ya existe avisa «Ese NIT ya es de «…»» con «Abrir ese» (en la
   recepción, «Elegir ese»), y no deja guardar el duplicado.

### Pedidos (`/compras/pedidos`)
- Cabecera compacta con números (toca pedir hoy, llegan hoy, por llegar, atrasados), semana, «Para hoy» y
  «Por llegar». Los días de cada proveedor se ponen en su ficha («¿Cómo le pedís?»).
- **Nuevo pedido** (`/compras/pedidos/nuevo`): proveedor → cuándo llega → qué le pedís (con bonificaciones) →
  revisar. Avisa si ya hay un pedido abierto con ese proveedor. Números `PE-000001…`.
- Al guardar se abre **«Pedido guardado: mandalo»**: mensaje escrito y editable, WhatsApp del proveedor (8
  dígitos → se le pone 502), «Abrir WhatsApp» (`wa.me`) o «Copiar». EVI nunca envía solo. «Mandar» en cada
  tarjeta lo vuelve a abrir; si ya llegó una parte, pide solo lo que falta.
- **Recibir** desde la tarjeta trae lo que falta del pedido. **Cerrar lo que falta / Anular pedido** pide motivo.
- «Cancelar» en los asistentes pregunta «¿Salir sin guardar?» si ya se anotó algo.

### Cuentas de dinero (`/caja/cuentas`)
- **Agregar cuenta**: banco (últimos 4 dígitos) o efectivo, con saldo inicial.
- **Movimiento** (en cada tarjeta): ventana de esa cuenta en 4 pasos (¿sale o entra? → motivo → cuánto → confirmar).
- Ningún saldo se corrige «porque sí»: todo cambio lleva motivo y queda en el libro.

### Reporte para el contador (`/reportes-erp`)
- Mes con ‹ ›. Arriba IVA a pagar, compras y ventas. Aviso si faltan papeles. Libro de compras con «Falta
  papel» y «Sin IVA · Corregir» (SQL 26). CSV e Imprimir.

## 3. Errores que cometimos (no repetir)

| Error | Qué pasó | Regla desde ahora |
|---|---|---|
| Corregir saldo sin motivo (SQL 23) | El contador no sabe qué pasó con el dinero | Todo cambio de dinero lleva motivo (SQL 24) |
| Ventana de movimiento como pantalla aparte | Se perdía el contexto de la cuenta | Acciones cortas = ventana emergente |
| Montos sin comas | No se distinguía 3000 de 3,000 | Campos de monto usan `escribirMonto` |
| `88,50` se leía como 8850 | Coma decimal tomada como de miles | `leerMonto`/`leerNumero` la rechazan con `AVISO_COMA` (`lib/formatCurrency.ts`). Nunca `Number()` directo |
| Jerarquía débil | Lo importante se perdía | Una pregunta por paso, el dato clave grande arriba |
| `text-mint-ink` sobre `bg-mint-soft` | Ilegible en modo oscuro | `text-mint-ink dark:text-mint-dark` |
| Pantallas angostas en PC | Se desperdiciaba espacio arriba y a los lados | Contenido a todo lo ancho; cabecera compacta `CabeceraPantalla` con los números |
| Columnas `lg:` dentro del panel del asistente | A 1024 px el panel mide poco y todo se desborda | Dentro de asistentes usar `xl:` para varias columnas |
| `flex-1` dentro de un `flex-col` | El buscador quedó de 20 px de alto | `flex-none xl:flex-1` |
| `<h1>` dentro de `<p>` | HTML inválido, error de hidratación | Contenedor `div` |
| Factura guardada con IVA Q0 | Se perdían Q1,925.86 de crédito | Se corrige con SQL 26, nunca editando tablas |
| Tipos viejos en `.next/types` | tsc falla tras borrar una ruta | Borrar esa carpeta en `.next/types` |
| Clases Tailwind inexistentes (`min-w-208`) | No aplican y no dan error | Escala o valores `[52rem]` |
| Quitar bonificación con un toque | Se borraba sin querer | Lo que borra algo pide confirmación en el mismo lugar |
| Cancelar a medio llenar | Se perdía todo sin preguntar | `CancelarConAviso` (falta: la barra lateral no pregunta) |
| Fusionar el PR con «squash» | `main` no reconoce los commits de la rama: el siguiente PR desde ella mostraría todo otra vez | Fusionar con **«Create a merge commit»**, o rama nueva desde `main` después de cada fusión |
| Teléfono de 9 dígitos tomado como válido | `wa.me` abría un número malo | `numeroWhatsApp`: 8 dígitos (+502) o 10 o más; si no, aviso |
| Informes de Codex sin revisar | Dijo que faltaba índice único de NIT (sí existía) y otras falsas alarmas | Verificar cada hallazgo de Codex en el código antes de actuar |

## 4. Líneas de diseño (resumen)

- **Paleta**: violeta `primary`, menta `mint` = dinero/positivo, dorado `gold` = avisos suaves (nunca rojo),
  `fuerte` para botones principales. Solo tokens, nunca hex.
- **Paso a paso** para formularios (al usuario le gusta): `RielPasos` + `BarraAccionesPaso`, una pregunta por
  paso, el último paso es «Revisar y guardar» con lo importante grande.
- **Avisos que no bloquean** (dorados) para lo que parece raro o repetido; **bloquear** solo lo que la base
  rechazaría (NIT duplicado, coma decimal, cantidades vacías).
- **Ventanas emergentes** (`Hoja`) para acciones cortas, con confirmación y resultado en la misma ventana.
- **Pantallas anchas** en PC; una columna en celular. Probar a 1024 px y a 1600 px, y en celular.
- **Siempre** estado de carga, vacío y error (con «Reintentar»). Errores sin perder lo escrito.
- **Textos** en voseo de Guatemala, moneda `Q1,250.00`. Todo usable con teclado. Revisar en modo oscuro.

## 5. Cómo trabajamos

- **Git**: el usuario pide los commits y el push (no hacerlos sin que lo pida, aunque AGENTS.md diga que no
  se hagan: su pedido manda). Una rama por fase (`erp/punto-venta` ahora). Mensajes en español estilo
  `feat(erp): …`. `gh` **no** tiene sesión en la computadora: el PR lo crea el usuario en su navegador, o
  que corra `gh auth login`. Al fusionar: «Create a merge commit».
- **Modelos** (para ahorrar tokens): Haiku lo mecánico, Sonnet componentes simples y revisores
  (`database-reviewer`, `typescript-reviewer`), Opus diseño, SQL contable e integración. Codex para pruebas de
  usuario y búsqueda de errores (ver memoria `codex-delegation`).
- Cada SQL nuevo pasa por `database-reviewer` antes de que el usuario lo corra en el SQL Editor de Supabase.
- **Editar archivos con tildes**: scripts de Python en el scratchpad (no heredoc por stdin) con
  `assert old in s` antes de reemplazar.
- Reglas del código: archivos ≤ 200 líneas, funciones ≤ 40, sin estilos en línea, sin hex, sin `any`,
  constantes en `lib/constants.ts`, cabecera PROPÓSITO / POR QUÉ EXISTE / DEPENDE DE / USADO EN.
  Arquitectura: services → hooks → lib (puras) → components (solo props).
- Antes de terminar: `npx tsc --noEmit` y `npm run lint` en verde, y probar en el navegador de la app
  (`localhost:3000`). **Crear datos de prueba solo con permiso** del usuario y anularlos después.
- Al final de cada tarea: resumen en español de qué archivos cambiaron y por qué.

## 6. Lo que falta, paso a paso

### Pendientes chicos de compras y dinero
1. Probar **Descargar libro de compras** e **Imprimir** con el contador.
2. **Notas de crédito de proveedores** y restarlas del IVA en el reporte (hoy es bruto).
3. Aviso si «Saldo al empezar» ya se usó en una cuenta.
4. Mensaje claro en el reporte cuando falla por permisos o falta un SQL (hoy dice «Revisá el internet»).
5. Pedidos: imprimir o PDF; guardar en el proveedor el número corregido en «Mandar»; preguntar antes de salir
   por la barra lateral con un asistente a medio llenar.
6. Pedidos B: **sugerencia de qué pedir** (mínimo + lo vendido): después del punto de venta.

### Fase 4 — Punto de venta y caja (completa sin commit)
7. **Hecho (sin commit):** abrir caja con conteo, vender con lector/teclado/táctil, cobro multi-pago (efectivo, tarjeta, transferencia, mixto) y cliente por NIT.
8. **Hecho (sin commit):** cierre a ciegas en 3 pasos, cuadre, gestión de efectivo y pestañas por permisos en `/caja`.
9. **Hecho (sin commit):** anulación de venta con motivo desde `/caja` (`void_sale`) e impresión/reimpresión de ticket térmico 80 mm.

### Fase 5 — Clientes y cobros
10. Clientes con crédito, abonos y estado de cuenta.
11. Pagos a proveedores (cuentas por pagar): diseño en `docs/ERP_CUENTAS_POR_PAGAR.md`.

### Fase 6 — Dueño
12. Pendientes del dueño (autorizaciones), límites por rol, miembros.
13. **Cierre de mes** (`close_period`): después de cerrar, el reporte de ese mes ya no cambia.

### Fase 7 — Reportes
14. Ventas del día, Kardex, existencias bajas, por vencer, cuentas por cobrar y pagar.
15. Libro de ventas para el contador cuando haya ventas con FEL.

### Fase 8 — Limpieza
16. Borrar pantallas, servicios y tipos de EVI personal.

## 7. Siguiente paso concreto: pruebas visuales + mejoras operativas POS/Caja y Fase 5

Fase 4 (Partes A–F) quedó implementada y verificada con `lint`, `tsc` y pruebas unitarias adversarias (pendiente de prueba visual/impresión en navegador `localhost:3000` y de commit):

1. **Mejoras operativas acordadas sobre Ventas y Caja:**
   - **Hecho (sin commit, Entrega 1A):** historial visible de arqueos aprobados (`cuadrada`) y registro histórico de ventas y tickets en `/caja` (ver detalle, movimientos y reimprimir 80 mm).
   - **Pendiente (Entrega 1B):** cola de confirmación de transferencias bancarias + conciliación con alertas de Gmail (requiere SQL nuevo: será `41_confirmacion_transferencias.sql`; el 39 es cuentas por pagar y el 40 el orden del estado de cuenta del proveedor: el 35 es el cierre a ciegas, el 36 los miembros, el 37 el personal con PIN y el 38 el fiado).
   - **Miembros (7-dic-2026):** pantalla /miembros con `36_miembros.sql`. La persona se registra en /registro y confirma su correo; el Dueño la agrega por correo con un rol y puede quitar o devolver roles. Pendiente: probar la vista del cajero (cierre a ciegas) con un usuario cajero.
   - **Personal con teléfono y PIN (7-dic-2026):** `37_personal_pin.sql` + ruta `/api/erp/personal` (llave de servicio `SUPABASE_SERVICE_ROLE_KEY` en `.env.local`, solo servidor). El Dueño crea al cajero en Miembros (nombre, teléfono, PIN de 6, rol) y le da permisos extra sueltos; el cajero entra en /login con «Soy personal de tienda». Correo interno `502XXXXXXXX@personal.evi.invalid` (lib/personal.ts). Reglas: la cuenta es de la empresa que la creó (`evi_company`); nadie cambia el PIN de un Dueño ni el propio; dar «Cuadrar caja» o «Ver reportes» como extra le abre los totales (anula el cierre a ciegas para esa persona). Riesgo aceptado: 10^6 PIN, frena el límite de intentos de Supabase Auth por IP. Pendiente: personal en varias empresas (hoy solo en la que lo creó); probar en vivo con la llave puesta.
   - **Cierre a ciegas (7-dic-2026, decidido con el dueño):** el cajero al cerrar ve solo «Caja cerrada» y lo que contó; en el Registro de ventas ve solo su turno abierto y sin totales; cerrado en la base con `35_cierre_a_ciegas.sql` (RLS + `sale_payment_methods` + `sale_ticket_payments`). Límite conocido: pidiendo los tickets uno por uno podría rearmar el efectivo; el control es que no sea inmediato ni se vea en pantalla. Ver turnos cerrados o reimprimir tickets de turnos cerrados queda para gerente, contador o dueño.
   - **`34_correcciones_venta.sql` (revisado por `database-reviewer`; corrido en Supabase el 6-dic-2026 y probado sin crear ventas: 2+1 bolsas de Bom Bom toman la escala de 3, `scale_qty` del cliente se ignora, el reporte trae `regimen`. Falta probar la activación de combos con un Dueño de empresa que no sea dueño general):** combos los activa el Dueño de la empresa (`app.require_company_owner`); escala por producto madre en `confirm_sale` (`scale_qty` lo calcula el servidor; rechaza NaN/Infinity); `regimen` del proveedor en el reporte del contador (`lib/reporteContador.ts` ya no marca «Sin IVA · Corregir» en Pequeño Contribuyente).
   - **Revisión de las pantallas de Antigravity (7-dic-2026, Haiku pantallas + Sonnet código):** arreglados los 3 ALTO de cobro: (1) el buscador y los combos usan la lista de precios del cliente, y un cliente con otra lista solo se elige con el ticket vacío (`useVender`); (2) la hoja de cobro no se cierra mientras cobra y la clave de idempotencia no depende de los pagos (`CLAVE_REUTILIZADA` → «ya se guardó»); (3) `ticketService` e `historialCajaService` muestran error en vez de datos incompletos. Después (7-dic): «Agua 500» ya no es cantidad (`MAX_CANTIDAD_SUFIJO` = 99 sin «x»); la clave del cobro se reinicia al vaciar el ticket (riesgo conocido: si se pierde la respuesta de una venta guardada, el cajero vacía y arma un ticket idéntico, sale otra venta; se ve en el Registro); `useCaja.ejecutar` ignora el doble toque; quitar línea, vaciar, «Resto» y quitar pago se alcanzan con Tab; `useHistorialVentas`/`useHistorialTurnos` devuelven `cortado`. Lo visual quedó para Antigravity en `docs/ANTIGRAVITY_TAREAS.md` (7 puntos, incluido el aviso de historial cortado). Revisión de su entrega (7-dic, Haiku en pantalla + Sonnet en código): lo visual quedó bien en los 4 tamaños; pero cambió la regla de archivar cuentas (`TarjetaCuenta`), pasó los textos de caja a tono contable y no hizo el punto 7. Devuelto como «Segunda ronda» (puntos 8–11) en el mismo archivo. Pendiente mío: revisar en carga limpia el error de consola «Should have a queue».
   - **Cierre a ciegas estricto (sin hacer, decisión del dueño):** cualquier miembro puede leer `payments`, `cash_movements` y `sales` del turno abierto (RLS por `is_member`) y `cash_session_summary` le da al cajero el total vendido y la lista. Cerrarlo exige limitar esa lectura y cambiar `historialCajaService` y `ticketService`.
2. **Fase 5 — Fiado a clientes (7-dic-2026, en curso, sin commit):**
   - **Decidido con el dueño:**
     - se fía solo a clientes con límite (límite 0 o bloqueado = `SIN_CREDITO`, no se puede autorizar);
     - si la venta pasa el límite, el Dueño la autoriza en Pendientes;
     - los abonos se cobran en Caja o en Clientes y pagan primero la venta más vieja;
     - en efectivo entran al turno abierto de quien cobra (si no hay turno, `ABRI_CAJA_PARA_COBRAR`);
     - transferencia y depósito piden número de boleta;
     - clientes **sin NIT**: con solo el nombre, se completan después (NIT, teléfono, dirección); se les puede fiar; nunca al «Consumidor final» genérico.
   - **`38_fiado_clientes.sql`:** revisado por `database-reviewer` (dos rondas). Corrido en Supabase el 7-dic (versión final, con fecha fija del genérico, nombre genérico en `save_customer` y revoke de `try_uuid`). Si da *deadlock*, cerrar las pestañas de la app y repetir.
     - Redefine `confirm_sale` (copia de 34 con los chequeos «38»). Si alguien vuelve a correr 34, hay que correr 38 otra vez.
     - El genérico es «el CF más viejo sin archivar»: el trigger impide archivarlo, cambiarle el NIT o insertar un CF con fecha vieja.
     - Límite, plazo y bloqueo: solo el Dueño (trigger y `set_customer_credit`).
     - El cajero ve los abonos sin montos (cierre a ciegas).
   - **App (hecho y probado en vivo el 7-dic en Deposito Kandy con «Cliente de prueba EVI»: V-000022 fiada Q10, abono Q4 en efectivo, V-000024 de Q528 pasó el límite → aprobada en Pendientes → «Ya aprobó» la guardó):**
     - `/clientes`: lista con deudores primero, búsqueda y alta sin NIT;
     - `/clientes/[id]`: debe, vencido, fiado disponible, ventas pendientes, abonos, Abonar, Datos y Fiado (solo el Dueño);
     - `/pendientes`: aprobar o rechazar con nota;
     - Vender: el alta rápida acepta clientes sin NIT (`save_customer`); `esConsumidorFinal` ahora significa «el genérico».
     - Vender al fiado: «Fiar a …» en la hoja de cobro (`HojaFiado`); si pasa el límite pide permiso y guarda la autorización en `useCobroVenta` (cerrar la hoja no la pierde); la hoja final muestra «Queda fiado».
   - **Pendiente:**
     - El ticket impreso no dice «fiado» ni el saldo.
     - Atajo «Cobrar abono» en Caja.
     - Fiado + descuento o bajo costo: esas autorizaciones no se piden solas.
     - `decide_approval` no deja que el Dueño de empresa apruebe lo que él mismo pidió (solo el dueño general): si el Dueño vende al fiado de más, conviene que suba el límite.
     - Devoluciones sobre ventas fiadas (cuando existan) deben bajar `amount_paid` o `total`; si no, la deuda por ventas y `customer_balance` se separan.
     - Cuentas por pagar a proveedores.

## 8. Qué sirve de Alegra según la lógica de EVI (11-dic-2026)

Filtro usado: lo que respeta las reglas que ya decidimos (cierre a ciegas, todo por RPC con clave de intento,
todo cambio de dinero con motivo, permisos del Dueño en Pendientes, paso a paso, dorado y nunca rojo, EVI
nunca envía nada solo) y sirve a una **abarrotería de Guatemala** (SAT/FEL, IVA 12 %, NIT o CF).
Detalle de cada idea en `docs/ALEGRA_ESTUDIO.md`.

### 8.1 Ya está en EVI (no copiar)

| De Alegra | En EVI |
|---|---|
| Barra con submenús, buscador global, botón «+» | Hecho el 11-dic (`6378cc2`) |
| Bodegas y transferencias | Ubicaciones tienda/bodega y traslados (TR-) |
| Listas de precios | Listas (Público, Mayorista…) con escalas por cantidad: más que Alegra |
| Variantes | Sabores con existencia y costo propios (falta talla y color, ya anotado en Fase 2) |
| Pago al crear la venta, pago combinado | Cobro multi-pago (`F9`) y «Fiar a …» en la misma hoja |
| Clientes con crédito y estado de cuenta | Fiado con límite, abonos a la venta más vieja, Pendientes si pasa el límite |
| Turnos de caja | Abrir con conteo, cierre a ciegas, cuadre, movimientos con motivo |
| Asiento contable automático | Libro cuadrado en pagos, compras y anulaciones |
| Bandeja de entrada / Mis tareas | **Pendientes** ya cumple ese papel: no hacer otra bandeja |

### 8.2 Sirve y encaja (hacer, en este orden)

| # | Idea | Por qué encaja con EVI | Cuidado |
|---|---|---|---|
| 1 | ✅ **Hecho 11-dic (sin commit):** `FranjaNumeros.tsx` + `lib/cifrasDetalle.ts`. Detalle de venta en Caja: Total · Pagado · Todavía debe (o Vuelto) · Descuento; anulada sin color. Ficha del producto: Hay (dorado si está bajo el mínimo) · Precio desde · Con precio · Escalas. Falta: la factura de compra no tiene pantalla de detalle (la tarjeta ya dice «Debés») · **Franja de números en el detalle** (Total · Pagado · Debe) y estado en etiqueta | `CabeceraPantalla` ya pone números arriba; falta en el detalle de venta (Caja), factura de compra y ficha de producto | Estados con `mint`/`gold`; «Vencido» en dorado, nunca rojo. Al cajero no se le muestran totales del turno |
| 2 | ✅ **Hecho en Nuevo producto 11-dic (sin commit):** botón en el paso Revisar; el asistente vuelve a empezar (vuelta nueva = clave de intento nueva) con tipo, unidad, categoría y la presentación de 1 del anterior, y avisa «X quedó creado». `BaseProducto`/`baseDe` en `useFormaProducto`, `secundario` en `BarraAccionesPaso`. **Probado en vivo 11-dic con permiso del dueño:** «PRUEBA EVI 1 borrar» con «Guardar y crear otro» → aviso, el siguiente arrancó con tipo, Bebidas, Botella y presentación «Botella»; «PRUEBA EVI 2 borrar» con «Crear producto» → dos productos distintos (sin choque de clave). **Los dos quedaron archivados.** Falta en Inventario inicial · **«Guardar y crear otro»** en Nuevo producto e Inventario inicial | Cargar el catálogo de una tienda son cientos de productos | El último paso sigue siendo «Revisar y guardar» |
| 3 | **Crear categoría desde el selector** («+ Nueva categoría» sin salir del producto) | Mismo patrón que «crear proveedor» dentro de Recibir | Solo quien edita categorías |
| 4 | **Ficha del producto con atajos**: «Vender este», «Pedir este» (abre pedido con su proveedor), «Ajustar» | Ya hay Kardex y pedidos; une las piezas | — |
| 5 | **Inicio en dos etapas**: pasos de arranque (productos, inventario inicial, abrir caja, agregar a tu equipo) hasta la primera venta, después tablero | La empresa nueva hoy cae en tarjetas sin guía | El tablero con dinero solo para Dueño/gerente/contador (cierre a ciegas) |
| 6 | **Ventas en espera** (pestañas «Venta 1, Venta 2» en Vender) | En la tienda hay cola: alguien olvida algo y el siguiente ya está | Cada pestaña con su propia clave de intento; no mezclar clientes ni listas |
| 7 | **Devoluciones en ventas** (nota de crédito) | Ya está anotado que las devoluciones sobre fiado deben bajar la deuda; hoy solo existe anular toda la venta | SQL nuevo con motivo, permiso y reverso de existencia y caja del turno |
| 8 | **Notas de crédito de proveedores** | Ya está en «Pendientes chicos» (#2); Alegra las tiene dentro de Gastos | Restarlas del IVA del reporte |
| 9 | **Recordatorio de cobro por WhatsApp** al cliente fiado | Mismo patrón que «Mandar pedido» (`wa.me`, mensaje editable, EVI no envía solo) | Solo a quien cobra abonos (`cobraAbonos`) |
| 10 | **Reportes en tarjetas por tema + rentabilidad por producto** (vendido − costo = ganancia) | Fase 7; ya tenemos costo promedio por variante | Ver costos solo con permiso de reportes |
| 11 | **Hoja de atajos de teclado** («?» o Ctrl /) | Vender ya usa F6–F9 y Ctrl K; nadie los recuerda todos | — |
| 12 | **Configuración en tarjetas** (empresa y régimen, numeraciones, métodos de pago, impresora, cuentas) | Hoy esos datos están repartidos o no existen | Solo el Dueño |

### 8.3 Sirve, pero más adelante (después de Fase 7)

| Idea | Cuándo / condición |
|---|---|
| **Registrar compra desde el XML del DTE (FEL)** del proveedor | Cuando haya FEL; ahorra escribir facturas de régimen general |
| **Cotizaciones** para clientes mayoristas | Si el dueño lo pide; se convierten en venta con la misma lista de precios |
| **Gastos recurrentes** (alquiler, luz, internet) | En Cuentas de dinero, siempre con motivo y confirmados a mano |
| **Asistente con IA** | Que muestre su plan, pregunte con opciones antes de crear (como nuestros pasos) y **nunca guarde sin confirmar**; respeta permisos y cierre a ciegas |
| **Nómina** | Como «app» aparte, con conceptos de Guatemala (IGSS, IRTRA, bonificación incentivo, aguinaldo, bono 14) |
| **Kit que descuenta componentes** (canasta, caja surtida) | Es la «caja surtida» que ya está pendiente en Fase 2; distinto de nuestros combos de promoción |
| Ver el asiento contable en el detalle | Solo para el contador |

### 8.4 No sirve o choca con lo decidido

| De Alegra | Por qué no |
|---|---|
| Cierre de turno que muestra «dinero esperado» al cajero | Rompe el **cierre a ciegas**; EVI lo hace mejor: el esperado lo ve solo quien cuadra |
| POS que guarda sin internet y sincroniza después | Todo documento va por RPC con clave de intento y validación en la base; guardar sin servidor saltaría límites, permisos y existencias |
| «Venta simple» (vender sin producto) | Rompe inventario, costo y rentabilidad; si algún día, solo con permiso y motivo |
| Contacto que es cliente y proveedor a la vez | Nuestros clientes (fiado) y proveedores (por pagar) tienen reglas distintas; no hace falta mezclarlos |
| Precio base + IVA = total en la venta | En Guatemala el precio al público lleva el IVA incluido; el 12 % solo se separa en compras de régimen general (ya hecho) |
| Retenciones, centros de costo, información exógena | Son de Colombia o de empresas grandes; no para una abarrotería |
| Prueba gratis con cuenta regresiva | No es nuestro modelo |

## Ficha del producto y Comprar como carrito (24-dic-2026, sin commit)

- Ficha con pestañas (`src/components/erp/productos/ficha/`), estadísticas, historial de compras y de precios, y
  disponibilidad por presentación (`presentations.sellable`, ya existía: **sin SQL nuevo**).
- Comprar entra directo al carrito (`FilaCarrito`, `ResumenCarrito`, `PreciosAnteriores`). `ElegirTipoCompra` ya no se
  muestra; solo se usa su tipo.
- Probado con la abarrotería de muestra: las cifras de la ficha cuadran con los movimientos y la compra llega a
  Confirmar en las dos modalidades. **Falta** guardar una compra y mover un interruptor de disponibilidad.
- Corregido: un solo `enPlural` (`lib/catalogo.ts`), y `useAsyncData` ya no se da por cargado al cambiar de clave
  (al abrir se veía «Cree su primera empresa» por un instante).
- Revisión de todas las pantallas y plan por prioridad: `docs/REVISION_PANTALLAS.md`.

## Ficha del cliente (24-dic-2026, sin commit)

- Pestañas Resumen, Compras, Abonos, Datos y crédito (`src/components/erp/clientes/ficha/`). **Sin SQL nuevo**: usa
  `sales` con la regla de `35_cierre_a_ciegas.sql`.
- Quien no ve la caja no tiene la pestaña Compras: la base solo le entrega las ventas de su turno.
- Compartido con la ficha del producto: `src/components/erp/ficha/` (Pestanas, IntervaloFicha, GraficaPeriodo) y
  `usePeriodoFicha`.

## Comprar compacto y mascota nueva (26-dic-2026, sin commit)

- Tipo de compra y proveedor se cierran en una línea al elegirlos (`comprar/PasosInicio.tsx`, `SeccionPaso` con
  `cerrado`); «Cambiar» los vuelve a abrir. Producto, presentación y costo en dos renglones, y las otras
  presentaciones como botones en la misma fila.
- La mascota del acceso es la gatita del dueño, dibujada en SVG (`components/auth/mascota/`, `lib/pelaje.ts`).
- Al salir se ve la despedida con la gatita (`auth/Despedida.tsx`, `hooks/useSalida.ts`); antes aparecía por un
  instante «Todavía no tiene empresa asignada».
- Inter y JetBrains Mono se guardan en `src/styles/fuentes/` (licencia OFL incluida): el build ya no depende de Google.

## Revisión de seguridad antes de publicar (26-dic-2026)

- `tests/seguridad.mjs` (17 pruebas): sin sesión, sin empresa o desde otra empresa no se lee, escribe ni usa nada ajeno.
- **SQL 53, ya corrido por el dueño:** cierra permisos sobrantes de `money_movements` y los combos. El RLS ya impedía usarlos.
- `middleware.ts` ahora protege **todo** menos una lista corta de rutas públicas; `next.config.mjs` manda encabezados
  de seguridad y apaga el optimizador de imágenes.
- Pendiente: subir Next.js 14 a una versión con soporte (npm audit marca avisos críticos) y CAPTCHA en el acceso.
- Riesgo aceptado por el dueño: el acceso dice si el teléfono existe (con tope por conexión).

## Portada nueva (26-dic-2026)

- `/` ya presenta el ERP: titular con la gatita, recorrido animado (compre, controle, venda, decida), módulos y cierre.
- Se retiraron planes, lista de espera y textos de la aplicación anterior. `useListaEspera` y `waitlistService` quedan sin uso.
- Sin registro de visitas: la tabla `analytics_events` no existe en esta base.
- EVI publicado en https://evi-murex.vercel.app (rama `main`).

## Celular y Safari de iPhone (26-dic-2026, sin commit)

- Campos de 16 px, teclado que no se abre solo, hojas que se ajustan al teclado y fondo quieto. Detalle y lista de
  pruebas en un iPhone real: última sección de `docs/ERP_CAMBIOS_SESION.md`.

## Calendario del Dashboard (27-dic-2026)

- Bloque «Calendario» en `/panel`: siete días desde hoy, con entregas, pedidos por hacer (días del proveedor y de
  sus visitadores), pagos, cobros y vencimientos. En PC, siete columnas; en teléfono, tira de días y lista.
- Al abrir un día, cada pendiente trae su botón: Recibir, Hacer pedido, Pagar, Cobrar o Ver producto.
- Lo atrasado se muestra en hoy con «Desde …». Un pedido por hacer sale «Listo» si ese día ya se hizo.
- **No necesita SQL.** Usa la clave de bloque `hoy` (antes «Avisos», que pasó a la campana), así se puede mover y
  ocultar en «Ajustar». Cada rol ve solo sus tipos (`tiposPermitidos`); los cobros, solo Dueño y Gerente.
- Archivos: `lib/calendarioDia.ts`, `services/erp/calendarioService.ts`, `hooks/useCalendarioDia.ts`,
  `components/erp/panel/calendario/*`. Colores nuevos `lila` y `coral` en `tokens.ts` y `globals.css`.
- Revisado con datos de ejemplo a 1600, 1440 (oscuro) y 375 px. **Falta** probarlo con sesión y la base real.
- No tiene recordatorios escritos a mano: necesitarían una tabla nueva.

### Pendiente de decidir: Recibir y En ruta

El mismo pedido abierto sale en dos pantallas con nombres distintos («Pedidos abiertos» en Pedidos y «En ruta»), y
la línea de avance muestra «Entrega parcial» como si todo pedido pasara por ahí. Propuesta: una sola lista «Por
recibir» y, al abrir un pedido, cada producto con «Llegó» ya lleno. Choca con «Pedidos y En ruta van separados»
(REFERENCIAS_DISENO.md): lo decide el dueño.

## Registro de ventas (27-dic-2026)

- `/ventas` abre en «Registro»: un día a la vez (flechas o fecha), con total vendido, efectivo, tarjeta y otros, y
  por cobrar. Debajo, cada venta; al tocarla, su detalle y el comprobante para reimprimir.
- El reporte anterior quedó en la pestaña «Reporte» (`?vista=reporte`); los enlaces con período van ahí.
- **No necesita SQL.** Lo ven Dueño, Gerente y Contador. La columna «Vendió» solo la ve el Dueño (la base solo le da
  a él los nombres del equipo). Anular sigue en Caja.
- «En efectivo» es lo cobrado de las ventas de ese día, incluso si el abono llegó después; no es el cuadre de caja.
- Archivos: `lib/registroVentas.ts`, `services/erp/registroVentasService.ts`, `hooks/useRegistroVentas.ts`,
  `components/erp/ventas/*`. Revisado con datos de ejemplo a 1600 y 375 px. **Falta** probarlo con la base real.

## Formato de datos (27-dic-2026)

- Productos → «Formato de datos» (`/productos/formato`, Dueño y Gerente): cómo se escriben los nombres (primera letra
  mayúscula, todo mayúsculas, todo minúsculas o como se escriba) y el código interno (letras al inicio y dígitos).
- `supabase/erp/55_formato_datos.sql` **ya se corrió** (27-dic-2026), después del 54.
- La regla está en la base (disparadores): vale para productos, variantes, marcas, laboratorios, categorías, clientes y
  proveedores, sin importar la pantalla. No toca las presentaciones ni lo ya guardado.
- Tomado de Alegra (pedido del dueño): «Siguiente número» para empezar donde venía otro sistema, y la franja «Así se
  guardará» en Nuevo producto y en Revisar. El texto lo da la base (`preview_data_format`), no se repite la regla en la app.
- Mientras la empresa no elige, «Guía de inicio» y «Nuevo producto» muestran un aviso; todo sigue como antes.
- «SKU» ahora se llama «Código interno» en toda la app. `CampoSelect` tiene otra vez el aspecto de `Input`.
- Pruebas de la base: las nueve suites en verde. **Falta** probar con sesión, y decidir si se corrigen los nombres ya
  guardados y si clientes y proveedores también llevan código.

## Impresora de tickets, etapa 1 (28-dic-2026, publicada con el PR 28)

- Papel de 58 u 80 mm, de 1 a 3 copias e «Imprimir prueba» (`components/erp/impresion/`). Se guarda en el dispositivo (`useAjustesImpresion`, clave `evi-impresion`); no usa la base.
- Se abre en Caja («Impresora») y debajo de «Imprimir ticket» («Cambiar»), dentro de la misma ventana: dos ventanas encimadas se cierran juntas con Esc.
- El navegador no acepta «58 mm de ancho y largo libre»: usa el papel elegido en la impresora. Hay que escogerlo igual en la ventana de impresión.
- Revisado en PDF de 58 y 80 mm con dos copias. **Falta** probar en papel, en teléfono real y en iPhone. Preguntar cuándo se cobra va con los pedidos.

## Vender en pantalla grande (28-dic-2026)

- Tabla de venta (`TablaVenta`, `FilaTabla`, `CampoPrecio`), cliente en el panel derecho (`PanelCliente`, `usePedirCliente`,
  `useElegirCliente`), «Suele llevar» (`sugerenciaClienteService`) y encabezado con reloj (`DatosVenta`). El ticket dice «Atendió».
- **Precio a mano** (`lib/precioManual.ts`): hacia abajo o hacia arriba, nunca bajo el costo (SQL 59)
  (`PRECIO_MAYOR_A_LISTA`): vender más caro necesita SQL nuevo y decidir quién puede. Se borra al cambiar de cliente.
- Alta rápida de cliente con tipo de precio (solo Dueño y Gerente).
- Probado en la farmacia de muestra a 1600, 1440, 1024 y 375 px, claro y oscuro; venta V-000170 con precio bajado.
- **Falta:** un vendedor solo ve las ventas de su turno, así que sus sugerencias salen incompletas (haría falta una función en la
  base). Editar el precio en teléfono. **No publicar** «Después» ni «Pedido» del cobro sin correr antes el SQL 58.

## Fichas ordenadas y galería del Dashboard (28-dic-2026)

- `MarcoFicha` y `FranjaDatos` en cliente, proveedor y producto; `AgregarWidgets` arriba, con vista previa (`Quieto`).
- Revisado con la farmacia de muestra a 375, 1024 y 1600 px y en oscuro; las 14 secciones abren sin desbordes. No necesita SQL.
- **Falta:** las listas de clientes, proveedores y productos (orden del video «Digital Assets»).

## Correcciones de Vender y fichas (28-dic-2026)

- Vender: `DatosVenta` arriba, `usePedirCliente` abre `HojaClienteVenta` (se quitó `PanelCliente`), filas niveladas.
- Fichas: secciones en fila, `FranjaDatos` sin cortes desde 1024 px, actividad que se abre, aviso al superar el límite y «Venció», orden por día de Guatemala, abono sin «Procesando» falso.
- **Falta:** paginar productos, clientes e historial (hoy se descargan completos).

## Bajo costo, permisos por área, montos y compra atascada (28-dic-2026)

- **Vender:** bajo el costo avisa junto al precio y bloquea Cobrar; a más de la lista deja cobrar y recuerda el precio normal. SQL 59 corrido el 28-dic-2026.
- **Miembros:** permisos extra por área (`lib/permisosEquipo.ts`, `AreaPermisos`). Las pantallas ya respetan los permisos extra (`permiso:codigo`), así un cajero con «Clientes y su tipo de precio» cambia minorista o mayorista.
- **Compras:** al entrar la mercadería la revisión ya no pide productos otra vez; antes la compra quedaba atascada antes del pago.
- **Montos en columna:** `CifraTabla` (Q a la izquierda, cantidad a la derecha) en listas, detalles y tickets. En frases y totales grandes la Q va pegada.
- **Sabido:** si la conexión falla al abrir, la app dice «Todavía no tiene empresa asignada» en lugar de avisar de la conexión.
- **Compras y Proveedores, etapa 1 (28-dic-2026, local, sin SQL):** Compras = Comprar, Por recibir, Pedidos, Historial; Proveedores = Proveedores, Créditos activos, Pagos realizados. «Resumen» (`/compras`) salió del menú, la ruta sigue.
  - **Créditos activos:** por proveedor o por vencimiento (`ListaCreditos`); «Pagar» en un crédito abre con su saldo y va solo a ese documento.
  - **Historial:** sin deuda ni «Pagar» (se borró `HojaPago`); «⋯ Ver lo que le debe» lleva a la cuenta.
  - **Pagos realizados** (`/compras/pagos`): por mes; solo Dueño, gerente, contador o quien supervisa caja, porque la base no da los pagos completos a otros. Anular sigue en la cuenta del proveedor.
- **Comprar como punto de venta, etapa 2 (28-dic-2026, local, sin SQL):** `comprar/PasoPuntoCompra` (compra y pedido): buscador y `SugeridosCompra` por marcar a la izquierda; ticket a la derecha, y en teléfono en una hoja que abre la barra de abajo. Cada renglón muestra último costo, promedio y menor costo de otro proveedor (`lib/costosCompra.ts`). El promedio es de lo comprado, como en el comprobante; no es el costo promedio del inventario, que va sin IVA. El efectivo sale del saldo de la caja del pago y solo lo ve quien puede ver saldos. «Recibir» conserva `PasoArmarCompra`.
- **Etapa 3, «Realizar una compra»** (`comprar/FlujoRuta.tsx`): un pedido que nace con su compra (`purchase_orders.paid_invoice_id`). SQL 60 corrido el 28-dic-2026 (`tests/compra_en_ruta.mjs`, 49 pruebas); `hooks/useRutaDisponible.ts` activa la opción cuando la base lo tiene.
- **Revisión del cajero** (`compras/revisar/*`, `/compras/recibir?pedido=ID`): compras en ruta siempre; pedidos, cuando la persona no tiene `compra.recibir`. Permiso nuevo `compra.revisar`.
- **Sin probar en pantalla:** entrar como Cajero y guardar contra la base real (las pantallas se vieron con respuestas simuladas).
- **Publicado en el PR 29 (28-dic-2026):** etapas 1 a 3, bajo costo, permisos por área y montos en columna.
- **Faltantes pagados que no llegan:** estudio y ruta en `docs/ESTUDIO_FALTANTES_POR_RUBRO.md`. **Paso 1 hecho:** `61_faltantes_proveedor.sql` (corrido el 28-dic-2026) y `components/erp/compras/faltantes/*`. Desde Por recibir, «Lo que falta no va a llegar» abre la hoja; el saldo a favor se usa y se deshace en la cuenta del proveedor. Sin el 61 la app sigue como antes. Falta: restar notas de crédito en el reporte del contador.
- **Pendiente:** etapas 4 y 5 de `docs/PROPUESTA_COMPRAS.md`, cada una con el sí del dueño.
