# Bitácora de cambios — Rediseño Apple/Vercel, POS dual y Fase 4 Partes D–F (5–6 de diciembre de 2026)

> **Para Claude / próximos revisores:** este documento resume todos los cambios realizados sobre la rama `erp/punto-venta` (sin commit y sin tocar `.env*` ni Supabase). Se complementa con `docs/ERP_PROGRESO.md` y `docs/ERP_VENTAS.md`.
>
> **Reglas respetadas:** `npx tsc --noEmit` y `npm run lint` en verde (0 errores, 0 advertencias), sin estilos inline, sin colores hex en componentes, sin dependencias nuevas, sin modificar SQL ya corrido y sin `git commit`/`git push`.

---

## 1. Rediseño visual estilo Apple Design + tipografía tipo Vercel (pedido explícito del usuario)

El usuario pidió eliminar señales visuales «hechas con IA» (abuso de `font-black`, tintes morados en toda la app y jerarquía tipográfica invertida), tomando como referencia `vercel.com/pricing` y Apple HIG:

### Fundamentos (`layout.tsx`, `tailwind.config.ts`, `globals.css`)
- **Fuentes (`src/app/layout.tsx`, `tailwind.config.ts`):** se reemplazó `Outfit` por **`Inter`** (`--font-sans`, pesos `400/500/600/700`, con OpenType `"cv02", "cv03", "cv04", "cv11"` en `globals.css`) y **`JetBrains Mono`** (`--font-mono`, pesos `400/500/600`) para códigos, SKU, NITs y atajos (`F9`). Sin instalar paquetes nuevos (`next/font/google`).
- **Tracking y escala de pesos:** `letterSpacing` ajustado (`tighter: -0.04em`, `tight: -0.025em`, `normal: -0.011em`); eliminado el override `fontWeight: { black: '800' }`.
- **Paleta neutra en claro y oscuro (`src/styles/globals.css`):**
  - Claro: lienzo `#FAFAFA`, tarjetas `#FFFFFF`, bordes hairline 1px `#EAEAEA`, tinta `#171717`, botón fuerte `#0A0A0A` (se quitó el fondo lavanda `#F5F2FF` y bordes `#EBE5FC`).
  - Oscuro: carbón neutro `#0A0A0A` / `#121214` y bordes `#26262A` (se quitó el fondo morado `#120B24` / `#241A4D`).
  - Sombras sutiles estilo Apple y radios refinados (`card: 16px`, `tile: 10px`, `sheet: 20px`), quitando sombras neón (`shadow-glow-*`).
- **Normalización de pesos en 113 componentes ERP:** pasamos de `font-black: 284 / font-medium: 0` a `font-black: 0 / font-semibold: 304 / font-medium: 322 / font-normal: 128` para restaurar jerarquía real (`600` títulos/cifras, `500` botones/etiquetas/badges, `400` cuerpo/ayudas/inputs).
- **Título raíz:** actualizado en `src/app/layout.tsx` a `EVI — Gestión comercial y punto de venta`.

### Componentes base y de estructura corregidos
- `src/components/erp/CabeceraPantalla.tsx`: se reemplazó el banner degradado violeta por una cabecera editorial blanca con borde 1px y se corrigió la jerarquía invertida (antes `<h1>` medía 14px dentro del breadcrumb mientras `<p>` medía 24px; ahora `<h1>` mide 24–28px `font-semibold tracking-tighter` y el subtítulo es `14px font-normal`).
- `src/components/erp/PanelInicio.tsx`: quitadas las etiquetas `Fase N` visibles al usuario final; el aviso de autorizaciones pendientes ahora enlaza a `/pendientes`.
- `src/components/ui/Button.tsx` (ahora con `forwardRef`), `Card.tsx`, `Badge.tsx` (pill limpia `rounded-full text-xs font-medium`), `Input.tsx` (altura uniforme `h-10`, valor `font-normal`), `CampoMonto.tsx` (borde visible `ring-1 ring-line`), `MontoGrande.tsx` (centavos más legibles `0.72em opacity-75`), `Hoja.tsx` y `MarcoHoja.tsx`.
- `src/components/erp/BarraErp.tsx`, `NavInferiorErp.tsx`, `MarcoErp.tsx` (añadido botón **Salir** en móvil/tablet y `print:hidden`), `Segmentado.tsx`, `SelectorVista.tsx`, `RielPasos.tsx`, `SeccionErp.tsx`, `BarraAccionesPaso.tsx`, `ModoEdicion.tsx`, `SelectorEmpresa.tsx`, `AvisoErp.tsx` (`z-[60]` sobre modales).
- `src/components/erp/compras/pedidos/SemanaPedidos.tsx` (quitado hover elevable en columnas no clickeables) y `src/components/erp/categorias/Categorias.tsx` (reemplazado `<Sparkles>` por `<Layers>`).

### Alineación de tablas y barra de filtros («todo estaba movido»)
- `src/components/erp/inventario/FilaExistencia.tsx`: el grid usaba `_auto]` en la columna `VALE`, haciendo que cada fila desplazara las 5 columnas previas según el ancho del monto (`Q0.00` vs `Q46,565.47`). Cambiado a pista fija `_9.5rem]`, agregando `tabular` y separador de miles en cantidades.
- `src/components/erp/inventario/LotesPendientes.tsx`: pista fija `_7.5rem]` en lugar de `_auto]`.
- `src/components/erp/inventario/ListaInventario.tsx`, `SelectorCategoria.tsx` y `GruposCategoria.tsx`: altura unificada `h-10` en toda la barra de filtros (`Input`, `SelectorCategoria`, `BotonAgrupar`, `SelectorVista`) y `tabular` en tarjetas KPI.

---

## 2. Simplificación y correcciones del Punto de Venta (`/vender`)

### Menos pasos confusos en mostrador
1. **Escaneo, prefijo de cantidad (`5 coca`) y selección directa por presentación (0 modales):**
   - `src/lib/entradaVenta.ts`: nuevo tipo `'sumar'` en `queHacerConEnter`, helper `esProductoSimple` y `extraerCantidad` (`"5 coca"`, `"5x coca"` → `cantidad: 5, consulta: "coca"`, dejando códigos de barras puros intactos). Si el código exacto trae variante y presentación, o el producto es simple, se suma directo al ticket. También se corrigió `saborQueCoincide` para sabores de 2 letras (`Té`).
   - `src/hooks/useBuscadorVenta.ts`: busca sin prefijo de cantidad (con fallback automático al texto completo para nombres con número como `"7 up"`) y expone `cantidad`.
   - `src/components/erp/vender/BuscadorVenta.tsx`: cada resultado muestra **botones directos por presentación con su precio** (`+ Unidad · Q20.00`, `+ Fardo · Q110.00`, o `+5 Fardo · Q110.00` al escribir `5 coca`) y pastilla `×5` en el campo. En productos de 1 sabor suma directo al ticket sin abrir modal; en productos multi-sabor abre `HojaProducto` con esa presentación ya marcada y la cantidad prellenada.
   - `src/hooks/useVender.ts` y `useVentanaProducto.ts`: ejecutan `sumarDirecto` y `elegirPresentacion`; `terminarVenta` limpia buscador y error de cobro.
2. **Controles directos en el ticket (`−`, `+` y quitar línea):**
   - `src/lib/ticketMadre.ts` y `src/hooks/useTicketMadre.ts`: nuevas funciones `sumarUno` y `quitarPiezas`.
   - `src/components/erp/vender/LineaMadre.tsx` y `TicketVenta.tsx`: en productos de 1 sabor muestra `− [cantidad] +` y botón de basura directo en la fila; en productos con sabores, el panel del sabor permite `− / +` sin cerrarse y «Quitar N» de un toque.
3. **Ventana emergente amplia paso a paso para sabores y combos (`Hoja amplia` a `max-w-5xl`):**
   - `src/components/ui/Hoja.tsx`: `amplia` creció de `md:max-w-3xl` a `md:max-w-5xl` (y `max-h-[90dvh]`) para que quepan los 16 sabores en 4 columnas sin cortarse.
   - Nuevo `src/components/erp/vender/TarjetaSabor.tsx`: tarjeta limpia donde en `0` se toca cualquier parte para sumar `+1` (sin ruido de 16 cajas `− 0 +`); al pasar a `> 0` se resalta con `ring-2 ring-fuerte`, muestra `×N` y controles `− [N] +`.
   - `src/components/erp/vender/HojaProducto.tsx`: flujo numerado dentro de la ventana emergente (**1. Elegí la presentación** → **2. Tocá los sabores** en 4 columnas con **filtro instantáneo** y **subtotal vivo en quetzales**).
   - `src/components/erp/vender/HojaVenderCombo.tsx`: ventana emergente amplia con **2 pestañas automáticas** (`1. Pagadas` → salta sola a `2. Regalo` al completar las pagadas) + filtro de sabor + 4 columnas, eliminando los 32 renglones duplicados; secciones de 1 sola opción se autocompletan solas; combos agotados aparecen deshabilitados en `CombosDisponibles.tsx`.
   - **Bugs corregidos en `ticketCombo.ts`:** `varianteCombo()` conserva `variant_id` en presentaciones surtidas cuando el ítem del combo exige un sabor fijo (evita `COMBO_NO_INCLUYE` en SQL 33); `repartir()` usa `precioDe` de la cantidad del combo antes que `precioMinimo` para no bloquear combos válidos por escalas mayoristas lejanas.
5. **Cobro en efectivo y buscador (`HojaCobro.tsx`, `PantallaVender.tsx`, `useBuscadorVenta.ts`, `ticketVenta.ts`, `lineasMadre.ts`):**
   - `billetesRapidos(total)` en `src/lib/ticketVenta.ts`: sugiere billetes útiles (Q5, Q10, Q20, Q50, Q100, Q200 y múltiplos > Q200).
   - Al elegir billete rápido, el foco pasa al botón `Cobrar` para que `Enter` confirme; etiqueta explícita `Cobrar Q… (exacto)` cuando está vacío; si falta dinero se oculta el bloque verde de vuelto.
   - `PantallaVender.tsx`: solo enfoca el buscador al cerrar modales cuando `tieneMouse()` (evita abrir teclado virtual en celular); limpia buscador y errores viejos al abrir `HojaCobro`.
   - `useBuscadorVenta.ts`: evita la doble RPC que reseteaba las flechas tras `mostrar(q, r)`.
   - `lineasMadre.ts`: `convieneMayor` evalúa la escala según los bloques armables (`Math.floor(sueltas / pres.factor)`) y `porPresentacion` no agrupa filas con distinto precio unitario.
6. **Rediseño ergonómico dual PC (`Tab` + números) / POS táctil, Promos discretas (`F6`) y Mini-Resumen + Resumen ampliado (`F7`):**
   - `src/hooks/useVentana.ts`: `ENFOCABLES` excluye `:not([tabindex="-1"])` para que `Tab` salte los botones `−`/`+` y vaya directo entre controles útiles.
   - **Ventana emergente `HojaProducto.tsx` rediseñada:**
     - `src/components/erp/vender/PasoPresentacion.tsx`: selector de presentaciones con **`Tab` natural** (`Tab` mueve entre presentaciones, `Enter`/`Espacio` selecciona), teclas **`1`–`9`**, flechas `←/→` y área táctil ≥ `44px`.
     - `src/components/erp/vender/PasoCantidadUnica.tsx`: en productos de 1 sabor (`Coca Jumbo`, `Bom Bom`), `Presentación → Tab → Cantidad → Enter`, conservando la cantidad al cambiar de presentación, con `↑/↓` y botones rápidos `+1/+5/+10` para táctil + subtotal vivo con escala.
     - `src/lib/bandejaProducto.ts` + `src/components/erp/vender/BandejaProducto.tsx`: en productos multi-sabor (`Golosina Señorial Q1`), el estado se indexa por clave compuesta `(presentacionId, varianteId)` para mezclar presentaciones y sabores sin sobrescribir ni perder stock, más botón 1-clic **`Pasar todo a …`** (`cambiarPresBandeja`) por si eligió mal la presentación antes de confirmar. Bloquea `Enter` vacío para no agregar el primer sabor por accidente.
     - `src/components/erp/vender/TarjetaSabor.tsx`: mantiene un único `<input key="cantidad">` montado siempre (sin perder el foco al cambiar de `0` a `N` para que `Tab` avance al siguiente sabor y `Enter` agregue de una vez), `↑/↓` para ajustar ±1 y toque en la tarjeta = `+1` para táctil.
     - `src/components/erp/vender/BuscadorSabores.tsx` *(nuevo)* y `src/components/erp/vender/BuscadorVenta.tsx`: buscadores ampliados (`h-11` / `h-[52px]`, ancho completo y borde de alto contraste `ring-fuerte/25`) para localizarlos de inmediato en modo oscuro; `Enter` en el filtro salta directo al primer sabor.
   - **Cambio masivo de presentación y eliminación en 1 clic en el ticket:**
     - `src/lib/ticketMadre.ts` (`cambiarPiezas`) + `src/hooks/useTicketMadre.ts` (`cambiarTodas`) + `src/components/erp/vender/LineaMadre.tsx`: botón de basura en la cabecera de todo producto madre (1 sabor o 16 sabores) para borrarlo en 1 clic, y selector de presentación clicable en toda fila (`12 × Unidad ⌄` / `Fardo ⌄`) con **`Pasar todas (N) a …`** y **`Quitar línea`**.
   - **Promociones discretas (`F6`) y armado de combos alineado al POS:**
     - `src/components/erp/vender/CombosDisponibles.tsx`: botón compacto `Promos (N) [F6]` junto al buscador que abre una **ventana emergente amplia (`Hoja amplia`)** con tarjetas de 2–3 columnas, buscador opcional y estado en vivo, dejando limpia la pantalla principal.
     - `src/components/erp/vender/HojaVenderCombo.tsx` + `src/components/erp/vender/BandejaCombo.tsx` *(nuevo)*: buscador amplio de sabores de alto contraste, bandeja viva con los sabores elegidos en `Pagadas` y `Regalo` (chips removibles y `Limpiar`) y total estimado en `Q` antes de agregar.
   - **Mini-Resumen agrupado por producto madre + Hoja de Resumen ampliada (`F7`):**
     - `src/lib/resumenVenta.ts`, `src/components/erp/vender/MiniResumenVenta.tsx`, `src/components/erp/vender/HojaResumenVenta.tsx`, `src/components/erp/vender/PanelTotal.tsx`, `src/components/erp/vender/PantallaVender.tsx`, `src/hooks/useAtajosVenta.ts`:
       - Agrupa por producto madre y presentación (`12 u · Golosina Señorial Q1` con cada sabor indentado en su línea y subtotal a la derecha, ej. `5 Chich Pic 9g`, `4 Chich BBQ 9g`, `3 Mix Chich 16g` · `Q12.00`), y muestra `1 producto · 12 u` en el contador.
       - Apartado compacto plegable debajo de `Total` + `Cobrar F9` con botón `Copiar` (WhatsApp) y `F7` para ampliar con casillas de chequeo locales.
   - **Protecciones para cajero nuevo:**
     - `src/lib/entradaVenta.ts` y `src/components/erp/vender/BuscadorVenta.tsx`: `extraerCantidad` soporta tanto prefijo (`5 coca`, `5x bom`) como sufijo (`coca 5`, `bom bom 3`), protegiendo decimales (`coca 2.5`), unidades (`14g`, `q1`) y códigos de barras; en `BuscadorVenta` tanto **`Tab`** como **`↓`** bajan el selector visible (`ring-2 ring-fuerte`) al primer resultado sin saltar a `Promos`, y **`Enter`** abre el ítem al instante.
     - `src/components/erp/caja/turno/HojaAbrirCaja.tsx`: conectado `onEnviar` a `<Hoja>` para avanzar y abrir caja con `Enter`.
     - `src/components/erp/vender/HojaCobro.tsx`: doble confirmación cuando el campo está vacío (1.º `Enter` selecciona Pago exacto y enfoca `Confirmar`; 2.º `Enter` cobra) para evitar cobros fantasmas accidentales.
     - `src/components/erp/vender/LineaMadre.tsx`: apariencia clara de selector en presentación (borde + chevron) y `tabIndex={-1}` en controles directos.

---

## 3. Fase 4 — Parte D: Tarjeta, Transferencia, Pago Mixto y Cliente por NIT (`F8`)

Sin SQL nuevo (usa `confirm_sale`, `money_accounts` y `customers` ya existentes en Supabase):

- **Servicios y tipos:**
  - `src/types/ventas.ts` y `src/types/supabaseErp.ts`: nuevos tipos `ClienteVenta`, `CustomerRow`, `CustomerInsert` y tabla `customers` en `DatabaseErp`.
  - `src/services/erp/clienteService.ts` *(nuevo)*: `buscarClientesVenta(companyId, consulta)` (por NIT o nombre, activos) y `crearClienteRapido(companyId, datos)` (maneja NIT duplicado `23505`).
- **Lógica pura (probada sin React):**
  - `src/lib/clientesVenta.ts` *(nuevo)*: `limpiarNitCliente`, `validarClienteRapido` (Zod), `borradorDesdeBusqueda`, `etiquetaCliente`.
  - `src/lib/pagosVenta.ts` *(nuevo)*: `evaluarCobroSimple`, `evaluarCobroMixto` y `faltanteMixtoPara` — calcula todo en centavos, exige cuenta bancaria en tarjeta/transferencia (nunca cajón), bloquea exceso en pagos no efectivo (solo efectivo da vuelto) y descuenta el vuelto para que `payments.amount` sume exactamente `expected_total`.
  - `src/lib/cobroTicket.ts`: nueva función `armarVenta(turnoId, ticket, pagos, clienteId?, listaPrecioId?)` (mantiene `ventaEnEfectivo`).
- **Hooks:**
  - `src/hooks/useBancosVenta.ts` *(nuevo)*: carga cuentas bancarias activas desde `pagoService.listarCuentas`.
  - `src/hooks/useClientesVenta.ts` *(nuevo)*: búsqueda con debounce y alta rápida de clientes.
  - `src/hooks/useCobroVenta.ts`, `src/hooks/useVender.ts`, `src/hooks/useAtajosVenta.ts`: atajo **`F8`** para cliente, `cliente` seleccionado (vuelve a Consumidor final al terminar la venta) y cobro con `PagoVentaPayload[]`.
- **Interfaz en `/vender`:**
  - `src/components/erp/vender/BarraClienteVenta.tsx` *(nuevo)*: barra prominente arriba del buscador (claro y oscuro) con estado del cliente (`Sin asignar`, `Consumidor final ✓` o `Nombre · NIT …`), botón **`Elegir cliente · F8`** y acceso directo **`+ NIT`**.
  - `src/components/erp/vender/HojaClienteVenta.tsx` *(nuevo)*: modal `F8` y **solicitud automática una sola vez al agregar el 1.er producto** (si todavía no se definió cliente en la venta). `Enter` vacío confirma `Consumidor final (CF)` al instante; `Enter` con 1 coincidencia lo selecciona; `Enter` sin coincidencias abre el alta rápida prellenada.
  - `src/components/erp/vender/PanelTotal.tsx` y `PantallaVender.tsx`: conecta `BarraClienteVenta`, el disparo único de cliente en el 1.er ítem y el reinicio de `clienteConfirmado` al iniciar nueva venta.
  - `src/components/erp/vender/HojaCobro.tsx`, `CobroEfectivo.tsx`, `CobroBanco.tsx`, `CobroMixto.tsx` *(nuevos)*: pestañas **Efectivo · Tarjeta · Transferencia · Mixto**, aviso con enlace a `/caja/cuentas` si no hay banco registrado, botón `Resto Q…` por fila en mixto y resumen de formas de pago + cliente en `Cobro listo`.

---

## 4. Fase 4 — Parte E: Cierre de caja a ciegas, cuadre y movimientos de efectivo (`/caja`)

Sin SQL nuevo (usa `register_cash_movement`, `close_cash_session` y `review_cash_session` de SQL 10 y 31):

- `src/lib/movimientoCaja.ts` *(nuevo)*: validación de movimientos de efectivo del turno (`retiro_boveda`, `salida`, `entrada`, rechazo de coma decimal y motivo obligatorio) y presentación de diferencia (`Cuadra exacto` en menta; `Faltan Q…` / `Sobran Q…` en dorado).
- `src/hooks/useCaja.ts`: extendido con `moverEfectivo` (con clave de idempotencia por intento), `cerrar` y `cuadrar`, manteniendo `abrir` intacto.
- `src/components/erp/caja/turno/HojaMovimientoCaja.tsx` *(nuevo)*: ventana de ancho medio (`tamano="medio"`) **Gestión de efectivo** (Retiro a bóveda, Egreso de efectivo, Ingreso de efectivo).
- `src/components/erp/caja/turno/HojaCerrarCaja.tsx` *(nuevo)*: ventana amplia en 3 pasos — 1) conteo a ciegas por denominaciones sin moneda de Q0.01, 2) confirmación contable del total, 3) resultado con esperado, contado y diferencia.
- `src/lib/conteoCaja.ts`, `src/components/ui/Hoja.tsx`, `src/components/erp/caja/turno/ContadorBilletes.tsx`, `TarjetaDenominacion.tsx`, `HojaAbrirCaja.tsx`, `HojaCerrarCaja.tsx`: **Q1** pasó a la sección **Monedas** (6 billetes Q200–Q5 en 3×2 + 5 monedas Q1–Q0.05); `<Hoja>` incorpora `tamano="medio"` (`md:max-w-2xl`) para el conteo compacto en PC/tablet/celular y `tamano="normal"` (`md:max-w-lg`) para la confirmación contable; tarjetas de denominación adaptadas a la paleta neutra Apple/Vercel.
- `src/components/erp/caja/turno/PanelCuentasCaja.tsx` *(nuevo)*, `ListaCuentas.tsx`, `TarjetaCuenta.tsx`, `ResumenTurno.tsx`, `AsistenteMovimiento.tsx`, `PasosMovimiento.tsx`, `lib/movimientosDinero.ts`, `PantallaCaja.tsx` y `src/app/(erp)/caja/page.tsx`: módulo `/caja` unificado con pestañas superiores (**Turno actual** · **Turnos y arqueos** · **Cuentas y bancos** solo para roles autorizados), comprobante final de movimiento alineado a la izquierda por prioridad (monto, origen/destino y nuevo saldo) y lenguaje formal en toda el área de Caja y Cuentas.

### 4.1 Pruebas de estrés y correcciones aplicadas (6 de diciembre de 2026)

Se ejecutó una batería adversaria (`stress_test_fase4.cjs`, **21/21 pruebas aprobadas**), `npm run lint` (0 errores, 0 advertencias) y `npx tsc --noEmit` (0 errores), corrigiendo **5 fallos reales** detectados al intentar quebrar el flujo:

1. **Carrera con `Enter` rápido en cliente por NIT (`useClientesVenta.ts`, `HojaClienteVenta.tsx`):** `useClientesVenta` aplica 250 ms de debounce; si el cajero tecleaba un NIT nuevo y presionaba `Enter` antes de 250 ms, `alEnterCampo` leía `lista` de la consulta previa y podía asignar el cliente equivocado. Ahora rastrea `consultaCargada`, marca `buscando` de inmediato y ejecuta `buscarAhora(q)` antes de resolver `Enter`.
2. **Carrera al cargar bancos en Pago Mixto (`HojaCobro.tsx`):** `mixtas` iniciaba con `cuentaId: ''` si `useBancosVenta` resolvía después de montar el modal. Se deriva `mixtasEfectivas` (`conBancoActivo`) usando `cuentaActiva` para validar y mostrar de inmediato la cuenta bancaria en filas de tarjeta/transferencia.
3. **Descarte silencioso de sabores en cambio masivo de presentación (`bandejaProducto.ts`, `HojaProducto.tsx`):** al pulsar «Pasar todo a [presentación]», los sabores sin existencia suficiente para el nuevo factor desaparecían sin aviso. Ahora `cambiarPresBandeja` retorna `{ bandeja, ajustados }` y `HojaMultiSabor` muestra un aviso dorado indicando los sabores ajustados o quitados.
4. **Código numérico con espacios en buscador (`entradaVenta.ts`):** `extraerCantidad('123 456')` interpretaba `123` como cantidad de `'456'` por no exigir letras ni multiplicador en el prefijo. Ahora exige letras en la consulta o multiplicador explícito (`'5x 7406234'`).
5. **Consistencia visual y formal en `/caja` (`ListaVentasTurno.tsx`):** actualizado el estado vacío («Aún no hay ventas registradas en este turno.») y botón (`bg-fuerte text-fuerte-ink`, «Ir a punto de venta»).

### 4.2 Fase 4 — Parte F: Anulación de venta y ticket térmico 80 mm (6 de diciembre de 2026)

Sin SQL nuevo (usa `void_sale` de SQL 10 y lectura de `sales`, `sale_lines`, `sale_line_components`, `payments` y `payment_allocations`):

- **Lógica pura y tipos (`src/lib/ticketImpresion.ts`, `src/lib/constants.ts`, `src/lib/erpErrores.ts`, `src/types/ventas.ts`, `supabaseErp.ts`):** permiso `ANULAN_VENTAS` (Dueño o Gerente), validación de motivo (`validarMotivoAnulacionVenta`), `armarTicketDesdeCobro` (efectivo recibido exacto incluso en cobro mixto) y `armarTicketDesdeDetalle` (fusiona sabores por bodega, etiqueta «Regalo de promoción» y conserva pagos anulados en comprobantes anulados).
- **Servicio y hooks (`src/services/erp/ticketService.ts`, `src/hooks/useTicketVenta.ts`, `useCaja.ts`):** `cargarTicketVenta` arma la vista previa para reimpresión sin que los componentes toquen Supabase; `useCaja` expone `anular`.
- **Impresión térmica 80 mm (`src/styles/globals.css`, `src/components/erp/vender/Ticket80mm.tsx`, `CobroListo.tsx`, `HojaCobro.tsx`, `PantallaVender.tsx`, `vender/page.tsx`):** `@page ticket80` con papel blanco/tinta negra forzado incluso en modo oscuro, botón **Imprimir ticket** en «Cobro listo» con snapshot inmutable y bandas de `REIMPRESIÓN` y `VENTA ANULADA`.
- **Anular y reimprimir desde `/caja` (`HojaAnularVenta.tsx`, `HojaTicketVenta.tsx`, `ListaVentasTurno.tsx`, `ModalesCaja.tsx`, `PantallaCaja.tsx`, `caja/page.tsx`):** botones **Ticket** y **Anular** por venta del turno abierto, confirmaciones claras sin perder el motivo escrito ante errores de límite/permiso y estado de carga/error/reintento.
- **Pruebas Parte F (`stress_test_parte_f.cjs`):** 7/7 pruebas adversarias aprobadas + 21/21 de regresión (`stress_test_fase4.cjs`), `npm run lint` y `npx tsc --noEmit` en verde. Además se ajustó `armarTicketDesdeCobro` (`detallePrecioTicket`) para mostrar únicamente presentaciones vendidas sin unidades base (`5 Bandeja · Coca Jumbo`, `Q110.00 c/bandeja`).

### 4.3 Entrega 1A: Registro histórico de ventas e historial de arqueos aprobados (6 de diciembre de 2026)

Sin SQL nuevo (usa `sales`, `sale_lines`, `sale_line_components`, `payments`, `payment_allocations`, `cash_sessions`, `cash_counts` y `cash_movements` existentes):

- **Tipos, lógica pura y servicio (`src/types/historialCaja.ts`, `src/lib/historialCaja.ts`, `src/services/erp/historialCajaService.ts`, `src/lib/constants.ts`, `src/types/ventas.ts`, `src/types/supabaseErp.ts`):** filtros por período GT (`Hoy`, `7 días`, `Mes`, `Todas`), estado (`Confirmadas`, `Anuladas`), búsqueda insensible a tildes por número `V-…`/cliente/NIT/forma de pago, resumen en centavos enteros y lectura exclusiva de arqueos aprobados (`status = 'cuadrada'`, protegiendo el cierre a ciegas).
- **Hooks y vistas en `/caja` (`src/hooks/useHistorialVentas.ts`, `useHistorialTurnos.ts`, `PanelVentasCaja.tsx`, `HojaDetalleVenta.tsx`, `PanelArqueosCaja.tsx`, `HojaDetalleTurno.tsx`, `ModalesCaja.tsx`, `PantallaCaja.tsx`):** pestaña permanente **Registro de ventas** (KPIs, detalle completo, reimpresión 80 mm y anulación si pertenece al turno abierto) y sección **Historial de arqueos aprobados** dentro de **Turnos y arqueos** (desglose de billetes y monedas, movimientos de efectivo y ventas de la jornada).
- **Pruebas (`stress_test_historial.cjs`):** 6/6 pruebas adversarias aprobadas + regresión 7/7 Parte F y 21/21 Fase 4, `npm run lint` (0 warnings/errors) y `npx tsc --noEmit` (0 errores).

---

## 5. Bugs críticos y simplificaciones en Compras, Inventario, Cuentas, Catálogo y Reportes

| Área | Archivos modificados | Cambio realizado |
|---|---|---|
| **Impresión de reportes** | `src/styles/globals.css`, `BarraErp.tsx`, `NavInferiorErp.tsx`, `MarcoErp.tsx` | `@media print` usa `body:has(.zona-impresion)` para que `/reportes-erp` imprima completo en lugar de salir en blanco. |
| **Coma decimal y cero negativo** | `src/lib/formatCurrency.ts`, `movimientoInventario.ts`, `conteoInventario.ts`, `PasosMovimiento.tsx` | `escribirMonto(texto, anterior)` conserva la coma recién tecleada/pegada (`"88,50"`) para disparar `AVISO_COMA` en vez de devolver `"8,850"`; `formatCurrency(-0.001)` devuelve `"Q0.00"`; inventario/conteo ya no convierten `"2,5"` en `"25"`. |
| **Precios/costos Q0.00** | `src/lib/precios.ts`, `productoSchema.ts`, `recepcion.ts` | Bloquean precio `Q0.00` en escalas/productos y costo `Q0.00` en líneas pagadas de recepción; `productoSchema` desactiva `controlaVencimiento` en servicios y rechaza `Infinity`/comas. |
| **Pedidos y sabores** | `src/lib/pedidos.ts`, `mensajePedido.ts`, `recepcionPedido.ts`, `recepcion.ts`, `types/compras.ts` | Permite pedir varios sabores de la misma presentación; WhatsApp incluye el sabor (`nombreConSabor`); `lineaDelPedido` valida `varianteId` (evita `LINEA_PEDIDO_INVALIDA`). |
| **Recepción de compras** | `src/hooks/useRecepcion.ts` | Preselecciona ubicación automáticamente si solo existe 1; reinicia `costosOk` si cambia algún costo después de confirmarlo. |
| **Proveedores y Facturas** | `src/lib/proveedores.ts`, `comprasRegistradas.ts`, `FilaFactura.tsx`, `TablaCompras.tsx` | `limpiarNit` acepta `"C/F"`; error en español en `diasCredito`; `saldoDe` redondeado a centavos; corregido `"Recibo Recibo 101"`; buscador funciona en pestaña **Anuladas**. |
| **Cuentas de dinero** | `src/lib/cuentasDinero.ts`, `ListaCuentas.tsx`, `TarjetaCuenta.tsx` | `ultimos4` solo se valida en cuentas bancarias; permite archivar «Efectivo aparte» (protege «Cajón»); retorno corregido a `← Caja`. |
| **Catálogo, Etiquetas y Kardex** | `ColaEtiquetas.tsx`, `ListasPrecios.tsx`, `routes.ts`, `KardexProducto.tsx`, `movimiento/page.tsx`, `useMovimientoInventario.ts` | Backspace limpio en cantidad de etiquetas; «Nueva lista» visible sin pulsar Editar; `Ajuste/Merma/Traslado` desde Kardex pre-carga `?producto=` automáticamente. |

---

## 6. Pendientes conocidos para retomar (no tocados en esta sesión)

1. **SQL en Supabase (pendiente de redactar/correr):**
   - Escala por producto madre en `confirm_sale` (evitar falso `REQUIERE_AUTORIZACION: descuento` al mezclar sabores en presentación cerrada).
   - Devolver `tax_regime` en `25_reporte_contador.sql` para no pintar «Sin IVA · Corregir» en Pequeño Contribuyente.
   - Alinear `app.is_company_owner` en `33_combos.sql` (hoy revisa solo `user_profiles.is_owner`).
   - Revisar RLS de `cash_sessions` / `payments` y `turno.total` para cierre a ciegas estricto.
2. **Operación POS/Caja acordada post-Parte F:**
   - **Hecho (Entrega 1A):** historial de turnos aprobados (`cuadrada`) y registro histórico de ventas/reimpresión en `/caja`.
   - **Pendiente (Entrega 1B):** cola de confirmación de transferencias con alertas de Gmail.
3. **Pruebas y datos:** probar visualmente en `localhost:3000` (claro y oscuro, PC y celular) y registrar la factura de prueba de Señorial en Compras registradas.

---

## 7. Arreglos visuales (tareas de Claude)

Cambios realizados siguiendo `docs/ANTIGRAVITY_TAREAS.md` y `AGENTS.md`, sin modificar `src/hooks/`, `src/services/`, `supabase/` ni lógica en `src/lib/`, y sin confirmar en git:

1. **Grupo 1 — `/compras` en PC (`src/components/erp/compras/ListaCompras.tsx`):**
   - La grilla de dos columnas pasa a `xl:grid-cols-[minmax(0,1fr)_20rem]` (con `min-w-0` en el contenedor de la tabla) y la tabla usa columnas proporcionadas desde `md:` con `tabular whitespace-nowrap` en totales y `whitespace-nowrap` en fecha para evitar traslapes a 1024 px.
2. **Grupo 2 — Botones de al menos 44 px en celular y separación de `Anular`:**
   - Altura mínima `min-h-11` / `h-11` (`44 px`) en móvil (conservando tamaño compacto en `md:`/`lg:`) en: `Button.tsx` (variante `md`), `Segmentado.tsx` (`whitespace-nowrap` sin salto a 2 líneas), `CabeceraPantalla.tsx` (`ACCION_CABECERA` / `Ir a vender`), `ModoEdicion.tsx` (`Editar` / `Terminar`), `PreciosProducto.tsx` (pestañas de listas y `Listas de precios`), `CodigosProducto.tsx` (`Agregar`, `Generar interno` e `Imprimir etiquetas`), `FiltrosProductos.tsx` (`Chip`), `MarcoErp.tsx` (`Salir` móvil), `BarraErp.tsx` (`Salir`), `BarraPestanasCaja.tsx`, `PanelVentasCaja.tsx`, `PanelArqueosCaja.tsx`, `ListaVentasTurno.tsx`, `ListaVentasHistorial.tsx`, `BarraClienteVenta.tsx`, `FichaProducto.tsx` (`← Productos`), `CostoProducto.tsx` (`Ver movimientos (Kardex)`), `FiltrosInventario.tsx`, `SelectorVista.tsx`, `GruposCategoria.tsx`, `FilaProducto.tsx`, `TarjetaProducto.tsx` y `PantallaVender.tsx` (`Ir a abrir la caja`).
   - En `ListaVentasTurno.tsx` y `ListaVentasHistorial.tsx`, el botón `Anular` queda separado de `Ticket` (`ml-1.5`) con estilo dorado suave (`bg-gold-soft text-gold-ink ring-1 ring-gold-dark/25`) en lugar de rojo agresivo.
3. **Grupo 3 — Fechas, nombres cortados, filtros y `ResumenTurno`:**
   - Fechas y horas sin cortes en `ListaVentasTurno.tsx`, `ListaVentasHistorial.tsx`, `PanelArqueosCaja.tsx` (`FilaTurnoAprobado` apila en móvil con `sm:flex-row sm:justify-between` para evitar choque entre el badge y los montos) y `TurnosPorCuadrar.tsx` (`whitespace-nowrap`, `xl:grid-cols-2`).
   - Nombres, presentaciones y filtros legibles sin traslape en `FilaProducto.tsx` (`line-clamp-2` y etiquetas/precios en `flex-wrap`), `ListaProductos.tsx` (grilla adaptable y barra superior `lg:flex-row`), `TarjetaProducto.tsx` (`<dt>`/`<dd>` completos), `FiltrosProductos.tsx` (`md:grid-cols-[minmax(0,1fr)_minmax(0,15rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]`), `SelectorCategoria.tsx` (`min-w-0`) e `Input.tsx` (`min-w-0`).
   - `CabeceraPantalla.tsx`: eliminado `truncate` en `n.texto` para que el subtítulo («vendido en el turno») no se corte en celular.
   - `ResumenTurno.tsx`: `md:grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))]` para que las tarjetas se repartan sin dejar una fila con una sola tarjeta suelta.
4. **Grupo 4 — `LibroCompras.tsx` (`src/components/erp/reportes/LibroCompras.tsx`):**
   - Muestra tarjetas en celular (`< md`, manteniendo `print:block` en tabla), aviso explícito `Deslizá de lado para ver Base, IVA y Total →` más gradiente lateral visible (`w-12 bg-gradient-to-l from-track/90 via-surface/75 to-transparent`) en tablet (`md:` a `< lg`) y las 8 columnas completas (incluido IVA) dentro del ancho en PC (`lg:min-w-0 px-2 text-xs xl:px-3 xl:text-sm`).
5. **Grupo 5 — Voseo guatemalteco en Caja:**
   - Actualizados únicamente textos de interfaz (sin tocar lógica) en `PantallaCaja.tsx`, `TurnosPorCuadrar.tsx`, `ListaVentasHistorial.tsx`, `HojaAbrirCaja.tsx`, `HojaCerrarCaja.tsx`, `HojaMovimientoCaja.tsx`, `PasosMovimiento.tsx`, `TarjetaCuenta.tsx`, `src/lib/movimientoCaja.ts`, `src/lib/movimientosDinero.ts` y `src/lib/ticketImpresion.ts`.
6. **Grupo 6 — División de archivos y detalles menores:**
   - Divididos `PantallaCaja.tsx` (168 líneas, extrayendo `src/components/erp/caja/turno/BarraPestanasCaja.tsx`, 54 líneas) y `PanelVentasCaja.tsx` (126 líneas, extrayendo `src/components/erp/caja/turno/ListaVentasHistorial.tsx`, 106 líneas).
   - Distinguidas las etiquetas de filtro en `PanelVentasCaja.tsx`: `"Todo el tiempo"` (período) vs `"Todas las ventas"` (estado).
   - En `/vender` (`PantallaVender.tsx`, `TicketVenta.tsx`, `BuscadorVenta.tsx`, `PanelTotal.tsx`, `MiniResumenVenta.tsx`, `CombosDisponibles.tsx`, `BandejaCombo.tsx`, `BarraClienteVenta.tsx`): diseño de dos columnas desde `lg:`, placeholder corto (`Escaneá o buscá · F2` con `text-sm xl:text-base`), `min-w-[12rem]` en el bloque del cliente para no truncar `"Consumidor final"` en móvil y textos de celular con tamaño mínimo `text-xs` (`12 px`).

**Verificación realizada:**
- `npm run lint`: verde (`0` warnings/errors) y `npx tsc --noEmit`: verde (`0` errores) tras la última edición de código.
- Conteo de líneas verificado en todos los archivos creados o modificados (máximo `199` líneas en `ticketImpresion.ts`; archivos ajustados en la segunda pasada entre `41` y `181` líneas).
- Inspección visual en vivo (solo lectura, sesión autenticada en `http://localhost:3000`, sin cobrar ni abrir/cerrar caja) a `375x812`, `768x900`, `1024x900` y `1280x900`:
  - **`/compras`:** sin traslapes en los 4 tamaños; botones `Segmentado` (`Todas (8)`, `Faltan (0)`, `Registradas (8)`), `Salir`, `Recibir mercadería` y accesos `>= 44 px` en `375 px` en una sola línea.
  - **`/caja`:** sin cortes en «vendido en el turno», fechas ni nombres; `ResumenTurno` en 4 columnas sin huecos en tablet/PC; `Anular` separado de `Ticket` en dorado suave; `Ir a vender`, `Gestión de efectivo`, `Cerrar caja`, pestañas, filtros, `Ticket`, `Anular` y `Ver arqueo` en `44 px` a `375 px`; tarjeta de arqueos aprobados sin choque de badges/montos en `375 px`; voseo consistente.
  - **`/vender`:** placeholder `"Escaneá o buscá · F2"` completo sin corte en `375`, `768`, `1024` y `1280 px`; `"Consumidor final"` legible sin truncar a `375 px`; botones `>= 44 px` y tipografía móvil `>= 12 px`.
  - **`/productos` y `/productos/[id]`:** sin traslape entre buscador y selector de categoría en `375`, `768`, `1024` y `1280 px`; franja de filtros a ancho completo en `375 px`; `Editar`, los 6 chips de tipo/archivados y, dentro de la ficha, `← Productos`, `Ver movimientos (Kardex)`, pestañas de lista (`Público · principal`, `Mayorista`) e `Imprimir etiquetas` todos `>= 44 px` en `375 px`.
  - **`/inventario`:** sin traslapes y todos los controles/chips/vistas `>= 44 px` en `375 px`.
  - **`/reportes-erp` (`LibroCompras`):** tarjetas sin desborde horizontal en `375 px`; aviso lateral y gradiente derecho visibles en `768 px`; las 8 columnas (incluyendo IVA) completas sin scroll horizontal en `1024` y `1280 px`.

---

## 8. Arreglos visuales — segunda ronda

Cambios de los puntos 8 a 11 de `docs/ANTIGRAVITY_TAREAS.md`, sin tocar `src/hooks/`, `src/services/`, `supabase/`, `escribirMonto(e.target.value, d.monto)`, `autoFocus={tieneMouse()}` ni hacer `git commit`:

- **Punto 8 — Archivar cuentas (`src/components/erp/caja/TarjetaCuenta.tsx`):**
  - Regresada la condición de la línea 44 a `puedeEditar && c.tipo === 'banco'` para que solo las cuentas bancarias muestren el botón de archivar/recuperar.
- **Punto 9 — Textos de caja con tono cercano y voseo:**
  - `src/lib/movimientosDinero.ts`: restaurados los nombres y ayudas cercanos (`Gasto del negocio`, `Retiro del dueño`, `Aporte del dueño`, `Cargos del banco`, `Intereses del banco`, `Pasar a otra cuenta`, `Saldo al empezar`), `TEXTO_GRUPO` (`Sale dinero`, `Entra dinero`, `Otro`) y mensajes de `faltaEnMovimiento` en voseo cercano (sin «concepto», «propietario», «egresar» ni «excede el límite permitido»).
  - `src/components/erp/caja/movimiento/PasosMovimiento.tsx`: restaurados `Sale dinero` / `Entra dinero` / `Otro` con sus ayudas, `¿Cuánto hay de verdad en…?`, `… queda en`, `¿A qué cuenta pasa?`, `No hay otra cuenta. Agregá una primero.`, `¿En qué fue?`, `Qué pasó` y `Pasa a` (manteniendo `escribirMonto(e.target.value, d.monto)`, pesos tipográficos y `tabular`).
  - `src/components/erp/caja/TarjetaCuenta.tsx`: restaurado `Saldo según EVI`, `Efectivo de la caja registradora` / `Efectivo aparte` y aviso de saldo negativo.
  - `src/components/erp/caja/turno/PantallaCaja.tsx`: actualizada la cabecera de comentario a `textos con voseo, como el resto de EVI` y cambiado «Pedile al propietario…» por «Pedile al dueño…».
  - `src/components/erp/caja/turno/TurnosPorCuadrar.tsx`: cambiado «…el propietario.» por «…el dueño.».
- **Punto 10 — Aviso de historial cortado:**
  - `src/components/erp/caja/turno/PanelVentasCaja.tsx`: lee `cortado` y `limite` de `useHistorialVentas` y muestra aviso dorado (`bg-gold-soft text-gold-ink`) debajo de los KPIs cuando `cortado` es `true`.
  - `src/components/erp/caja/turno/PanelArqueosCaja.tsx`: lee `cortado` y `limite` de `useHistorialTurnos` y muestra aviso dorado en `HistorialAprobados` cuando `cortado` es `true`.
- **Punto 11 — Accesibilidad de pestañas y controles menores:**
  - `src/components/erp/caja/turno/BarraPestanasCaja.tsx`: `<nav role="tablist">` cambiado a `<div role="tablist">`, agregados `id` (`tab-caja-*`), `aria-controls` (`panel-caja-*`), `tabIndex` dinámico (`0` / `-1`), `onFocus` y navegación con flechas usando `useFocoConFlechas`.
  - `src/components/erp/caja/turno/PantallaCaja.tsx`: envuelto `CuerpoPestanas` en `<div role="tabpanel" id={idPanelCaja(pestana)} aria-labelledby={idTabCaja(pestana)}>`.
  - `src/components/erp/reportes/LibroCompras.tsx`: botón «Sin IVA · Corregir» ajustado a `min-h-11 hover:bg-gold hover:text-carbon md:min-h-8`.
  - `src/components/erp/vender/PanelTotal.tsx`: botones `Sí` y `No` de «¿Vaciar todo?» subidos a `min-h-11` en móvil (`md:min-h-8`), manteniendo `autoFocus={tieneMouse()}`.
  - `src/components/erp/vender/BandejaProducto.tsx`: `text-[11px]` subido a `text-xs`.

**Verificación de esta segunda ronda:**
- `npm run lint`: verde (`0` warnings/errors) tras el último cambio de código.
- `npx tsc --noEmit`: verde (`0` errores) tras el último cambio de código.
- Conteo de líneas verificado en los 11 archivos editados (entre `59` y `170` líneas, todos `<= 200`).
- Revisión en vivo (solo lectura en `http://localhost:3000/caja` a `1280x900` y `375x812`):
  - Visto en pantalla: `<div role="tablist">` con `tab-caja-*`, `aria-controls`, `role="tabpanel"` con `aria-labelledby`, cambio con flechas `ArrowRight`/`ArrowLeft`, pestaña `Cuentas y bancos` con `Saldo según EVI`, `Efectivo de la caja registradora` y botón `Archivar` solo en cuenta bancaria, y paso 1 de `Movimiento` con `Sale dinero`, `Entra dinero`, `Otro` (cerrado con `Esc` sin enviar).
  - No lo vi en pantalla: los avisos dorados de `cortado` (la empresa de prueba tiene 17 ventas y 2 arqueos aprobados, por debajo de los límites `150` y `60`), los botones `Sí`/`No` de «¿Vaciar todo?» en `PanelTotal.tsx`, el botón «Sin IVA · Corregir» en `LibroCompras.tsx` y el texto `text-xs` de `BandejaProducto.tsx`.

---

## 9. Diseño y celular — tercera ronda

Cambios de los puntos 12 a 15 de `docs/ANTIGRAVITY_TAREAS.md` (diseño y responsivo en celular/PC, sin tocar `src/hooks/`, `src/services/`, `src/lib/`, `src/app/api/`, `src/types/`, `supabase/` ni hacer `git commit`).

### Punto 12 — Montos y números en Outfit `tabular` (sin `font-mono`)

Se reemplazó `font-mono` por Outfit con `tabular` en montos, contadores, números de comprobante, campos numéricos y atajos de teclado en **24 componentes** (`AsistenteMovimiento.tsx`, `BarraPestanasCaja.tsx`, `HojaAnularVenta.tsx`, `HojaCerrarCaja.tsx`, `HojaDetalleTurno.tsx`, `HojaDetalleVenta.tsx`, `ListaVentasHistorial.tsx`, `TarjetaDenominacion.tsx`, `TurnosPorCuadrar.tsx`, `SaboresProducto.tsx` [subido de `text-[10px]` a `text-xs`], `LibroCompras.tsx`, `BandejaProducto.tsx`, `BarraClienteVenta.tsx`, `BuscadorVenta.tsx`, `CobroListo.tsx`, `CobroMixto.tsx`, `CombosDisponibles.tsx`, `HojaResumenVenta.tsx`, `HojaVenderCombo.tsx`, `MiniResumenVenta.tsx`, `PanelTotal.tsx`, `PasoCantidadUnica.tsx`, `PasoPresentacion.tsx` [subido de `text-[11px]` a `text-xs`] y `TarjetaSabor.tsx`).

**Excepciones conservadas en `font-mono` (verificadas con `git grep -n font-mono -- src`):**
- `src/app/layout.tsx` (definición de `--font-mono`).
- Ticket térmico 80 mm: `Ticket80mm.tsx`.
- PINs del personal: `CampoPin.tsx`, `HojaAgregarMiembro.tsx`, `HojaCambiarPin.tsx`.
- Códigos de barras y etiquetas: `ColaEtiquetas.tsx`, `ElegirProductos.tsx`, `Etiqueta.tsx`, `CodigosProducto.tsx`.
- NITs (lectura dígito por dígito): `PanelInicio.tsx`, `HojaDetalleVenta.tsx`, `LibroCompras.tsx`, `BarraClienteVenta.tsx`, `HojaClienteVenta.tsx`.

### Punto 13 — Scroll único y pie fijo en `Hoja`

Se eliminó el scroll doble (`overflow-y-auto` con `max-h-*`) dentro de las hojas para conservar un único scroll del panel `Hoja`, se fijó el pie de acciones abajo (`sticky -bottom-6`) y se unificaron los subtítulos de sección de `HojaDetalleTurno.tsx` a `text-xs font-medium uppercase tracking-wide text-muted` y textos mínimos a `text-xs`:

- `HojaDetalleTurno.tsx` (cuerpo con scroll único, pie fijo con `Cerrar`, títulos homogéneos, filas de venta con `flex-wrap` y botón `Ticket` `>= 44 px` en celular).
- `HojaDetalleVenta.tsx` (lista de líneas sin `max-h-52 overflow-y-auto`, textos `text-xs`, pie fijo).
- `HojaTicketVenta.tsx` (vista previa 80 mm sin `max-h-[54dvh] overflow-y-auto`, pie fijo).
- `HojaResumenVenta.tsx`, `HojaClienteVenta.tsx`, `CombosDisponibles.tsx`, `HojaProducto.tsx`, `HojaVenderCombo.tsx` (`200` líneas), `BandejaProducto.tsx` y `BandejaCombo.tsx`.
- `HojaAgregarMiembro.tsx` y `HojaPermisosExtra.tsx` (pie fijo para ver `Cancelar`/`Agregar` y `Listo` en `375 px` sin desplazarse hasta el final).

### Punto 14 — Barrido en celular (`375 px`) y tablet (`768 px`)

| Pantalla / hoja | Qué se perdía o fallaba | Archivo | Cómo quedó |
|---|---|---|---|
| `/caja` → Registro de ventas (`375` / `1280 px`) | Placeholder del buscador cortado (`…NIT o f`) | `src/components/erp/caja/turno/PanelVentasCaja.tsx` | Placeholder acortado a `«Número V-…, cliente, NIT o pago»`, visible completo en `375` y `1280 px` |
| `/caja` → Registro de ventas (`375 px`) | Nombre del cliente truncado (`Con…`) junto a botones | `src/components/erp/caja/turno/ListaVentasHistorial.tsx` | Tarjetas apiladas en móvil (`flex-col sm:flex-row`) y sin `truncate` para mostrar `Consumidor final (CF) · Efectivo` completo |
| `/caja` → Detalle de arqueo (`375 px`) | Montos en `font-mono`, scroll doble, textos `< 12 px` y `Ticket` de `28 px` | `src/components/erp/caja/turno/HojaDetalleTurno.tsx` | Outfit `tabular`, un solo scroll, pie `Cerrar` fijo, filas sin aprietos y `Ticket` de `>= 44 px` en celular |
| `/caja` → Cuentas y bancos (`375 px`) | Botones `Movimiento` y de archivar cuenta en `36 px` | `src/components/erp/caja/TarjetaCuenta.tsx` | Alturas `min-h-11` / `size-11` (`44 px`) en celular (`md:h-9` / `md:size-9` en PC) |
| `/miembros` → Agregar y Permisos (`375 px`) | Botones `Cancelar`/`Agregar` y `Listo` quedaban fuera de pantalla debajo de roles/permisos | `src/components/erp/miembros/HojaAgregarMiembro.tsx`, `HojaPermisosExtra.tsx` | Pie de acciones fijo abajo en ambos modales (`sticky -bottom-6`), siempre visible en `375 px` |
| `/miembros` (`375 px`) | Botones `Quitar`/`Reactivar` y confirmación `Sí`/`No` en `36 px` | `src/components/erp/miembros/TarjetaMiembro.tsx` | Subidos a `min-h-11` (`44 px`) en celular (`md:min-h-9` en PC) |
| `/productos/nuevo` (`375 px`) | `Cancelar`, `Atrás` y `Seguir a presentaciones` en `40 px` con salto apretado a 2 líneas | `src/components/erp/BarraAccionesPaso.tsx`, `src/components/erp/productos/AsistenteProducto.tsx` | Botones de `44 px` (`51 px` al envolver texto largo cómodamente con `py-2 leading-tight`) |
| `/compras/facturas` (`375 px`) | Botones `Anular` y `Pagar` en `40 px` | `src/components/erp/compras/FilaFactura.tsx` | Subidos a `min-h-11` (`44 px`) en celular |
| `/compras/recibir` y `/compras/facturas/nueva` (`375 px`) | Botones `Cancelar` / `Atrás` / `Seguir` en `40 px` | `src/components/erp/CancelarConAviso.tsx`, `ElegirRecepcion.tsx`, `RegistrarCompra.tsx` | Subidos a `min-h-11` (`44 px`) en celular |

### Punto 15 — Pruebas y capturas (`docs/capturas/ronda3/`)

1. **Capturas antes/después guardadas en `docs/capturas/ronda3/`:**
   - `caja-detalle-arqueo-375-antes.png` / `caja-detalle-arqueo-375-despues.png`
   - `caja-detalle-arqueo-1280-antes.png` / `caja-detalle-arqueo-1280-despues.png`
   - `caja-registro-ventas-375-antes.png` / `caja-registro-ventas-375-despues.png`
   - `miembros-agregar-375-antes.png` / `miembros-agregar-375-despues.png`
   - `compras-facturas-375-antes.png` / `compras-facturas-375-despues.png`
   - `productos-nuevo-375-antes.png` / `productos-nuevo-375-despues.png`
   - Modo oscuro (`1280x900`, activado vía `/inicio` → `UserMenu`): `caja-detalle-arqueo-oscuro.png`, `caja-detalle-venta-oscuro.png`, `miembros-agregar-oscuro.png`.
2. **Sin scroll horizontal a `375x812` (`scrollWidth <= innerWidth` = `true`):** verificado sin desborde (`0 px`) en `/panel`, `/vender`, `/caja` (4 pestañas), `/productos`, `/productos/nuevo`, `/inventario`, `/compras`, `/compras/facturas`, `/compras/facturas/nueva`, `/compras/recibir`, `/miembros` y `/reportes-erp`.
3. **Teclado en PC (`1280x900`):** verificado `Tab` contenido dentro del diálogo y cierre con `Esc` en `HojaDetalleTurno`, `HojaDetalleVenta`, `HojaTicketVenta` (ya cierra con `Esc`), `HojaAgregarMiembro` y `HojaPermisosExtra`.
4. **Modo oscuro:** verificado en `HojaDetalleTurno` (`Detalle de arqueo aprobado`), `HojaDetalleVenta` (`Detalle V-000021`) y `HojaAgregarMiembro` (`Agregar al equipo`); buen contraste de títulos, montos tabulares, etiquetas menta/doradas y pies fijos.
5. **Checks técnicos:** `npm run lint` (0 errores/warnings en archivos tocados; solo aviso preexistente en `LoginForm.tsx`) y `npx tsc --noEmit` (0 errores) en verde tras la última edición de código; todos los archivos modificados `<= 200` líneas (`HojaVenderCombo.tsx`: `200`).

### Pendientes para Claude

- **Selector de tema oscuro dentro del ERP:** hoy `MenuTema.tsx` solo está montado en `UserMenu.tsx` (`/inicio`), no en `BarraErp` / `MarcoErp` dentro de las rutas `/panel`, `/caja`, `/vender`, etc.
- **Ruta `/compras/nueva`:** da `404` si alguien entra manual (el flujo real usa `/compras/facturas/nueva`). Evaluar redirect o alias si se quiere soportar.
- **Error de consola en dev sobre `MAX_DIAS_CREDITO` (`./src/lib/constants.ts:89`):** observado durante el barrido en desarrollo (`MAX_DIAS_CREDITO` en cliente/bundle); queda fuera de esta ronda visual.

### No lo vi en pantalla

- Las hojas de `/vender` cuando la caja está abierta (`HojaProducto`, `HojaVenderCombo`, `HojaResumenVenta`, `HojaClienteVenta`, `CobroMixto`, `CobroListo`, `CombosDisponibles`, `BandejaProducto`, `BandejaCombo`), `HojaAnularVenta` y `HojaCerrarCaja`, porque las pruebas fueron de solo lectura con la caja cerrada: **no lo vi en pantalla**. Tampoco vi en pantalla `HojaTicketVenta`, `HojaPermisosExtra` ni las hojas de `/vender` en modo oscuro.

---

## 10. Fiado y pendientes — cuarta ronda

Rama de trabajo: `erp/punto-venta` (sin commit ni cambios en `supabase/`, `src/app/api/` ni RPCs en `src/services/`).

### Punto 16 — Ticket 80 mm al fiado

- **`src/lib/ticketImpresion.ts` (`194` líneas):** agrega `fiado?: number` a `DatosTicket80mm` y `armarTicketDesdeCobro`. `armarTicketDesdeDetalle` se dejó intacto (reimpresión desde `/caja`).
- **`src/components/erp/vender/Ticket80mm.tsx` (`155` líneas):** extrae `PagosFiado` y `PagosTicket`; debajo de `TOTAL` muestra `Fiado (queda en su cuenta)` con `ticket.fiado`, y si hubo pago inicial (`monto > 0`) muestra `Pagó` / `Pagó (<metodo>)` en lugar de `Efectivo recibido` / `Vuelto entregado`.
- **`src/components/erp/vender/HojaFiado.tsx` (`114` líneas):** pasa `fiado: debe` al construir el ticket con `armarTicketDesdeCobro`.
- **Prueba en vivo (Deposito Kandy · Cliente de prueba EVI):** venta de `1 Bolsa` de `Bom Bom Colombina` (`Q10.00`) con `Q2.00` en efectivo y `Q8.00` al fiado (`Queda debiendo`). Al superar su límite de `Q500.00` (`Debe Q534.00`), se aprobó en `/pendientes` en otra pestaña solo la nueva solicitud de `Q10.00` / `Se fía: Q8.00` (sin tocar `Julia Prueba`), se volvió a `/vender` y con `Ya aprobó: guardar venta` quedó confirmada la venta **`V-000025`** (`Fiado listo`: Total `Q10.00`, Queda fiado `Q8.00`, Efectivo `Q2.00`).

### Punto 17 — «Cobrar abono» desde Caja

- **`src/lib/routes.ts` (`86` líneas):** agrega `rutaAbonarCliente(id)` (`/clientes/<id>?abonar=1`).
- **`src/components/erp/caja/turno/HojaElegirAbono.tsx` (`143` líneas, cabecera obligatoria):** modal `¿Quién abona?` con `useClientes`, filtro por nombre o NIT, solo clientes con `debe > 0`, navegación con teclado (`ArrowDown`/`ArrowUp`/`Enter`/`Esc` vía `useFocoConFlechas`), estados de carga, vacío (`Nadie debe ahora.`), error + `Reintentar` y pie fijo con `Cerrar`.
- **`src/components/erp/caja/turno/ModalesCaja.tsx` (`96` líneas) y `src/components/erp/caja/turno/PantallaCaja.tsx` (`176` líneas):** agregan botón `Cobrar abono` en `ContenidoTurno` (`44 px` de alto en `375 px`, `40 px` en `1280 px` junto a `Gestión de efectivo` y `Cerrar caja`) que abre `HojaElegirAbono` y redirige a `rutaAbonarCliente(id)`.
- **`src/app/(erp)/clientes/[id]/page.tsx` (`53` líneas) y `src/components/erp/clientes/PantallaCuentaCliente.tsx` (`110` líneas):** leen `?abonar=1` con `Suspense` y abren `HojaAbono` automáticamente al entrar si `debe > 0`.
- **Prueba en vivo (`375x812`):** clic en `Cobrar abono` en `/caja` → filtro `prueba` → `ArrowDown` + `Enter` sobre `Cliente de prueba EVI` (`Q542.00`) → redirección a `/clientes/c371c862-1df3-470c-a9ec-6e157f57fc5a?abonar=1` con `HojaAbono` abierta sin clic extra → registro de abono de **`Q2.00`** en `Efectivo` → `Debe` bajó de `Q542.00` a `Q540.00`, apareció `7 dic 2026 · Efectivo · A la venta V-000022 · Q2.00` en `Abonos` (`V-000022` pasó de `Q6.00` a `Q4.00` pendiente) y `scrollWidth <= innerWidth` = `true`.

### Punto 18 — Selector de tema claro/oscuro dentro del ERP

- **`src/components/layout/MenuTema.tsx` (`60` líneas):** botones radio con `min-h-11 md:min-h-0` (`>= 44 px` en celular) y textos `text-xs`.
- **`src/components/erp/BotonTemaErp.tsx` (`69` líneas, cabecera obligatoria):** botón `Tema` (barra lateral) o icono sol/luna de `44×44 px` (barra móvil) con popover `Apariencia`, cierre con `Esc` (`useTeclaEsc`) y clic fuera.
- **`src/components/erp/BarraErp.tsx` (`71` líneas) y `src/components/erp/MarcoErp.tsx` (`88` líneas):** montan `BotonTemaErp` arriba de `Salir` en PC y entre `SelectorEmpresa` y `Salir` en celular.
- **Prueba en vivo:** cambio `Claro` → `Oscuro` → `Claro` en `/panel` (`375x812` y `1280x900`), cierre con `Esc` y `scrollWidth <= innerWidth` = `true`.

### Punto 19 — Ruta `/compras/nueva`

- **`src/app/(erp)/compras/nueva/page.tsx` (`19` líneas):** redirige con `redirect(RUTA_NUEVA_FACTURA)` a `/compras/facturas/nueva`. Verificado en vivo (`HTTP 200`, `scrollWidth <= innerWidth` = `true` en `375x812`).

### Puntos 20 y 21 — Verificación en modo oscuro, capturas y checks

- **Modo oscuro y flujos pendientes:** verificado contraste y ajuste horizontal (`scrollWidth <= innerWidth` = `true` en `375x812`) en `/panel`, `/pendientes`, `/clientes`, `/clientes/[id]` (hojas `Datos`, `Fiado` y `Abonar`, cierre con `Esc`), `/caja` (`Turno actual` y `Cuentas y bancos`) y `/vender` (`HojaProducto` con `Golosina Señorial Q1` de 16 sabores y 8 elegidos en `BandejaProducto` sin ocultar la grilla ni el pie en `1280x900`, `Fiar a Cliente de prueba EVI` y `Fiado listo`). Por ello no hizo falta tocar `BandejaProducto.tsx`.
- **Capturas guardadas en `docs/capturas/ronda4/`:**
  - `panel-tema-375-antes.png` / `panel-tema-375-despues.png`
  - `panel-tema-1280-antes.png` / `panel-tema-1280-despues.png`
  - `caja-turno-375-antes.png` / `caja-turno-375-despues.png`
  - `caja-turno-1280-antes.png` / `caja-turno-1280-despues.png`
  - `clientes-oscuro-1280.png`, `vender-fiar-oscuro.png`, `vender-fiado-listo-oscuro.png`, `clientes-abono-375-despues.png`.
- **Checks técnicos:** `npm run lint` (`✔ No ESLint warnings or errors`) y `npx tsc --noEmit` (`0` errores) tras los últimos cambios. Todos los archivos modificados/creados quedaron `<= 200` líneas (máximo: `src/lib/ticketImpresion.ts`, `194` líneas). Sin commit.
- **Ajustes finos tras pre-revisión (4 resoluciones + estrés):**
  - `src/components/erp/BotonTemaErp.tsx`: el popover `Apariencia` en PC ahora se posiciona encima del botón `Tema` (`bottom-28 left-2 w-56`, y `bottom-14 left-20` con la barra colapsada) para no taparlo ni invadir `main` a `1024 px`.
  - `src/components/erp/caja/turno/PantallaCaja.tsx`: se extrajo `ErrorCaja` para bajar `PantallaCaja` a `<= 38` líneas (regla de `40` líneas en `AGENTS.md`).
  - `src/components/erp/clientes/PantallaCuentaCliente.tsx`: al cerrar `HojaAbono` se limpia `?abonar=1` de la URL con `router.replace(..., { scroll: false })` para que recargar no vuelva a abrir el modal.

### Pendientes para Claude

- `armarTicketDesdeDetalle` en `src/lib/ticketImpresion.ts` quedó sin cambios para reimpresiones desde el historial de `/caja`; si también se requiere mostrar `Fiado (queda en su cuenta)` / `Pagó` al reimprimir desde detalle, hace falta exponer/pasar el monto fiado desde el detalle de venta.

### No lo vi en pantalla

- El HTML impreso dentro de `.zona-impresion .pagina-ticket-80` en vista previa física o PDF: en `"Fiado listo"` de `V-000025` se confirmó que `.zona-impresion` y `.pagina-ticket-80` (`31` nodos hijos bajo `body`) estaban montadas en el DOM, pero el navegador automatizado devolvió cadenas vacías para nodos `@media print` ocultos y no se abrió el diálogo de impresión del sistema.
- El estado vacío `"Nadie debe ahora."` en `HojaElegirAbono` (había clientes con saldo pendiente), el comportamiento de `HojaVenderCombo` / `BandejaCombo` en modo oscuro con caja abierta y la opción `Sistema` del selector de tema ante un cambio automático del sistema operativo.

---

## 11. Cuentas por pagar — quinta ronda

Rama de trabajo: `erp/punto-venta` (trabajo en paralelo con Claude; sin tocar `supabase/`, `services/`, `hooks/`, `types/porPagar.ts`, `lib/porPagar.ts`, `lib/routes.ts`, `HojaPagarProveedor.tsx`, `HojaPago.tsx`, `CamposPago.tsx` ni `HojaProveedor.tsx`; sin commit y sin crear datos de prueba).

### Punto 22 — `/compras/por-pagar` («A quién le debo»)

- **`src/lib/porPagarTextos.ts` (`80` líneas, cabecera obligatoria):** utilidades puras en hora de Guatemala (`nitProveedor`, `textoDocumentos`, `fechaCortaGT`, `fechaConAnioGT`, `textoVence`, `etiquetaDocumento`, `nombreFormaPagoProveedor`, `tramosAntiguedad`).
- **`src/components/erp/compras/porPagar/BarraAntiguedad.tsx` (`45` líneas, cabecera obligatoria):** barrita SVG (`fill-mint`, `fill-gold`, `fill-gold-dark`, `fill-primary`, sin `style` inline y sin colores hex) con etiqueta accesible y resumen por tramos.
- **`src/components/erp/compras/porPagar/ListaPorPagar.tsx` (`140` líneas, cabecera obligatoria):** conserva el orden de la base (vencidos primero). Tarjetas en celular/tablet (`< 1024 px`) con botones `Ver cuenta` y `Pagar` (`>= 44 px`); tabla ancha en PC con navegación por teclado (`ArrowUp` / `ArrowDown` vía `useFocoConFlechas`, `Enter` abre la cuenta y `P` abre `HojaPagarProveedor` para la fila enfocada).
- **`src/components/erp/compras/porPagar/PantallaPorPagar.tsx` (`83` líneas, cabecera obligatoria) y `src/app/(erp)/compras/por-pagar/page.tsx` (`34` líneas, cabecera obligatoria):** cabecera con «Debés», «Vencido» (dorado si `> 0`) y «Vence esta semana»; estados de carga (`EsqueletoLista`), vacío («No le debés nada a ningún proveedor.»), error con «Reintentar» y `SIN_PERMISO` con `EstadoErp` sin «Reintentar»; monta `<HojaPagarProveedor />` con `recargar()` en `onPagado`.
- **Prueba en vivo:** revisado en `375x812`, `768x1024`, `1024x768`, `1280x900` y `1600x900` en claro y oscuro (`Debés Q12,499.97`, `Vencido Q0.00`, `Vence esta semana Q2,200.00`; **Distribuidora Prueba** `Q2,200.00` vence 11 dic y **Señorial** `Q10,299.97` vence 26 dic; barra SVG `112×8 px`; `scrollWidth <= innerWidth` en todos los anchos; en `375 px` botones `44 px` y textos `>= 12 px`). Teclado en PC verificado (`ArrowDown`, `ArrowUp`, `P` abre `HojaPagarProveedor` y cancela con `Esc`, `Enter` navega a la cuenta).

### Punto 23 — Entrada en Compras y enlace en Proveedores

- **`src/components/erp/compras/inicio/PanelCompras.tsx` (`86` líneas):** agrega `Acceso` «Por pagar» («A quién le debés y cuándo vence», ícono `HandCoins`) junto a «Compras registradas».
- **`src/components/erp/compras/ListaProveedores.tsx` (`122` líneas):** agrega el enlace `Ver cuenta` (`rutaCuentaProveedor(p.id)`) al pie de cada tarjeta (`min-h-11` en celular) sin tocar `HojaProveedor.tsx`.
- **Prueba en vivo:** enlace «Por pagar» verificado en `/compras` (`1280x900`) abriendo `/compras/por-pagar`; enlace «Ver cuenta» verificado en `/compras/proveedores` (`375x812` y `1280x900`, `44 px` en celular) para Distribuidora Prueba y Señorial.

### Punto 24 — Cuenta del proveedor (`/compras/por-pagar/[id]`)

- **`src/components/erp/compras/porPagar/ListasCuentaProveedor.tsx` (`114` líneas, cabecera obligatoria):** «Lo que le debés» en orden original (con vencimiento dorado si venció, total, pagado y pendiente) y «Pagos» (fecha, monto, forma/cuenta, referencia, facturas aplicadas; anulados tachados con badge `Anulado` y motivo; botón `Anular` solo si `esDueno && estado !== 'anulado' && turnoAbierto`, o aviso «Salió de un turno ya cerrado: no se puede anular.» si `esDueno && !turnoAbierto`).
- **`src/components/erp/compras/porPagar/PantallaCuentaProveedor.tsx` (`115` líneas, cabecera obligatoria) y `src/app/(erp)/compras/por-pagar/[id]/page.tsx` (`54` líneas, cabecera obligatoria):** cabecera con `Debe`, `Vencido`, `Pagar` (`HojaPagarProveedor`) e `Imprimir` (`window.print()`); encabezado y total de solo impresión (`print:block` / `print:flex`) y `print:hidden` en barra lateral, cabecera de pantalla y botones `Anular`.
- **Prueba en vivo:** verificado en **Distribuidora Prueba** (`Q2,200.00`, factura `R-000011`, `10` pagos incluyendo `Q1.00` anulado tachado con motivo y `6` pagos activos con `Anular`) y **Señorial** (`Q10,299.97`, factura `5525`, «Todavía no hay pagos.») en `375`, `768`, `1024`, `1280` y `1600 px` en claro y oscuro; botones `Pagar` (`44 px`), `Imprimir` (`44 px`) y enlace `Por pagar` (`44 px`) en `375 px`; `Pagar` abre `HojaPagarProveedor` y cancela con `Esc` sin guardar.

### Punto 25 — Hoja «Anular pago»

- **`src/components/erp/compras/porPagar/HojaAnularPago.tsx` (`98` líneas, cabecera obligatoria):** muestra monto grande, fecha, forma/cuenta y facturas; aviso de confirmación («Esto devuelve Q… a lo que le debés a {proveedor}. No se puede deshacer.»); campo motivo con mínimo `MOTIVO_MINIMO_ANULAR_PAGO` (`5`) letras que deshabilita `Confirmar anulación` hasta llegar y conserva el motivo ante errores del servidor.
- **Prueba en vivo (`375x812`):** abierta sobre el pago `Transferencia · Q2,200.00` de Distribuidora Prueba; `"abc"` (`3/5`) deja el botón deshabilitado; `"Prueba motivo"` (`13/5`) lo habilita; `Cancelar` y `Confirmar anulación` miden `44 px`; cerrada con `Cancelar` sin enviar anulación.

### Puntos 26 y 27 — Capturas (`docs/capturas/ronda5/`) y checks

- **Capturas guardadas en `docs/capturas/ronda5/`:**
  - `por-pagar-375.png` y `por-pagar-1280.png`
  - `cuenta-proveedor-375.png` y `cuenta-proveedor-1280.png`
  - `anular-pago-375.png`
- **Checks técnicos:** `npm run lint` (`✔ No ESLint warnings or errors`) y `npx tsc --noEmit` (`0` errores) tras los últimos cambios. Todos los archivos tocados/creados quedaron `<= 200` líneas (el mayor nuevo/editado es `ListaPorPagar.tsx` con `140` líneas). Sin commit.

### Pendientes para Claude

- En `/compras/por-pagar`, al abrir `HojaPagarProveedor` con la tecla `P` y cerrarla con `Esc`, el foco del navegador vuelve al botón `Pagar` de esa fila en vez del botón con el nombre del proveedor.
- En `/compras/proveedores`, el nombre de «Distribuidora Prueba» se trunca (`Distribuidora P...`) en PC y el placeholder del buscador se corta en `375 px` (comportamiento previo de la tarjeta, fuera del alcance de esta ronda).

### No lo vi en pantalla

- La vista previa de impresión / captura `cuenta-proveedor-print.png`: **no lo vi en pantalla** (`webview_browser` no soporta `page.emulateMedia({ media: 'print' })` ni se abrió el diálogo nativo de impresión del sistema; por inspección del DOM vivo sí quedaron verificadas las clases `print:hidden` en barra lateral, cabecera de pantalla y botones `Anular`, así como `print:block` / `print:flex` en el encabezado y pie de impresión).
- El mensaje «Salió de un turno ya cerrado: no se puede anular.» (en los datos de prueba actuales los pagos confirmados mostraban el botón `Anular` activo y Señorial no tenía pagos): **no lo vi en pantalla**.
- Los estados vacíos («No le debés nada a ningún proveedor.» ni «No le debés nada.» en una cuenta existente) y la pantalla de `SIN_PERMISO` / error de red con un usuario sin permiso `pago.registrar`: **no lo vi en pantalla**.
- Envío real de pagos o anulaciones contra Supabase (prohibido crear datos de prueba en esta ronda): **no lo vi en pantalla**.

---

## 12. Celular compacto y pruebas de estrés — sexta ronda

Rama de trabajo: `erp/punto-venta` (solo diseño y clases; sin tocar `supabase/`, `services/`, `hooks/`, `app/api/`, `lib/ticketImpresion.ts`, Entrega 1B ni archivos de Alegra; sin cambios en textos, permisos ni lógica; sin datos de prueba y sin commit).

### Puntos 28 a 33 — Cambios por archivo y tamaños probados

- **Marco general y pantalla grande (Punto 33):**
  - `src/styles/globals.css`: agrega utilidad `.sin-barra` (`scrollbar-width: none`) para filas horizontales en celular sin barra visible.
  - `src/components/erp/MarcoErp.tsx` (`90` líneas): ajusta márgenes por tamaño (`px-3 py-3 md:px-5 md:py-5 lg:px-6 lg:py-6 xl:px-8`) y centra el contenido con `mx-auto w-full max-w-screen-2xl` (verificado a `1920 px` y `2560 px`, ancho máximo real `1536 px` sin estirarse de punta a punta).
- **Cabeceras más compactas (Punto 28):**
  - `src/components/erp/CabeceraPantalla.tsx` (`84` líneas): en celular quita el doble borde/tarjeta, pone los KPIs en `grid-cols-2` (`text-lg`, padding compacto) con el tercero a lo ancho (`col-span-2`), y deja la acción principal centrada a lo ancho debajo de `400 px` y a la derecha del título desde `400 px`. Probado en `/caja`, `/compras/por-pagar`, `/compras/por-pagar/[id]`, `/clientes`, `/pendientes` y `/miembros` en `320` a `2560 px`.
- **Pestañas y barras en una sola fila (Punto 29):**
  - `src/components/erp/caja/turno/BarraPestanasCaja.tsx` (`65` líneas): fila única deslizable (`flex-nowrap overflow-x-auto sin-barra snap-x md:w-fit max-w-full`) con `scrollIntoView` sobre la pestaña activa y soporte completo de `←` / `→` en PC y pestaña `transferencias` (`porConfirmar`). *(Nota: en la primera prueba en `768`/`820`/`1024 px` desbordaba por `md:w-fit` sin `max-w-full`; corregido y re-verificado con `0 px` de desborde.)*
  - `src/components/erp/caja/turno/ContenidoTurno.tsx` (`67` líneas): botones `Cobrar abono`, `Gestión de efectivo` y `Cerrar caja` en fila única deslizable en celular.
  - `src/components/erp/productos/ListaProductos.tsx` (`133` líneas) y `FiltrosProductos.tsx` (`72` líneas): `Nuevo producto` como acción principal y barra secundaria (`Editar`, `Categorías`, `Etiquetas`, `Combos`) + chips de filtro en filas únicas deslizables (`snap-x sin-barra`). Probado de `320` a `2560 px`.
  - `src/components/erp/caja/turno/PanelVentasCaja.tsx` (`129` líneas): KPIs en `grid-cols-2` con el tercero a lo ancho en móvil y filtros por período/estado en una sola fila deslizable.
- **Filas de ventas ordenadas y alineadas (Punto 30):**
  - `src/components/erp/caja/turno/ListaVentasTurno.tsx` (`100` líneas) y `ListaVentasHistorial.tsx` (`119` líneas): en `< 1024 px`, dos renglones fijos (renglón 1: `V-… · hora` con `whitespace-nowrap` y monto a la derecha; renglón 2: `cliente · forma de pago` con `truncate` e íconos de `44×44 px` a la derecha). En `>= 1024 px`, columnas `grid` fijas (con hueco reservado `<span aria-hidden />` donde no hay `Anular` y ancho compacto en `1024 px` para dejar `185 px` al cliente en `Registro de ventas`; en `>= 1536 px` 2 columnas alineadas en `Turno actual`). Probado en `320`, `375`, `768`, `1024`, `1280`, `1920` y `2560 px`.
- **Ticket en pantalla ordenado (Punto 31):**
  - `src/components/erp/caja/turno/VistaTicketPantalla.tsx` (`122` líneas, nuevo con cabecera obligatoria) y `HojaTicketVenta.tsx` (`60` líneas): vista previa centrada de `304 px`, cada línea en dos renglones (título arriba; detalle y subtotal abajo), totales a la derecha, letras `>= 12 px` y botones `Cerrar` / `Imprimir ticket` fijos abajo (`44 px`). Mantiene `<ZonaTicket80mm />` intacta para impresión (`Ctrl P`).
- **Espacio perdido y barrido `< 12 px` (Punto 32):**
  - `src/components/erp/PanelInicio.tsx` (`68` líneas): cuadrícula de `2` columnas en celular (`grid-cols-2`), tarjetas compactas y descripción a `2` líneas (`line-clamp-2`).
  - `src/components/erp/productos/TarjetaProducto.tsx` (`56` líneas) y `FilaProducto.tsx` (`107` líneas): precios en fila única deslizable en celular y textos `>= 12 px`.
  - `src/components/erp/caja/turno/ResumenTurno.tsx` (`48` líneas): «Fondo inicial / Efectivo / …» unificados en una sola franja (`grid-cols-2` con divisores en móvil y `flex` en tablet/PC).
  - `src/components/erp/compras/porPagar/ListaPorPagar.tsx` (`141` líneas), `clientes/TarjetaCliente.tsx` (`51` líneas), `inventario/ListaInventario.tsx` (`147` líneas), más ajuste de `gap-3` en móvil (`PantallaCaja`, `PantallaPorPagar`, `PantallaCuentaProveedor`, `PantallaClientes`, `PantallaPendientes`, `PantallaMiembros`) y reemplazo de `text-[11px]` por `text-xs` en `FilaExistencia.tsx` (`88`), `TarjetaExistencia.tsx` (`76`), `FilaKardex.tsx` (`75`), `KardexProducto.tsx` (`113`), `SemanaPedidos.tsx` (`71`), `TarjetaPedido.tsx` (`118`) y `CostoProducto.tsx` (`88`).

### Punto 34 — Tabla de estrés (pantalla × tamaño, solo lectura)

*(En `375×812` de todas las rutas listadas: `chicos = 0` botones/enlaces `< 44 px` y `0` clases `text-[10px]` / `text-[11px]`. En `1920` y `2560 px`: contenido acotado a `1536 px`.)*

| Pantalla | `320` | `360` | `375` | `414` | `812×375` | `768` | `820` | `1024×768` | `1280` | `1440` | `1920` | `2560` |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `/caja` (Turno + Registro) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ *(fix 1)* | ✅ *(fix 1)* | ✅ *(fix 1, 2)* | ✅ | ✅ | ✅ | ✅ |
| `/panel` | ✅ | — | ✅ | ✅ | ✅ | ✅ | — | ✅ | ✅ | — | ✅ | ✅ |
| `/productos` | ✅ | — | ✅ | ✅ | ✅ | ✅ | — | ✅ | ✅ | — | ✅ | ✅ |
| `/compras/por-pagar` | ✅ | — | ✅ | ✅ | ✅ | ✅ | — | ✅ | ✅ | — | ✅ | ✅ |
| `/compras/por-pagar/[id]` | ✅ | — | ✅ | — | — | ✅ | — | ✅ | ✅ | — | ✅ | — |
| `/clientes` | ✅ | — | ✅ | — | ✅ | ✅ | — | ✅ | ✅ | — | ✅ | ✅ |
| `/inventario` | ✅ | — | ✅ | — | ✅ | ✅ | — | ✅ | ✅ | — | ✅ | ✅ |
| `/compras` | ✅ | — | ✅ | — | ✅ | ✅ | — | ✅ | ✅ | — | ✅ | ✅ |
| `/vender` | ✅ | — | ✅ | — | ✅ | ✅ | — | ✅ | ✅ | — | ✅ | ✅ |
| `/pendientes` | ✅ | — | ✅ | — | ✅ | ✅ | — | ✅ | ✅ | — | ✅ | ✅ |
| `/miembros` | ✅ | — | ✅ | — | ✅ | ✅ | — | ✅ | ✅ | — | ✅ | ✅ |
| `/reportes-erp` | ✅ | — | ✅ | — | ✅ | ✅ | — | ✅ | ✅ | — | ✅ | ✅ |

- *(fix 1)*: `BarraPestanasCaja` desbordaba a `768`/`820`/`1024 px` con `md:w-fit`; se agregó `max-w-full` y volvió a pasar en los tres tamaños (`scrollX = 0`).
- *(fix 2)*: en `Registro de ventas` a `1024×768`, la columna de cliente quedaba comprimida a una letra; se ajustaron los anchos de grilla `lg:` / `xl:` en `ListaVentasHistorial.tsx` y pasó a `185 px` legibles.
- **Claro / Oscuro y teclado en PC:** verificado modo oscuro en `/caja`, `/panel`, `/productos`, `/compras/por-pagar`, `/inventario`, `/vender`, `/clientes` y `/reportes-erp`; flechas `← →` en `BarraPestanasCaja` y recorrido `Tab` + cierre `Esc` en `HojaTicketVenta` y `HojaDatosCliente` («Nuevo cliente»).

### Punto 35 — Capturas (`docs/capturas/ronda6/`) y checks

- **Antes (`7` capturas):** `caja-turno-375-antes.png`, `caja-registro-375-antes.png`, `caja-ticket-375-antes.png`, `panel-375-antes.png`, `productos-375-antes.png`, `por-pagar-375-antes.png`, `caja-turno-1920-antes.png`.
- **Después (`14` capturas):** `caja-turno-375-despues.png`, `caja-turno-768-despues.png`, `caja-turno-1280-despues.png`, `caja-turno-1920-despues.png`, `caja-registro-375-despues.png`, `caja-registro-1280-despues.png`, `caja-ticket-375-despues.png`, `caja-transferencias-1280-despues.png`, `panel-375-despues.png`, `panel-1280-despues.png`, `productos-375-despues.png`, `productos-1280-despues.png`, `por-pagar-375-despues.png`, `por-pagar-1280-despues.png`.
- **Ajuste final tras revisión visual del dueño (1 columna comprimida y desplegable):**
  - `src/components/erp/CabeceraPantalla.tsx` (`84`), `ListaProductos.tsx` (`133`) y `ListaInventario.tsx` (`147`): se reemplazó `min-[400px]:` por `sm:` para que botones como «Ir a vender» (`129×40 px`), «Nuevo producto» e «Inventario inicial» no se estiren a todo el ancho en PC/pantalla grande.
  - `src/components/erp/caja/turno/ListaVentasTurno.tsx` (`126`): pasó de 2 columnas a **1 columna vertical compacta** con nombres de cliente completos y detalle desplegable al tocar la fila (`Cliente`, `Pago`, `Hora`, `Estado`). Verificado en `1280×900` y `1920×1080`.
  - `src/components/erp/caja/transferencias/PanelTransferencias.tsx` (`78`) y `FilaTransferencia.tsx` (`114`) *(solo diseño/disposición, a pedido directo del dueño; sin tocar lógica ni textos)*: pasó de tarjetas en 2 columnas a **1 columna comprimida** (`52 px` en PC) con cliente, monto, origen/fecha, boleta corta y botones `No llegó` / `Llegó`, y detalle desplegable (`comoEntro`, quién anotó y nota) al tocar la fila. Verificado en `375×812` (`0` botones `< 44 px`, `0` desbordes) y `1280×900`.
- **Checks:** `npm run lint` (`✔ No ESLint warnings or errors`) y `npx tsc --noEmit` (`0` errores) en verde tras los últimos cambios. Todos los archivos tocados/creados `<= 147` líneas (límite `200`). Sin commit.

### Pendientes para Claude

- En `/reportes-erp` modo oscuro (`375×812`), la tarjeta «Remanente de crédito» conserva fondo claro con letra negra (contraste legible, pero rompe la estética oscura del resto de la vista — revisar en `ResumenIva.tsx`).
- En `/clientes` a `1280×900` (`md:grid-cols-2 xl:grid-cols-3`), `truncate` corta nombres largos junto al monto (`Cliente de p...` para `Cliente de prueba EVI`), mientras que en `375 px` sí se lee completo.
- Al alternar `Claro ↔ Oscuro` en vivo sin recargar, la clase `transition-colors duration-200` en `body` deja un breve desfase visual entre fondos y textos mientras corre la transición.

### No lo vi en pantalla

- Inyección por consola de nombres de 60 letras / `Q1,234,567.89` / `V-001234567`, duplicación de 50 filas con `cloneNode`, zoom del navegador al `200 %` con letra grande del sistema, y medición directa por `getComputedStyle(e).fontSize`: **no lo vi en pantalla** porque el sandbox del navegador automatizado (`webview_browser`) bloquea `page.evaluate` / mutaciones por consola (sí se midieron desbordes reales con bounding boxes, alturas `< 44 px` de botones/enlaces y ausencia de clases `< 12 px`).
- Las capturas «antes» faltantes de `768` y `1280 px` (solo se capturó el estado previo a `375 px` y `/caja` a `1920 px`) y los tamaños marcados `—` en la tabla de estrés para rutas secundarias: **no lo vi en pantalla**.
- Las hojas reservadas para Claude (`HojaDetalleVenta`, `FichaProducto`, `AsistenteProducto`, flujo de revisión en línea `RevisionEnLinea` al pulsar `Llegó`/`No llegó`) y estados vacíos de módulos con datos cargados: **no lo vi en pantalla**.

---

## 13. Optimización móvil integral (recorrido en teléfono del dueño)

Ajustes de presentación, diseño móvil y flujos visuales pedidos tras la revisión en teléfono (`14` capturas y nota de voz), sin tocar SQL, servicios, hooks, lógica de negocio ni archivos reservados de Claude.

### Cambios realizados

- **Ventanas centradas opcionales (`centrada`) solo al confirmar venta:**
  - [MarcoHoja.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/ui/MarcoHoja.tsx) (`55` líneas) y [Hoja.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/ui/Hoja.tsx) (`47` líneas): agregan la prop opcional `centrada` (`items-center justify-center p-4`, bordes redondeados y `max-h-[85dvh]`). Por instrucción del dueño, se usa **únicamente** al confirmar una venta (`Cobro listo` y `Fiado listo`), manteniendo el resto de hojas subiendo desde abajo en celular.
- **`/vender` en teléfono:**
  - [PantallaVender.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/vender/PantallaVender.tsx) (`181`) y [BuscadorVenta.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/vender/BuscadorVenta.tsx) (`185`): en móvil, el desplegable de resultados usa el ancho completo bajo buscador + `Promos` y muestra un renglón compacto por producto con precio referencial (`Desde Q…`) y flecha derecha para abrir `HojaProducto` (los botones rápidos por presentación se conservan desde `md:`). Además, en celular la distribución reserva `min-h-[calc(100dvh-9.5rem)]` con `content-between` para anclar la barra compacta abajo.
  - [HojaProducto.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/vender/HojaProducto.tsx) (`189`) y [PasoCantidadUnica.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/vender/PasoCantidadUnica.tsx) (`102`): en `PasoCantidadUnica`, el resumen de subtotal se separa con divisor superior limpio en celular.
  - [TicketVenta.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/vender/TicketVenta.tsx) (`62`), [LineaMadre.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/vender/LineaMadre.tsx) (`194`), [PanelTotal.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/vender/PanelTotal.tsx) (`108`) y [HojaResumenVenta.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/vender/HojaResumenVenta.tsx) (`131`): encabezado tipo **Carrito** con conteo de ítems, eliminación del precio duplicado en tarjetas de producto con un único sabor y presentación; en móvil, `PanelTotal` muestra una barra compacta fija abajo (`BarraCarritoMovil`: ícono de carrito + contador + total en una línea + botón `Cobrar`), liberando el centro de la pantalla (la tarjeta completa se mantiene en `lg:`). Al tocar el total se abre `Carrito del pedido` con `Vaciar carrito` incluido.
  - [HojaCobro.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/vender/HojaCobro.tsx) (`174`) y [HojaFiado.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/vender/HojaFiado.tsx) (`114`): los formularios de cobro suben desde abajo y únicamente las confirmaciones finales (`Cobro listo` / `Fiado listo` con `VUELTO A ENTREGAR`) abren `centrada`.
- **`/caja`:**
  - [ContenidoTurno.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/turno/ContenidoTurno.tsx) (`77`), [ResumenTurno.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/turno/ResumenTurno.tsx) (`50`) y [BarraPestanasCaja.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/turno/BarraPestanasCaja.tsx) (`69`): los 3 botones (`Cobrar abono`, `Gestión de efectivo`, `Cerrar caja`) quedan alineados en 1 sola fila uniforme en teléfono (`grid-cols-3`), `ResumenTurno` expande la 3.ª tarjeta impar (`last:odd:col-span-2`) para no dejar media fila vacía y las pestañas ganan aire en celular.
  - [ListaVentasTurno.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/turno/ListaVentasTurno.tsx) (`132`): tarjetas compactas en móvil eliminando el espacio vacío vertical entre número/hora y cliente/botones, conservando intacta la fila única de 1 columna en PC (`lg:`).
  - [HojaTicketVenta.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/turno/HojaTicketVenta.tsx) (`64`) y [VistaTicketPantalla.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/turno/VistaTicketPantalla.tsx) (`132`): columnas `Detalle / Subtotal` con divisores suaves entre productos.
  - [PanelTransferencias.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/transferencias/PanelTransferencias.tsx) (`97`), [FilaTransferencia.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/transferencias/FilaTransferencia.tsx) (`97`) y nuevo [HojaRevisionTransferencia.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/transferencias/HojaRevisionTransferencia.tsx) (`139`): reemplaza los botones grandes y el formulario incrustado en cada fila por filas compactas (`Revisar ›`) que abren la ventana emergente `HojaRevisionTransferencia` para decidir **«Sí, llegó» / «No llegó»** con nota y datos completos.
- **`/productos`:**
  - [FiltrosProductos.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/productos/FiltrosProductos.tsx) (`88`), [ListaProductos.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/productos/ListaProductos.tsx) (`140`) y [FilaProducto.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/productos/FilaProducto.tsx) (`121`): `SelectorCategoria`, `Agrupar` y `Lista | Cuadrícula` en la misma fila en móvil/tablet/PC, y categoría + SKU comprimidos en 1 línea en celular.
- **`/clientes`, `/clientes/[id]` y `HojaAbono`:**
  - [gruposNavErp.ts](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/gruposNavErp.ts) (`129`), [PantallaClientes.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/clientes/PantallaClientes.tsx) (`96`), [PantallaCuentaCliente.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/clientes/PantallaCuentaCliente.tsx) (`116`) y [HojaCredito.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/clientes/HojaCredito.tsx) (`64`): se renombran las etiquetas visibles a **«Clientes»** y **«Crédito»** en lugar de «Clientes y fiado» / «Fiado» (sin alterar lógica ni rutas).
  - [TarjetaCliente.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/clientes/TarjetaCliente.tsx) (`94`): tarjeta táctil desplegable con vista rápida (límite, disponible y acceso directo a `Ver cuenta` y `Abonar`).
  - [ListasCuenta.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/clientes/ListasCuenta.tsx) (`98`): contadores por sección, badge `Vencida`, progreso de abonos y aviso limpio cuando el rol no ve montos.
  - [HojaAbono.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/clientes/HojaAbono.tsx) (`154`) y nuevo [ConfirmacionAbono.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/clientes/ConfirmacionAbono.tsx) (`87`): reemplaza `<select>` nativo por tarjetas visuales de cuenta (`role="radiogroup"`), limpia el `error` al cambiar de forma de pago o campo y agrega secuencia **«Procesando abono…» → «¡Abono registrado!»** estilo EVI.

### Nota del dueño para Claude (lógica y permisos)

1. **Ocultar módulos y pantallas sin permiso en navegación, Panel y buscador:** cuando a una persona se le asigna un rol con permisos limitados, hoy sigue viendo enlaces o tarjetas hacia pantallas donde luego choca con bloqueos (ejemplo: *«Tu rol no recibe mercadería»*). El dueño pide que **no se muestren en el menú lateral, Panel, menú «Más», Compras ni `BuscadorErp`** los módulos, subrutas o acciones a los que ese rol no tiene acceso.
2. **Filtrar cuentas en efectivo en `HojaAbono` (`useCuentaCliente`):** cuando se elige Transferencia, Depósito o Tarjeta al registrar un abono en `/clientes/[id]`, `useCuentaCliente` pasa también `Cajón` dentro de `cuentasDinero`. Filtrarlo en el hook para mostrar solo cuentas bancarias/no efectivo (como hace `v.bancos.bancos` en `HojaCobro`).

---

## 14. Tablet cómoda y detalles — séptima ronda (Aty)

Fecha: 12-dic-2026. Cambios aplicados estrictamente en JSX/clases de `src/components/` y `src/styles/globals.css`, conservando los ajustes previos de Claude (`ListaVentasTurno.tsx` con `lg:grid-cols-subgrid` y `span`, `FilaProducto.tsx` → `Precios` con `min-w-0`, `HojaAbono`, `ConfirmacionAbono`, `PantallaCuentaCliente`, `HojaRevisionTransferencia`, `lib/accesoErp.ts`, `gruposVisibles` y los archivos sin commit de las ideas de Alegra).

### Punto 36 — Tablet con botones de 44 px (`768` y `820 px`)

- **Archivos:** [Button.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/ui/Button.tsx) (`69`), [SelectorVista.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/SelectorVista.tsx) (`38`), [ModoEdicion.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/ModoEdicion.tsx) (`54`), [GruposCategoria.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/GruposCategoria.tsx) (`59`), [CabeceraPantalla.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/CabeceraPantalla.tsx) (`89`), [ListaProductos.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/productos/ListaProductos.tsx) (`140`), [FiltrosProductos.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/productos/FiltrosProductos.tsx) (`99`), [FilaProducto.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/productos/FilaProducto.tsx) (`126`), [TarjetaProducto.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/productos/TarjetaProducto.tsx) (`57`), [ListaInventario.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/inventario/ListaInventario.tsx) (`155`), [FiltrosInventario.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/inventario/FiltrosInventario.tsx) (`69`), [BarraClienteVenta.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/vender/BarraClienteVenta.tsx) (`85`), [PantallaVender.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/vender/PantallaVender.tsx) (`181`), [BarraPestanasCaja.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/turno/BarraPestanasCaja.tsx) (`82`) y [ContenidoTurno.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/turno/ContenidoTurno.tsx) (`77`).
- **Qué hice:** pasé la reducción de altura (`h-10`, `min-h-10`, `min-h-9`, `min-h-8`, `min-h-0`, `size-9`) de `md:` a `lg:` para que en tablet (`768` y `820 px`) los botones y enlaces conserven al menos `44 px` de alto táctil y bajen de tamaño recién en PC (`>= 1024 px`).
- **Cómo lo probé:** verificado en navegador a `768×1024` (`/productos`, `/vender`, `/caja`, `/compras/por-pagar`) y `820×1180` (`/inventario`, `/compras/por-pagar`) con `0` botones ni enlaces `< 44 px` (`chicos = 0`). *(Observación: en `/productos` a `768 px` y `/inventario` a `820 px`, el `<select>` nativo `Todas las categorías` mide `40 px`.)*

### Punto 37 — Pestañas de Caja en tablet y chips de Productos en celular

- **Archivos:** [BarraPestanasCaja.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/turno/BarraPestanasCaja.tsx) (`82`) y [FiltrosProductos.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/productos/FiltrosProductos.tsx) (`99`).
- **Qué hice:** envolví ambos carriles horizontales en un contenedor `relative` con degradado derecho (`after:from-transparent after:to-surface` en Caja y `after:to-light` en chips de Productos) que se muestra únicamente mientras queda contenido a la derecha (`scrollLeft + clientWidth < scrollWidth - 2`), manteniendo `useFocoConFlechas` y `scrollIntoView`.
- **Cómo lo probé:** en `768×1024` (`/caja`) y `375×812` (`/productos`) se ve la pista suave en el borde derecho sin desbordes.

### Punto 38 — Productos en PC y pantalla grande (`1280` y `1920 px`)

- **Archivos:** [ListaProductos.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/productos/ListaProductos.tsx) (`140`) y [FilaProducto.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/productos/FilaProducto.tsx) (`126`).
- **Qué hice:** limité el listado en vista `lista` con `max-w-6xl` para evitar el estiramiento a `1512 px` en pantallas grandes, ajusté las columnas `COLUMNAS` con anchos acotados (`18rem / 13rem` en `lg:`, `21rem / 14rem` en `xl:`) y puse `shrink-0 whitespace-nowrap` en el SKU (`P-000003`) para que nunca se recorte a `1280 px`, conservando intacto `Precios` (`min-w-0`).
- **Cómo lo probé:** capturas en `1280×900` (SKU completos legibles) y `1920×1080` (lista acotada y compacta).

### Punto 39 — Detalles de revisión y modo oscuro

- **Panel (`PanelInicio.tsx`, `76`):** agregué selectores `:has(>li:nth-child(...):last-child)` en `lg:` para repartir parejas cuadrículas de `3`, `5`, `6` y `9` tarjetas (para 9 quedan 3×3 en `1280×900` sin «Reportes» huérfana).
- **`/pendientes` (`TarjetaAutorizacion.tsx`, `100`):** cada dato de `Detalle` va envuelto en `<span className="whitespace-nowrap">` para que «A crédito: Q8.00» no se parta en dos renglones a `375 px`.
- **`/caja` → Registro de ventas (`ListaVentasHistorial.tsx`, `129`):** en `< lg`, la forma de pago baja a su propia línea debajo del cliente para evitar truncarse, y las ventas anuladas usan `text-muted line-through` (en vez de `opacity-60`) mejorando el contraste en oscuro y claro.
- **`/caja` → Turno actual y Resumen (`ContenidoTurno.tsx` `77`, `ResumenTurno.tsx` `50`, `ListaVentasTurno.tsx` `133`):** `ContenidoTurno` usa `flex-wrap` con `whitespace-nowrap` para que «Gestión de efectivo» quede en 1 renglón y «Cerrar caja» ocupe parejo en celular; `ResumenTurno` usa `gap-px bg-line` + `last:odd:col-span-2 last:odd:flex last:odd:items-center last:odd:justify-between` para dar una franja limpia a «Transferencia Q200.00»; en `ListaVentasTurno` solo actualicé `opacity-60` → `text-muted` preservando `lg:grid-cols-subgrid` y los `span` del botón.
- **Modo oscuro (`ResumenIva.tsx` `49`, `globals.css` `179`):** en `/reportes-erp`, «Remanente de crédito» usa `dark:bg-surface dark:text-dark dark:ring-1 dark:ring-line` con `dark:text-mint-dark` en el monto; en `globals.css` quité `transition-colors duration-200` de `body` para eliminar el desfase blanco/oscuro al alternar tema en vivo.
- **Clientes 1280 (`PantallaClientes.tsx`, `96`):** moví `xl:grid-cols-3` → `2xl:grid-cols-3` para que a `1280×900` se usen 2 columnas amplias donde `Cliente de prueba EVI` se lee íntegro.

### Punto 40 — Menú con pocas entradas

- **Archivos:** [NavInferiorErp.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/NavInferiorErp.tsx) (`57`) y [HojaMasErp.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/HojaMasErp.tsx) (`72`).
- **Qué hice:** centré los enlaces de la barra inferior dentro de `mx-auto flex w-full max-w-2xl` (evita separación excesiva en tablet con 3 enlaces), oculté la grilla de enlaces directos en `HojaMasErp` cuando está vacía y adapté el grid de grupos a `1` o `2` columnas según cantidad. No toqué `useAccesoErp` ni `gruposVisibles`.

### Punto 41 — Capturas (`docs/capturas/ronda7/`), tabla de estrés y checks

- **Capturas guardadas (`24` archivos):**
  - **Antes (`11`):** `panel-1280-antes.png`, `caja-turno-375-antes.png`, `caja-turno-375-oscuro-antes.png`, `reportes-375-oscuro-antes.png`, `caja-registro-375-antes.png`, `caja-tabs-768-antes.png`, `productos-375-antes.png`, `productos-768-antes.png`, `productos-1920-antes.png`, `vender-768-antes.png`, `clientes-1280-antes.png`.
  - **Después (`13`):** los 11 pares correspondientes más `inventario-820-despues.png` y `productos-1280-despues.png`.

| Pantalla | `375` (Claro) | `375` (Oscuro) | `768` | `820` | `1280` | `1920` |
|---|---|---|---|---|---|---|
| `/panel` | — | — | — | — | ✅ | — |
| `/caja` (Turno + Tabs + Registro) | ✅ | ✅ | ✅ | — | — | — |
| `/productos` | ✅ | — | ✅ | — | ✅ | ✅ |
| `/vender` | — | — | ✅ | — | — | — |
| `/inventario` | — | — | — | ✅ | — | — |
| `/clientes` | ✅ (`/clientes/[id]`) | — | — | — | ✅ | — |
| `/compras/por-pagar` | — | — | ✅ | ✅ | — | — |
| `/pendientes` | ✅ | — | — | — | — | — |
| `/reportes-erp` | — | ✅ | — | — | — | — |

- **Checks:** `npm run lint` (`✔ No ESLint warnings or errors`) y `npx tsc --noEmit` (código `0`). Todos los archivos tocados `<= 181` líneas (`ListaProductos.tsx` `140`, `ListaInventario.tsx` `155`, `PantallaVender.tsx` `181`, resto `<= 133`). Sin commit.

### Pendientes para Claude

- El `<select>` nativo «Todas las categorías» en `/productos` (`768 px`) e `/inventario` (`820 px`) mide `40 px` (proviene de `SelectorCategoria.tsx` / `Select`; solo afecta a selects nativos, todos los `<button>` y `<a>` ya miden `>= 44 px`).
- Siguen vigentes los dos puntos de negocio de §13 (ocultar módulos/accesos sin permiso en navegación/Panel/buscador — aunque `lib/accesoErp.ts` y `gruposVisibles` ya avanzaron el menú — y revisar cuentas de caja en `useCuentaCliente`).

### No lo vi en pantalla

- Simulación por consola de `PanelInicio` con 4, 5, 6, 7 y 8 tarjetas, ni borrado de enlaces en `nav[aria-label="Módulos"]` para roles de bodeguero/contador (`NavInferiorErp` y `HojaMasErp` con `2–3` enlaces), ni inyección por consola de nombres de 60 letras / 50 filas clonadas / zoom `200 %`, ni contraste numérico medido en una venta anulada específica dentro de `Turno actual` (en `375` solo había `0` anuladas en turno y sí se vio `V-000025 Anulada` en `Registro de ventas` claro): **no lo vi en pantalla**.
- Anchos secundarios marcados `—` en la tabla de estrés (`320`, `360`, `414`, `812×375`, `1024×768`, `1440`, `2560 px`): **no lo vi en pantalla**.



---

## 15. Pantallas que faltaban, estados, teclado e impresión — octava ronda (Aty)

Fecha: 14-dic-2026. Cambios aplicados estrictamente en `src/components/` y `src/styles/globals.css`, sin tocar `supabase/`, `src/services/`, `src/hooks/`, `src/app/api/`, `lib/accesoErp.ts`, `gruposVisibles` ni los archivos protegidos del flujo nuevo de productos (`/productos/nuevo`, `/productos/[id]`, `BarraAccionesPaso.tsx`, `FichaProducto.tsx`, `AsistenteProducto.tsx`, `FranjaNumeros.tsx`, `lib/cifrasDetalle.ts`). Sin commit ni datos de prueba.

### Punto 46 — Los 4 arreglos de la ronda 7

- **Productos en 1920 px ([ListaProductos.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/productos/ListaProductos.tsx), `143`):** moví `mx-auto w-full max-w-6xl` al contenedor externo cuando `vista === 'lista'` para alinear encabezado, filtros y filas; unifiqué el botón de error con `Button variant="soft"` y di `min-h-11` al enlace de crear producto.
- **Autorizaciones en `/pendientes` ([TarjetaAutorizacion.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/pendientes/TarjetaAutorizacion.tsx), `100`):** en `< sm` el bloque de detalle pasa a `grid-cols-1 gap-0.5` ocultando el separador `·` (`hidden sm:inline`), evitando puntos huérfanos al envolver líneas en `375 px`.
- **Filtros del historial en `/caja` ([PanelVentasCaja.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/turno/PanelVentasCaja.tsx), `141`):** integré `useDesbordeDerecho` con degradado derecho en el carril de chips, `scrollIntoView` en el chip activo, `aria-pressed` en período y estado, y `size-11 lg:size-8` en el botón de limpiar búsqueda.
- **Sin duplicación en historial ([ListaVentasHistorial.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/turno/ListaVentasHistorial.tsx), `129`):** consolidé `{formas}` en un único bloque responsivo (`flex-col lg:order-3 lg:flex-row lg:items-center`) con separador `·` visible desde `lg:`.

### Punto 42 — Pantallas restantes (`min-h-11` hasta `lg:`, cifras `tabular whitespace-nowrap`, `>= 12 px` y tema oscuro)

- **Transversal ([Segmentado.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/Segmentado.tsx), `41`):** pasé la reducción `sm:h-9 sm:min-h-0` a `lg:` para conservar altura táctil de `44 px` también en tablet (`768` px).
- **Caja y cuentas:** [ListaCuentas.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/ListaCuentas.tsx) (`101`), [TarjetaCuenta.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/TarjetaCuenta.tsx) (`66`), [ListaMovimientos.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/ListaMovimientos.tsx) (`47`), [AsistenteMovimiento.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/movimiento/AsistenteMovimiento.tsx) (`174`) y [PasosMovimiento.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/movimiento/PasosMovimiento.tsx) (`115`). Migré archivadas de `opacity-60` a `bg-light text-muted`, agregué `tabular whitespace-nowrap` en saldos/montos y `min-h-11 lg:...` en migas, destinos y regreso.
- **Compras, facturas, proveedores, pedidos y recepción:** [PanelCompras.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/inicio/PanelCompras.tsx) (`91`), [ListaCompras.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/ListaCompras.tsx) (`109`), [ListaFacturas.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/ListaFacturas.tsx) (`127`), [FilaFactura.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/FilaFactura.tsx) (`90`), [PapelesPendientes.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/registradas/PapelesPendientes.tsx) (`93`), [ListaAnuladas.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/registradas/ListaAnuladas.tsx) (`50`), [CamposPago.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/CamposPago.tsx) (`62`), [SeccionesCompra.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/compra/SeccionesCompra.tsx) (`112`), [ComparaBodega.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/compra/ComparaBodega.tsx) (`54`), [RegistrarCompra.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/compra/RegistrarCompra.tsx) (`106`, barra inferior sticky en `< xl`), [ElegirRecepcion.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/compra/ElegirRecepcion.tsx) (`56`), [HojaConfirmarCompra.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/compra/HojaConfirmarCompra.tsx) (`87`), [ListaProveedores.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/ListaProveedores.tsx) (`129`), [HojaProveedor.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/HojaProveedor.tsx) (`122`, rejilla `grid-cols-1 sm:grid-cols-2`), [CamposPedido.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/CamposPedido.tsx) (`110`, frecuencia `grid-cols-2 sm:grid-cols-4`), [CalendarioPedidos.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/pedidos/CalendarioPedidos.tsx) (`136`), [HoyPedidos.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/pedidos/HoyPedidos.tsx) (`89`), [ListaPedidos.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/pedidos/ListaPedidos.tsx) (`102`), [SemanaPedidos.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/pedidos/SemanaPedidos.tsx) (`80`, `useDesbordeDerecho` + `bg-light text-muted` en días pasados), [TarjetaPedido.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/pedidos/TarjetaPedido.tsx) (`126`), [HojaCerrarPedido.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/pedidos/HojaCerrarPedido.tsx) (`82`), [HojaMandarPedido.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/pedidos/HojaMandarPedido.tsx) (`82`), [FilaRecepcion.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/recepcion/FilaRecepcion.tsx) (`133`), [BonificacionesLinea.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/recepcion/BonificacionesLinea.tsx) (`126`), [DesgloseUnidades.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/recepcion/DesgloseUnidades.tsx) (`56`), [TicketRecepcion.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/recepcion/TicketRecepcion.tsx) (`68`), [PasosFinRecepcion.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/recepcion/PasosFinRecepcion.tsx) (`109`), [CamposLote.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/recepcion/CamposLote.tsx) (`55`) y [RevisarRecepcion.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/recepcion/RevisarRecepcion.tsx) (`99`). Eliminé los `text-[11px]` (`text-xs`), quité la doble caja en `PanelCompras` y ajusté contraste oscuro en el acceso principal de Compras.
- **Inventario y Kardex:** [ListaInventario.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/inventario/ListaInventario.tsx) (`155`), [CampoFila.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/inventario/CampoFila.tsx) (`25`), [BuscadorProducto.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/inventario/BuscadorProducto.tsx) (`68`), [ChipsUbicacion.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/inventario/ChipsUbicacion.tsx) (`41`), [FilaInicial.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/inventario/FilaInicial.tsx) (`73`), [InventarioInicial.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/inventario/InventarioInicial.tsx) (`85`), [PieConfirmar.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/inventario/PieConfirmar.tsx) (`73`, `sticky bottom-2 z-10 lg:bottom-4`), [LotesPendientes.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/inventario/LotesPendientes.tsx) (`74`), [AsistenteMovimiento.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/inventario/movimiento/AsistenteMovimiento.tsx) (`92`), [FilaMovimiento.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/inventario/movimiento/FilaMovimiento.tsx) (`144`), [PasoRevisar.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/inventario/movimiento/PasoRevisar.tsx) (`102`), [TarjetaOpcion.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/inventario/movimiento/TarjetaOpcion.tsx) (`42`, evita destello blanco de `bg-fuerte` en modo oscuro), [KardexProducto.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/kardex/KardexProducto.tsx) (`119`) y [FilaKardex.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/kardex/FilaKardex.tsx) (`81`).
- **Catálogo y Miembros:** [Categorias.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/categorias/Categorias.tsx) (`121`), [TarjetaCategoria.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/categorias/TarjetaCategoria.tsx) (`86`), [PantallaCombos.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/combos/PantallaCombos.tsx) (`75`), [TarjetaCombo.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/combos/TarjetaCombo.tsx) (`92`), [ElegirPresentaciones.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/combos/ElegirPresentaciones.tsx) (`94`), [HojaEditarCombo.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/combos/HojaEditarCombo.tsx) (`90`, rejilla `sm:grid-cols-2` y barra inferior sticky), [Etiquetas.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/etiquetas/Etiquetas.tsx) (`62`), [ElegirProductos.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/etiquetas/ElegirProductos.tsx) (`85`), [ColaEtiquetas.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/etiquetas/ColaEtiquetas.tsx) (`113`), [Etiqueta.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/etiquetas/Etiqueta.tsx) (`38`), [ListasPrecios.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/precios/ListasPrecios.tsx) (`89`), [FilaLista.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/precios/FilaLista.tsx) (`74`), [TarjetaMiembro.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/miembros/TarjetaMiembro.tsx) (`103`, `flex-wrap` en confirmación de rol y `bg-light text-muted` en inactivos) y [HojaAgregarMiembro.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/miembros/HojaAgregarMiembro.tsx) (`107`, `min-w-0 break-words` en ficha de PIN).

### Punto 43 — Estados de carga, vacío y error

Unifiqué visualmente los botones de error en [ListaProductos.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/productos/ListaProductos.tsx), [ListaFacturas.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/ListaFacturas.tsx), [ListaInventario.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/inventario/ListaInventario.tsx) y [ReporteContador.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/reportes/ReporteContador.tsx) (`bg-gold-soft text-gold-ink` + `<Button variant="soft">Reintentar</Button>`). Inventario de estados leído en los `page.tsx` y componentes principales:

| Ruta | Carga | Vacío | Error y recuperación |
|---|---|---|---|
| `/panel` | Vía `MarcoErp` (`EstadoErp`) | Sin mensaje si un rol queda con `0` tarjetas (ver Pendientes) | Vía `MarcoErp` (`EstadoErp`, sin reintento) |
| `/vender`, `/pendientes` | Componente propio | Componente propio | Componente propio con acción de recarga (`onRecargar`) |
| `/caja` | `PantallaCaja` (`isLoading`) | Subpaneles / turno cerrado | `PantallaCaja` con `onReintentar={caja.recargar}` |
| `/caja/cuentas` | `EsqueletoLista` | Sin mensaje si `cuentas` vacío (siempre existe Cajón si cargó bien) | Alerta dorada en `ListaCuentas` **sin botón Reintentar**; permiso usa `EstadoErp` |
| `/compras` | `EsqueletoLista` | Texto claro + CTA | Alerta dorada en `ListaCompras` **sin botón Reintentar** |
| `/compras/facturas` | `EsqueletoLista` | Texto claro en lista y por filtro | Alerta dorada con `Button variant="soft"` (`onReintentar`) |
| `/compras/facturas/nueva` | Vía `useAsyncData` + `EstadoErp` en página | `ElegirRecepcion` si no hay entregas pendientes | `EstadoErp` en página (sin `onReintentar`) |
| `/compras/pedidos` | `EsqueletoLista` / placeholders | Mensajes dedicados en semana, hoy y por llegar | Alerta en `CalendarioPedidos` **sin Reintentar**; `ListaPedidos` sí tiene `Reintentar` |
| `/compras/pedidos/nuevo`, `/compras/recibir` | `EstadoErp` en `page.tsx` | Asistente paso a paso / mensaje en buscador vacío | `EstadoErp` en `page.tsx` (sin `onReintentar`) |
| `/compras/por-pagar` | `EsqueletoLista` | Mensaje dedicado | Alerta dorada + `Button variant="soft"` (`onRecargar`); permiso con `EstadoErp` |
| `/compras/por-pagar/[id]` | `EsqueletoLista` | Mensajes en deudas y abonos | Alerta dorada + `Button variant="soft"` (`onRecargar`); permiso/404 con `EstadoErp` |
| `/compras/proveedores` | `EsqueletoLista` | Mensaje dedicado y por búsqueda | Alerta dorada en `ListaProveedores` **sin botón Reintentar** |
| `/inventario` | `EsqueletoLista` | `Vacio` diferenciado (catálogo vacío vs filtro sin resultados) | Alerta dorada + `Button variant="soft"` (`onReintentar`) |
| `/inventario/[id]`, `/inventario/inicial`, `/inventario/movimiento`, `/inventario/lotes-pendientes` | `EstadoErp` en `page.tsx` | Mensajes dedicados en cada lista/kardex | `EstadoErp` en `page.tsx` (sin `onReintentar`) |
| `/productos/categorias`, `/productos/combos`, `/productos/etiquetas`, `/productos/listas` | `EsqueletoLista` | Mensajes dedicados (`Arbol`, `SinCombos`, `Vacia`, lista) | `EstadoErp` en `page.tsx` (sin `onReintentar`) |
| `/clientes`, `/reportes-erp` | `EsqueletoLista` / carga propia | Mensaje dedicado (clientes, libro de compras, movimientos) | Error con botón de recarga (`onReintentar` / `recargar`) |
| `/clientes/[id]` | `EstadoErp` | Subsecciones con vacío | `EstadoErp` en `page.tsx` (sin `onReintentar`) |
| `/miembros` | `EsqueletoLista` | Mensaje dedicado | Alerta + `Button variant="soft"` (`onReintentar`); sin permiso usa `<p role="alert">` suelto |

### Punto 44 — Teclado en PC

- Agregué foco visible explícito (`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary`) en [CampoFila.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/inventario/CampoFila.tsx) (`25`), en las opciones de [BuscadorProducto.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/inventario/BuscadorProducto.tsx) (`68`) y en el `<textarea>` de [HojaMandarPedido.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/pedidos/HojaMandarPedido.tsx) (`82`). Las interacciones JS (`← →`, `Enter`, `Esc`) se dejan anotadas para Claude.

### Punto 45 — Impresión (`80 mm`, etiquetas y reportes)

- **Marco y estilos globales ([MarcoErp.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/MarcoErp.tsx) `97`, [globals.css](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/styles/globals.css) `190`):** agregué `print:h-auto print:overflow-visible` y `print:overflow-visible print:p-0` en `<main>` para evitar recortes a una página; en `@media print` forcé fondo `#ffffff` y texto `#000000` en `html, body` (aunque esté activo `.dark`) y refiné `.pagina-termica` con `break-inside: avoid` y `.pagina-termica:last-child { break-after: auto; }`.
- **Etiquetas y tickets ([ZonaImpresion.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/etiquetas/ZonaImpresion.tsx) `53`, [Etiquetas.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/etiquetas/Etiquetas.tsx) `62`, [Etiqueta.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/etiquetas/Etiqueta.tsx) `38`, [Ticket80mm.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/vender/Ticket80mm.tsx) `155`, [VistaTicketPantalla.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/turno/VistaTicketPantalla.tsx) `132`):** oculté la UI de selección/cola al imprimir (`print:hidden`), devolví `null` cuando la cola está vacía y evité cortes/solapes en nombres de productos, clientes y montos (`min-w-0 break-words` + `shrink-0 whitespace-nowrap`).
- **Reportes y estado de cuenta ([EncabezadoReporte.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/reportes/EncabezadoReporte.tsx) `69`, [ReporteContador.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/reportes/ReporteContador.tsx) `112`, [ResumenIva.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/reportes/ResumenIva.tsx) `49`, [LibroCompras.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/reportes/LibroCompras.tsx) `157`, [PagosYSaldos.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/reportes/PagosYSaldos.tsx) `63`, [MovimientosReporte.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/reportes/MovimientosReporte.tsx) `60`, [PantallaCuentaProveedor.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/porPagar/PantallaCuentaProveedor.tsx) `123`, [ListasCuentaProveedor.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/porPagar/ListasCuentaProveedor.tsx) `121`):** nombre de empresa y NIT visibles al imprimir, tabla sin recorte ni encabezado partido (`print:overflow-visible print:min-w-0`, `print:break-inside-avoid` por fila en lugar de la sección completa), fondos blancos en impresión y pista `useDesbordeDerecho` en `LibroCompras`. En `ReporteContador.tsx` extraje `DetalleMes` para cumplir el límite de `<= 40` líneas por función.

### Puntos 47–48 — Capturas, pruebas y checks

- **Capturas (`docs/capturas/ronda8/`):** `productos-1920-claro-antes.png` (captura previa de `/productos` vista Lista en `1920×1080` claro).
- **Checks técnicos ejecutados tras el último cambio:**
  - `npm run lint`: `✔ No ESLint warnings or errors` (código `0`).
  - `npx tsc --noEmit`: código `0` (sin errores de tipos).
  - Conteo de líneas en archivos modificados (`src/`): máximo `174` líneas en `.ts`/`.tsx` (`AsistenteMovimiento.tsx` `174`, `LibroCompras.tsx` `157`, `ListaInventario.tsx` `155`, `Ticket80mm.tsx` `155`, `ListaProductos.tsx` `143`, `PanelVentasCaja.tsx` `141`, resto `<= 136`; `globals.css` `190`).
  - Búsqueda `Select-String` en `src/components/erp`: sin regresiones `md:h-*`/`md:size-*`/`md:min-h-*` ni `text-[11px]` en ninguno de los archivos editados (solo quedan en papel térmico `Ticket80mm.tsx` y en los archivos protegidos no tocados).

### Pendientes para Claude

1. **Botón «Reintentar» en `EstadoErp` y pantallas sin recarga:** `EstadoErp` solo recibe `{ tipo, titulo, mensaje }`; agregar prop opcional `onReintentar` permitiría ofrecer recuperación en `/productos/categorias`, `/productos/listas`, `/productos/etiquetas`, `/productos/combos`, `/inventario/[id]`, `/inventario/inicial`, `/inventario/movimiento`, `/inventario/lotes-pendientes`, `/compras/facturas/nueva`, `/compras/pedidos/nuevo`, `/compras/recibir` y `/clientes/[id]`. También faltan botones de recarga en `ListaCompras`, `ListaProveedores`, `CalendarioPedidos` y `ListaCuentas`.
2. **Permiso denegado en `/miembros`:** reemplazar `<p role="alert">Solo el Dueño…</p>` en `app/(erp)/miembros/page.tsx` por `<EstadoErp tipo="sin-empresa" ... />` para mantener consistencia con el resto del ERP.
3. **`PanelInicio` con 0 módulos:** si un rol quedara sin rutas permitidas en `MODULOS.filter(...)`, hoy renderiza un `<ul>` vacío sin mensaje explicativo.
4. **Teclado en PC (lógica JS):** faltan flechas `← →` en `Segmentado`, navegación con `↑ ↓` y `Enter` en `BuscadorProducto` y `BuscadorVenta`, y envolver formularios sueltos donde falta envío con `Enter` o cierre con `Esc`.
5. **Pendientes previos en archivos protegidos / de negocio:** `<select>` nativo de `40 px` en `SelectorCategoria`, ocultamiento de módulos/accesos sin permiso en navegación/Panel/buscador, filtrado de cuentas en efectivo en `useCuentaCliente`, y los `md:h-10` / `md:min-h-9` / `text-[11px]` que permanecen en los archivos WIP de Alegra (`BarraAccionesPaso.tsx`, `FichaProducto.tsx`, `TarjetaPrecios.tsx`, `AsistenteProducto.tsx`, `PasoRevisar.tsx`).

### No lo vi en pantalla

- El navegador integrado (`webview_browser`) falló con `BLOCKED / WEBVIEW_TIMEOUT` (`timed out after 1m0s waiting for AUIT webview to fulfill browser action "script"`) al intentar verificar tras los cambios, por lo que **no lo vi en pantalla**:
  - Ninguna captura «después» (`docs/capturas/ronda8/` solo contiene `productos-1920-claro-antes.png`).
  - Medición real en navegador vivo de `scrollX`, botones `< 44 px`, texto `< 12 px`, contraste en claro/oscuro, teclado (`Ctrl K`, `Tab`, `Esc`), búsquedas vacías (`"zzzz"`), consola ni vista previa de impresión (`@media print`) en ninguno de los anchos (`320`, `360`, `375`, `414`, `768`, `812×375`, `1024×768`, `1280`, `1440`, `1920`, `2560 px`).


---

## 16. Comprobación en pantalla — novena ronda (Aty)

Fecha: 15-dic-2026. Continuación desde «Estado al 15-dic» (puntos 50 a 56 de `docs/ANTIGRAVITY_TAREAS.md`) con sesión activa en `http://localhost:3000/panel` (empresa «Deposito Kandy», rol Dueño) mediante el navegador integrado (`webview_browser` vía subagente `browser`), ya que las herramientas de Chrome DevTools MCP (`list_pages`, `emulate`, `evaluate_script`) no estuvieron expuestas en la sesión. Sin `git commit`, sin datos creados/mutados en Supabase, y sin tocar `supabase/`, `src/services/`, `src/hooks/`, `src/app/api/`, `lib/accesoErp.ts`, `lib/cn.ts`, `tokens.ts`, `globals.css` ni los archivos WIP de Alegra.

### Punto 50 — Arreglos conocidos y pruebas de estrés por ancho

**Arreglos aplicados y verificados en pantalla:**
- **`/vender` acostado (`812×375`, `667×375`) y `320×568`:**
  - [PantallaVender.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/vender/PantallaVender.tsx) (`181`): variantes `[@media(max-height:580px)]:min-h-0`, `[@media(max-height:580px)]:content-start` y `[@media(max-height:580px)]:static [@media(max-height:580px)]:pb-0` (más compactación de espacio en `max-height:480px`) para que `BarraCarritoMovil` deje de flotar sobre la zona de productos/ticket tanto en celular acostado (`812×375`, `667×375`) como en celular chico (`320×568`, donde quedaba encima del párrafo de ayuda).
  - [BarraClienteVenta.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/vender/BarraClienteVenta.tsx) (`85`): compactación de relleno e ícono en `max-height:480px` y `sr-only` en el rótulo superior `"Cliente"` conservando `min-h-11` en los botones.
  - [PanelTotal.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/vender/PanelTotal.tsx) (`108`): relleno compacto en `BarraCarritoMovil` bajo `max-height:480px`.
  - [TicketVenta.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/vender/TicketVenta.tsx) (`62`): `py-6 sm:py-12` en la tarjeta vacía para ganar margen vertical en `320×568`.
  - [MarcoErp.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/MarcoErp.tsx) (`97`): compactación superior `[@media(max-height:480px)]:pt-2 [@media(max-height:480px)]:pb-5` (preservando `pb-5` para no desbordar `BarraAccionesPaso` sobre la barra inferior) y `[@media(max-height:480px)]:mb-2` en la cabecera móvil.
  - Verificado en vivo: en `812×375` y `667×375`, `cartBarBox.y (427.5) > emptyTicket.bottom (417.5)`; en `320×568` (ya cargado sin «Cargando…»), `cartBarTop (519.5) >= emptyCardBottom (503.5)` (`16 px` libres), `chicos = 0`, `scrollX = false`.
- **`/productos` a `320 px` (`320×568` y `360×740`):**
  - [ListaProductos.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/productos/ListaProductos.tsx) (`147`): agregado `useDesbordeDerecho` en `AccionesSecundarias` con degradado derecho (`after:to-light`) mientras queden botones por deslizar.
  - [FiltrosProductos.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/productos/FiltrosProductos.tsx) (`86`): `flex-wrap` y `min-w-[11.5rem]` en el contenedor de `SelectorCategoria` para que «Todas las categorías» nunca se parta en dos renglones a `320 px`.
- **`/caja` a `320 px` y `360 px`:**
  - [CabeceraPantalla.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/CabeceraPantalla.tsx) (`89`): quitado `truncate` en `n.texto` para que «vendido en el turno» envuelva completo sin cortarse a «vendido en el…».
- **Conflictos de clases en `cn()` y `dark:text-mint-dark`:**
  - [TarjetaCombo.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/combos/TarjetaCombo.tsx) (`93`): separado `BOTON_BASE` de `BOTON` para evitar colisiones `bg-surface` vs `bg-gold-soft`/`bg-primary` en `Terminar` y `Activar`. Verificado en oscuro (`375×812`).
  - [TarjetaMiembro.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/miembros/TarjetaMiembro.tsx) (`103`): reemplazado `!activo && 'bg-light text-muted'` sobre `bg-surface` por ternario `activo ? 'bg-surface' : 'bg-light text-muted'`.
  - [FilaTransferencia.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/transferencias/FilaTransferencia.tsx) (`97`) y [HojaRevisionTransferencia.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/transferencias/HojaRevisionTransferencia.tsx) (`149`): agregado `dark:text-mint-dark` en el badge «Llegó» y en el botón «Sí, llegó» sin elegir; verificado en vivo en modo oscuro a `375×812`.

**Tabla de estrés (medida en vivo en claro: `scrollX`, `chicos < 44 px` en móvil/tablet, clases `< 12 px`):**

| Pantalla | `320×568` | `360×740` | `414×896` | `812×375` | `1024×768` | `1440×900` | `2560×1440` | Extra |
|---|---|---|---|---|---|---|---|---|
| `/panel` | ✅ (`0` chicos) | ✅ (`0`) | ✅ (`0`) | ✅ (`0`) | ✅ (`scrollX: false`) | ✅ | ✅ | `640×450`: ✅ (`0` chicos) |
| `/vender` | ✅ (`0` chicos tras arreglo) | ✅ (`0`) | ✅ (`0`) | ✅ (`0` chicos tras arreglo) | ✅ | ✅ | ✅ | `667×375` ✅ (`0`), `640×450` ✅ (`0`) |
| `/caja` | ✅ (`0`, texto completo) | ✅ (`0`) | ✅ (`0`) | ✅ (`0`) | ✅ | ✅ | ✅ | `640×450`: ✅ (`0`) |
| `/productos` | ✅ (`0`, filtro 1 línea) | ✅ (`0`) | ✅ (`0`) | ✅ (`0`) | ✅ | ✅ | ✅ | `640×450`: ✅ (`0`) |
| `/clientes` | ✅ (`0`) | ✅ (`0`) | ✅ (`0`) | ✅ (`0`) | ✅ | ✅ | ✅ | — |
| `/compras/facturas` | ✅ (`0`) | ✅ (`0`) | ✅ (`0`) | ✅ (`0`) | ✅ | ✅ | ✅ | — |
| `/compras/pedidos` | ✅ (`0`) | ✅ (`0`) | ✅ (`0`) | ✅ (`0`) | ✅ | ✅ | ✅ | — |
| `/compras/por-pagar` | ✅ (`0`) | ✅ (`0`) | ✅ (`0`) | ✅ (`0`) | ✅ | ✅ | ✅ | `640×450`: ✅ (`0`) |
| `/inventario` | ✅ (`0`) | ✅ (`0`) | ✅ (`0`) | ✅ (`0`) | ✅ | ✅ | ✅ | — |
| `/pendientes` | ✅ (`0`) | ✅ (`0`) | ✅ (`0`) | ✅ (`0`) | ✅ | ✅ | ✅ | — |

*(Nota: en `1024×768`, `1440×900` y `2560×1440` la app cambia intencionalmente a diseño de PC `lg:`, donde los controles compactos de barra lateral y botones `lg:h-10`/`lg:h-9` miden `32–40 px`.)*

### Punto 51 — Asistentes completos sin guardar (`375×812`, `812×375` y `1280×900`)

**Arreglos encontrados durante el recorrido:**
- [MarcoErp.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/MarcoErp.tsx) (`97`): inicialmente `py-2` en `max-height:480px` hacía que `BarraAccionesPaso` (`-bottom-5`) en `/inventario/movimiento` solapara `NavInferiorErp` por `3.9 px` a `812×375`; al dejar `pb-5` quedó con `14 px` libres (`buttonBottom 302.4 <= navTop 316.4`).
- [FilaRecepcion.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/recepcion/FilaRecepcion.tsx) (`133`): el botón desplegable del nombre de producto medía `20 px`; agregado `min-h-11 lg:min-h-0` (pasando a `44 px`, `chicos = 0` en `/compras/recibir`).

| Asistente | Pasos probados (sin guardar) | `375×812` | `812×375` | `1280×900` | `inputMode="decimal"` en numéricos |
|---|---|---|---|---|---|
| `/compras/recibir` | P1 Proveedor → P2 Ubicación → P3 Productos/lote → P4 Revisar → Cancelar | ✅ (`chicos=0` tras fix) | ✅ (`Atrás/Seguir` 40 px en `md:`) | ✅ | ✅ en cantidad y costo |
| `/compras/facturas/nueva` | `ElegirRecepcion` (todas las entregas ya facturadas) → Cancelar | ✅ (`chicos=0`) | ✅ (`chicos=0`) | ✅ | — (sin entregas pendientes) |
| `/compras/pedidos/nuevo` | P1 Proveedor → P2 Fecha/nota → P3 Productos → P4 Revisar → Cancelar | ✅ | ✅ (`Atrás/Seguir` 40 px en `md:`) | ✅ | ✅ en cantidad y costo |
| `/inventario/movimiento` | P1 Tipo → P2 Por qué → P3 Dónde → P4 Productos/lote → P5 Revisar → Cancelar | ✅ (`chicos=0`) | ✅ (`14 px` sobre nav tras fix en `MarcoErp`) | ✅ | ✅ en cantidad y costo |
| `/inventario/inicial` | Tienda + 3 productos llenos (`Q70.00`) → `PieConfirmar` no tapa última fila | ✅ (`chicos=0`) | ✅ (`chicos=0`, `12 px` libres) | ✅ | ✅ en cantidad y costo |
| `/compras/por-pagar/<id>` → Pagar | P1 Monto (`100`) → P2 Cuenta → P3 Facturas → P4 Revisar → `Esc` | ✅ (`chicos=0`) | ✅ (`chicos=0`) | ✅ | ✅ en monto y reparto |
| `/productos/combos` (`Nuevo combo`) | Único combo existente está activo (no se pausó); probado `HojaEditarCombo` («Con regalo» y «Precio fijo») → Cancelar | ✅ (`chicos=0`) | ⚠️ (`footerCoversLastField` a mitad de scroll; botón `Crear combo` accesible) | ✅ | ✅ en todos los campos numéricos |

### Punto 52 — Orden de `Tab` y foco oculto (`1280×900`)

- **Recorrido con `Tab` (`0` elementos ocultos o fuera de pantalla enfocados):**
  - `/miembros` (`48` Tabs), `/productos` (`25+20` Tabs), `/clientes` (`25` Tabs), `/pendientes` (`25` Tabs), `/compras/por-pagar` (`25` Tabs), `/reportes-erp` (`25` Tabs) y `/vender` (`25` Tabs): `hiddenCount = 0` en todas. Ningún botón oculto «Crear» recibió foco en `/miembros`.
  - En `/vender`, los botones de cabecera (`Cliente`, `Elegir cliente`, `+ NIT`, `Promos`) tienen `tabIndex=-1` a propósito (se usan con `F8`/`F6` para no frenar el flujo hacia el buscador).
- **Hojas y menús con `Tab` + `Esc`:**
  - `BuscadorErp` (`Ctrl+K`) y `HojaRevisionTransferencia`: `0` escapes de `Tab` y `Esc` devuelve el foco al botón disparador (`Buscar` y la fila de transferencia).
  - `MenuCrearErp` (`+`): `Esc` cierra y deja el foco en `+`.
  - **`HojaAgregarMiembro`:** `Tab` queda atrapado (`0` escapes), pero al cerrar con `Esc` el foco **no regresa** al botón `Agregar` (`:focus` queda vacío; reportado en Pendientes para Claude).

### Punto 53 — Tema oscuro en tablet (`768×1024`) y PC (`1280×900`) + Contraste WCAG 2.1

- **Recorrido en oscuro:** verificadas en `768×1024` y `1280×900` las 14 pantallas principales (`/panel`, `/vender`, `/caja`, `/caja/cuentas`, `/productos`, `/inventario`, `/compras`, `/compras/facturas`, `/compras/pedidos`, `/compras/por-pagar`, `/clientes`, `/pendientes`, `/miembros`, `/reportes-erp`), más `/productos/combos` y `/caja` → Transferencias a `375×812`. Todas dieron `scrollX = false` y `chicos = 0` en `768×1024`.

**Tabla de contraste WCAG 2.1 (calculado exactamente desde los canales RGB de `globals.css` y `tokens.ts`, ya que `webview_browser` no expone `getComputedStyle`):**

| Par de colores | Tema Claro | Tema Oscuro | Meta (`>= 4.5:1` normal / `>= 3:1` grande/ícono) |
|---|---|---|---|
| `text-muted` sobre `bg-surface` | `7.73 : 1` | `7.30 : 1` | ✅ Cumple |
| `text-muted` sobre `bg-light` | `7.41 : 1` | `7.72 : 1` | ✅ Cumple |
| `text-gold-ink` sobre `bg-gold-soft` | `8.62 : 1` | `12.47 : 1` | ✅ Cumple |
| `text-mint-ink` sobre `bg-mint-soft` | `13.72 : 1` | **`1.06 : 1`** (sin `dark:text-mint-dark`) | ❌ En oscuro exige `dark:text-mint-dark` |
| `text-mint-dark` (`dark:text-mint-dark`) sobre `bg-mint-soft` | `5.08 : 1` | `7.99 : 1` | ✅ Cumple (`13.98:1` / `8.56:1` en `bg-mint-soft/70`) |
| `text-muted-faint` sobre `bg-surface` | **`2.56 : 1`** | **`3.10 : 1`** | ❌ Bajo `4.5:1` (y `< 3:1` en claro) |
| `text-muted-faint` sobre `bg-light` | **`2.46 : 1`** | **`3.28 : 1`** | ❌ Bajo `4.5:1` (y `< 3:1` en claro) |
| Pestaña sin elegir (`text-muted` sobre `bg-surface`/`bg-light`) | `7.73 : 1` / `7.41 : 1` | `7.30 : 1` / `7.72 : 1` | ✅ Cumple |

### Punto 54 — Flujo de impresión

- Comprobado en vivo en claro (`1280×900`) que las 4 vistas preparan sus contenedores imprimibles y botones habilitados sin errores:
  1. `/productos/etiquetas`: agregados 3 productos a la cola local (`Bom Bom Colombina`, `COCA JUMBO 2.5 LT`, `PRUEBA Galleta Chiky`), vista previa Code 128 activa y botón `Imprimir 3 etiquetas` habilitado.
  2. Ticket 80 mm (`HojaTicketVenta` sobre `V-000028` desde Caja → Registro de ventas): vista previa térmica completa y botón `Imprimir ticket` habilitado.
  3. `/reportes-erp`: tabla mensual (`10` filas), `113` nodos con clases `print:*` y botón `Imprimir` habilitado.
  4. `/compras/por-pagar/308882c7-0743-4446-bdd8-edc85ccc3499` (`Distribuidora Prueba`): secciones `Lo que le debés` y `Pagos` listas con `89` nodos `print:*` y botón `Imprimir` habilitado.

### Punto 55 — Estados vacíos parejos (`VacioErp.tsx`)

- **Componente creado:** [VacioErp.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/VacioErp.tsx) (`57` líneas, `Icon`, `titulo`, `mensaje`, `accion`, `compacto`, `className`).
- **Migrados 32 componentes** conservando exactamente los textos originales (todos `<= 178` líneas, sin tocar archivos protegidos de Alegra):
  - Caja: [ListaMovimientos.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/ListaMovimientos.tsx) (`48`), [PanelTransferencias.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/transferencias/PanelTransferencias.tsx) (`98`), [HojaDetalleTurno.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/turno/HojaDetalleTurno.tsx) (`178`), [HojaElegirAbono.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/turno/HojaElegirAbono.tsx) (`143`), [ListaVentasHistorial.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/turno/ListaVentasHistorial.tsx) (`130`), [ListaVentasTurno.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/turno/ListaVentasTurno.tsx) (`136`), [PanelArqueosCaja.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/caja/turno/PanelArqueosCaja.tsx) (`154`).
  - Catálogo/Etiquetas/Clientes/Miembros/Pendientes: [Categorias.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/categorias/Categorias.tsx) (`122`), [ListasCuenta.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/clientes/ListasCuenta.tsx) (`99`), [PantallaClientes.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/clientes/PantallaClientes.tsx) (`98`), [PantallaCombos.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/combos/PantallaCombos.tsx) (`76`), [ColaEtiquetas.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/etiquetas/ColaEtiquetas.tsx) (`114`), [ElegirProductos.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/etiquetas/ElegirProductos.tsx) (`86`), [PantallaMiembros.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/miembros/PantallaMiembros.tsx) (`111`), [PantallaPendientes.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/pendientes/PantallaPendientes.tsx) (`82`), [ListaProductos.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/productos/ListaProductos.tsx) (`147`).
  - Compras/Inventario/Reportes: [ListaCompras.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/ListaCompras.tsx) (`109`), [ListaFacturas.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/ListaFacturas.tsx) (`128`), [ListaProveedores.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/ListaProveedores.tsx) (`130`), [ElegirRecepcion.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/compra/ElegirRecepcion.tsx) (`57`), [CalendarioPedidos.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/pedidos/CalendarioPedidos.tsx) (`137`), [HoyPedidos.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/pedidos/HoyPedidos.tsx) (`95`), [ListaPedidos.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/pedidos/ListaPedidos.tsx) (`103`), [HojaPagarProveedor.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/porPagar/HojaPagarProveedor.tsx) (`145`), [ListasCuentaProveedor.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/porPagar/ListasCuentaProveedor.tsx) (`122`), [PantallaPorPagar.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/porPagar/PantallaPorPagar.tsx) (`87`), [ListaAnuladas.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/registradas/ListaAnuladas.tsx) (`50`), [TablaCompras.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/compras/registradas/TablaCompras.tsx) (`97`), [ListaInventario.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/inventario/ListaInventario.tsx) (`154`), [LotesPendientes.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/inventario/LotesPendientes.tsx) (`75`), [KardexProducto.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/kardex/KardexProducto.tsx) (`118`), [LibroCompras.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/reportes/LibroCompras.tsx) (`156`), [PagosYSaldos.tsx](file:///c:/Users/Rikilal/Documents/Universidad%20Mesoamericana/emprendimiento/Evi%20grupo/src/components/erp/reportes/PagosYSaldos.tsx) (`62`).
- Verificado en vivo a `375×812` buscando `"zzzz"` en `/productos` (claro y oscuro), `/clientes`, `/inventario`, `/compras/facturas`, `/caja` → Registro de ventas (incluyendo botón `Ver todo el historial`), y cola vacía en `/productos/etiquetas`.

### Capturas reales en `docs/capturas/ronda9/` (`18` archivos) y checks

- **Capturas existentes:** `caja-320-claro-despues.png`, `combos-375-oscuro-despues.png`, `productos-320-claro-despues.png`, `ronda9-caja-320x568-issue.png`, `ronda9-caja-360x740-issue.png`, `ronda9-caja-414x896-issue.png`, `ronda9-caja-812x375-claro-estr.png`, `ronda9-panel-320-claro-estr.png`, `ronda9-productos-320x568-issue.png`, `ronda9-productos-360x740-issue.png`, `ronda9-productos-414x896-issue.png`, `ronda9-vender-320-claro-estr.png` (reemplazada ya cargada y sin solapamiento), `ronda9-vender-812x375-issue.png`, `transferencias-375-oscuro-despues.png`, `vacio-productos-375-claro-despues.png`, `vacio-productos-375-oscuro-despues.png`, `vender-667x375-claro-despues.png`, `vender-812x375-claro-despues.png`.
- **Checks técnicos (tras la última edición de código):**
  - `npm run lint`: `✔ No ESLint warnings or errors` (código `0`).
  - `npx tsc --noEmit`: código `0` (sin errores de tipos).
  - Conteo de líneas: todos los archivos creados/editados `<= 181` líneas (`PantallaVender.tsx` `181`, `HojaDetalleTurno.tsx` `178`, `LibroCompras.tsx` `156`, resto `<= 154`).

### Pendientes para Claude

1. **Tokens de contraste bajo `4.5 : 1`:** `text-muted-faint` en `globals.css` (`161,161,170` en claro → `2.56:1` sobre `bg-surface` / `2.46:1` sobre `bg-light`; `98,98,108` en oscuro → `3.10:1` / `3.28:1`). Sugerencia: oscurecer `--c-muted-faint` en claro y aclararlo en oscuro si se usa en placeholders o texto informativo.
2. **Devolución de foco en `HojaAgregarMiembro` (`useVentana.ts`):** al cerrar con `Escape` desde `/miembros`, el foco quedó vacío (`:focus` = 0) en lugar de regresar al botón `Agregar`.
3. **Ya conocidos:** botones `Atrás`/`Seguir` de `BarraAccionesPaso.tsx` en `40 px` a `812×375` (`md:h-10`, archivo protegido WIP de Alegra), más los pendientes de §15 (botón `Reintentar` en `EstadoErp`, `/miembros` sin permiso, `PanelInicio` con 0 módulos).

### No lo vi en pantalla

- **Pruebas que requieren `Chrome DevTools MCP` / `page.evaluate` / `emulateMedia` (no disponibles en esta sesión):**
  - Inyecciones de DOM por consola (textos de 60 letras / `Q1,234,567.89` / `V-001234567`, `50` filas `cloneNode`, zoom `200 %` real vía CSS `zoom`, borrar `li` en `/panel` para `4–8` tarjetas y enlaces de `nav` para `3` entradas): **no lo vi en pantalla**.
  - Medición `getComputedStyle` en runtime (la tabla de contraste se calculó exactamente con la fórmula WCAG 2.1 sobre los tokens RGB de `globals.css`/`tokens.ts`) y `getComputedStyle(e).fontSize < 12`: **no lo vi en pantalla**.
  - Vista previa real de impresión (`@media print` emulada en claro y oscuro con capturas de `/productos/etiquetas`, Ticket 80 mm, `/reportes-erp` y `/compras/por-pagar/<id>`): **no lo vi en pantalla**.
  - Pasos de `/compras/facturas/nueva` con entrega pendiente (no había recepciones pendientes de facturar en BD) ni estado vacío natural de `/inventario/lotes-pendientes` (tenía 16 lotes reales pendientes): **no lo vi en pantalla**.


---

## 17. Décima ronda (Aty)

**Fecha:** 2026-12-15 / 2026-12-16
**Ambiente usado:** navegador integrado (`webview_browser` sobre `http://localhost:3000`). Chrome DevTools MCP no estuvo disponible en esta sesión, por lo que **57.1 (`@media print`)** y **57.2 (`page.evaluate` en consola)** quedaron saltadas y documentadas en *No lo vi en pantalla*.

### Resumen por punto

- **Punto 57 (57.1 saltado, 57.2 saltado, 57.3 completado):**
  - Se comprobó el comportamiento con datos reales de la base en `/caja` → `Registro de ventas` (`28` ventas) y `/compras/pedidos` en `320×568`, `375×812`, `768×1024` y `1280×900` (modos claro y oscuro), sin desbordes ni controles táctiles `< 44px` en móvil/tablet.
- **Punto 58 (revisión Ronda 9 y retoques puros JSX/CSS):**
  - `/inventario` en `320×568`: en `src/components/erp/inventario/ListaInventario.tsx` (`146` líneas) se cambió `truncate` por `line-clamp-2 leading-snug` en `Cifra` para evitar el corte de `VALE EL INVENTARIO` y `BAJOS O AGOTADOS`.
  - Consistencia de `VacioErp` sin cambiar textos: en `src/components/erp/VacioErp.tsx` (`55` líneas) se extrajo `MarcoIcono` (cumpliendo `<= 40` líneas por función) y se agregaron íconos contextuales (`Search` para filtros sin resultados e íconos del módulo para estados vacíos iniciales) en `17` componentes de lista/estado vacío; verificado visualmente en `/clientes`, `/compras/facturas` y `/compras/proveedores`.
  - `/vender` en `320×568`: en `src/components/erp/vender/BuscadorVenta.tsx` (`183` líneas) se agregó `usePlaceholderVenta()` con `matchMedia('(max-width: 639px)')` para mostrar `"Escaneá o buscá"` en pantallas chicas y mantener `"Escaneá o buscá · F2"` desde `640px` en adelante (`PantallaVender.tsx` quedó intacta).
- **Punto 59 (Idea 11 de Alegra — Hoja de atajos de teclado):**
  - Creado `src/lib/atajosErp.ts` (`65` líneas) con `AtajoTeclado`, `GrupoAtajos` y `ATAJOS_ERP`, documentando únicamente atajos verificados en `useBuscadorAbierto.ts`, `useAtajosVenta.ts`, `PasoPresentacion.tsx`, `BuscadorVenta.tsx` y `ListaPorPagar.tsx`.
  - Creado `src/components/erp/HojaAtajos.tsx` (`85` líneas) usando `<Hoja tamano="medio" titulo="Atajos de teclado">` con etiquetas `<kbd>` redondeadas, todavía sin conectar a teclas ni botones.
- **Punto 60 (auditoría del rol cajero en vivo, modo claro, sin mutaciones):**
  - Comprobado con sesión real de **Cajero** en `Deposito Kandy` (`http://localhost:3000`) en `375×812`, `768×1024` y `1280×900`, revisando `/panel`, menú lateral, barra inferior, `HojaMasErp`, `+` (`MenuCrearErp`), `Ctrl+K` (`BuscadorErp`), `/caja`, `/vender` y acceso directo por URL a rutas restringidas (`/reportes-erp`, `/caja/cuentas`, `/compras/por-pagar`, `/compras/recibir`, `/productos/combos`, `/pendientes`, `/clientes`, `/clientes/[id]`, `/miembros`).

### Archivos tocados o creados en décima ronda

- Nuevos:
  - `src/lib/atajosErp.ts` (`65` líneas)
  - `src/components/erp/HojaAtajos.tsx` (`85` líneas)
- Modificados (todos `<= 183` líneas):
  - `src/components/erp/VacioErp.tsx` (`55`)
  - `src/components/erp/inventario/ListaInventario.tsx` (`146`)
  - `src/components/erp/vender/BuscadorVenta.tsx` (`183`)
  - `src/components/erp/clientes/PantallaClientes.tsx` (`91`)
  - `src/components/erp/productos/ListaProductos.tsx` (`140`)
  - `src/components/erp/compras/registradas/TablaCompras.tsx` (`91`)
  - `src/components/erp/compras/ListaFacturas.tsx` (`122`)
  - `src/components/erp/compras/registradas/ListaAnuladas.tsx` (`48`)
  - `src/components/erp/compras/ListaProveedores.tsx` (`124`)
  - `src/components/erp/compras/ListaCompras.tsx` (`101`)
  - `src/components/erp/compras/compra/ElegirRecepcion.tsx` (`56`)
  - `src/components/erp/compras/pedidos/CalendarioPedidos.tsx` (`128`)
  - `src/components/erp/etiquetas/ElegirProductos.tsx` (`81`)
  - `src/components/erp/caja/turno/ListaVentasHistorial.tsx` (`125`)
  - `src/components/erp/caja/turno/ListaVentasTurno.tsx` (`129`)
  - `src/components/erp/caja/ListaMovimientos.tsx` (`49`)
  - `src/components/erp/caja/transferencias/PanelTransferencias.tsx` (`95`)
  - `src/components/erp/categorias/Categorias.tsx` (`116`)
  - `src/components/erp/inventario/LotesPendientes.tsx` (`71`)

### Tabla de estrés real (Punto 57.3)

| Pantalla | Datos reales | 320×568 | 375×812 | 768×1024 | 1280×900 | Claro y oscuro |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/caja` → `Registro de ventas` | `28` ventas | `scrollX=false`, `chicos=0` | `scrollX=false`, `chicos=0` | `scrollX=false`, `chicos=0` | `scrollX=false`, controles desktop `32–40px` (`chicos=87`) | Ambos verificados sin cortes |
| `/compras/pedidos` | Pedidos reales | `scrollX=false`, `chicos=0` | `scrollX=false`, `chicos=0` | `scrollX=false`, `chicos=0` | `scrollX=false`, controles desktop (`chicos=27`) | Ambos verificados sin cortes |

### Tabla de impresión (Punto 57.1)

| Pantalla / documento | Estado | Motivo |
| :--- | :--- | :--- |
| Facturas, tickets, cuentas, inventario, etiquetas, reportes (`@media print`) | Saltado | Chrome DevTools MCP desconectado; `webview_browser` no expone `emulateMedia('print')`. |

### Tabla del rol cajero (Punto 60)

| Ruta / zona | Comportamiento observado como Cajero (`1280×900`, `768×1024`, `375×812`) | Estado |
| :--- | :--- | :--- |
| `/panel` | Muestra `Tu rol: Cajero` y `8` tarjetas simétricas (`4×2` en `1280`, `2×4` en `768` y `375`): `Vender`, `Caja`, `Productos`, `Inventario`, `Compras`, `Clientes`, `Pendientes`, `Reportes`. Sin `Miembros`. `scrollX=false`, `chicos=0` en `375` y `768`. | Pasa |
| Navegación (`sidebar`, barra inferior, `HojaMasErp`, `+`, `Ctrl+K`) | `sidebar` y `HojaMasErp` omiten `Miembros`, `Por pagar` y `Cuentas de banco` (mantienen `Reportes`, `Pendientes`, `Compras`, `Proveedores`). Botón `+` muestra solo `Nueva venta`. `Ctrl+K` (`Pantallas y acciones`, `13` ítems) tampoco expone `Miembros`, `Por pagar` ni `Cuentas de banco`. | Pasa (con nota sobre `Reportes`) |
| `/caja` (`Turno actual` y `Registro de ventas`) | Solo `2` pestañas (`Turno actual`, `Registro de ventas`; sin `Transferencias`, `Historial de turnos` ni `Cuentas de banco`). Cabecera muestra `1 venta`, `Q695.60 vendido en el turno`, `0 anuladas` sin desglose por método ni efectivo esperado; muestra aviso de arqueo a ciegas y lista `V-000028` sin botón `Anular`. En `Registro de ventas` muestra aviso de turno abierto y `"Sin ventas para mostrar con este filtro"` tanto en `Hoy` como en `Todo el tiempo`. `scrollX=false`, `chicos=0` en `375` y `768`. | Observación |
| `/vender` | POS completo habilitado (`Cliente Consumidor final`, `Elegir cliente F8`, `+ NIT`, buscador con foco automático, `Promos 1 F6`, `Cobrar F9`). En `375×812`: placeholder `"Escaneá o buscá"`, `scrollX=false`, `chicos=0`, sin montajes. | Pasa |
| `/miembros` | Bloqueado: `"Solo el Dueño de la empresa maneja el equipo"` / `"Si necesitás agregar a alguien, pedíselo al Dueño."` *(Nota: durante `"Cargando…"` de `/clientes`, `Miembros` apareció brevemente en el menú lateral y desapareció al terminar de cargar).* | Pasa (con flash transitorio) |
| `/caja/cuentas` | Bloqueado: `"Tu rol no ve las cuentas"` / `"Las cuentas de dinero las maneja el Dueño o el Gerente."` | Pasa |
| `/compras/por-pagar` | Bloqueado: `"No tenés permiso para ver esto"` / `"Para ver lo que se debe a proveedores necesitás el permiso «Pagar a proveedor». Pedíselo al Dueño."` | Pasa |
| `/compras/recibir` | Bloqueado: `"Tu rol no recibe mercadería"` / `"Pedile al Dueño, al Gerente o al Bodeguero que la reciba."` | Pasa |
| `/productos/combos` | Bloqueado: `"Tu rol no arma combos"` / `"Los combos los maneja el Gerente o el Dueño."` | Pasa |
| `/reportes-erp` | Permite entrar al cascarón `"Reporte para el contador"` (`Diciembre 2026`) y falla debajo con alerta `"No pudimos cargar el reporte de este mes."` / `"Revisá el internet e intentá otra vez."` en vez de bloqueo por rol. | Observación |
| `/pendientes` | Permite ver sus propias solicitudes (`"Decididas esta semana"`, 1 ítem de `Julia Prueba`) sin acciones de aprobar/rechazar/aplicar. | Pasa |
| `/clientes` y `/clientes/[id]` | Muestra lista (`Q192.00 Por cobrar`, `Q80.00 Vencido`, `Cliente de prueba EVI`, `Julia Prueba`). En detalle de cuenta muestra saldo (`Q112.00 Debe`, `Q388.00 Crédito disponible`) y oculta montos de abonos con `"Los montos solo los ve quien supervisa la caja."` | Pasa |

### Capturas guardadas en `docs/capturas/ronda10/`

- `caja-registro-320-claro.png`
- `cajero-caja-1280-claro.png`
- `cajero-caja-375-claro.png`
- `cajero-miembros-1280-claro.png`
- `cajero-panel-1280-claro.png`
- `cajero-panel-375-claro.png`
- `cajero-vender-375-claro.png`
- `clientes-vacio-375-claro-antes.png`
- `clientes-vacio-375-claro-despues.png`
- `inventario-320-claro-antes.png`
- `inventario-320-claro-despues.png`
- `pedidos-320-claro.png`
- `vender-320-claro-antes.png`
- `vender-320-claro-despues.png`

### Comprobaciones finales

- `npm run lint`: `✔ No ESLint warnings or errors`
- `npx tsc --noEmit`: sin errores (código de salida `0`)
- Sin `git commit` y sin tocar archivos protegidos ni de `hooks/`, `services/`, `lib/accesoErp.ts` o WIP de Alegra.

### Pendientes para Claude

1. **Conectar `HojaAtajos` (`src/components/erp/HojaAtajos.tsx`)**: enlazar el atajo `?` o `Ctrl + /` en `MarcoErp` (y opcionalmente un botón discreto en cabecera o `/vender`) para abrir la hoja de atajos.
2. **Revisar `/reportes-erp` para rol `Cajero`**: decidir si `Reportes` debe ocultarse del menú/buscador/tarjetas para cajero o mostrar bloqueo de permiso claro en `/reportes-erp` en lugar del mensaje genérico `"No pudimos cargar el reporte de este mes."`.
3. **Evitar flash de `Miembros` en barra lateral al cargar**: mientras la sesión/rol aún resuelve (`"Cargando…"`), el enlace `Miembros` apareció brevemente en el menú lateral durante la carga de `/clientes`.
4. **Revisar `Registro de ventas` en `/caja` para rol `Cajero`**: actualmente en el turno abierto (`V-000028`, fecha `11 dic`), `Turno actual` muestra esa venta y `Q695.60 vendido en el turno` en cabecera, mientras `Registro de ventas` muestra `"Sin ventas para mostrar con este filtro"` tanto en `Hoy` como en `Todo el tiempo`. Confirmar también si en cierre a ciegas se desea seguir mostrando `Q695.60 vendido en el turno` en cabecera.
5. **Confirmar comportamiento de `sticky bottom-0` en `/vender` a `320×568`**: con pantalla vacía, la barra fija de `Cobrar` se mantiene sobre la parte baja del área vacía; dejado intencionalmente según `d15d031`.

### No lo vi en pantalla

- **Punto 57.1 (`@media print`)**: no se pudo probar vista previa de impresión porque Chrome DevTools MCP no está disponible en esta sesión.
- **Punto 57.2 (estrés consola / nombres largos inyectados)**: no se pudo ejecutar `page.evaluate` ni inyección DOM de estrés desde `webview_browser`.
- **Render interactivo de `HojaAtajos.tsx`**: creado y verificado en tipos/lint, pendiente de conexión visual en `MarcoErp`.
- **Mutaciones de cajero y modo oscuro específico de cajero**: por regla no se crearon ventas, cobros, aperturas/cierres de caja ni ingresos de PIN en la sesión de cajero.


---

## 18. Undécima ronda (Aty)

**Fecha:** 2026-12-16 / 2026-12-17
**Nota de estado:** Claude revisó e integró los cambios de código y capturas de esta ronda en el commit `2bdee20` (incluyendo borrar `/estres/`, filtrar `HojaAtajos` por rol y pulir `PasosArranque`). Quedaba pendiente redactar este informe.

### Resumen por punto

- **Punto 62.1 (Impresión):**
  - Revisados en código los 12 archivos con `print:` (`BarraErp.tsx`, `MarcoErp.tsx`, `NavInferiorErp.tsx`, `Etiquetas.tsx`, `EncabezadoReporte.tsx`, `LibroCompras.tsx`, `MovimientosReporte.tsx`, `PagosYSaldos.tsx`, `ReporteContador.tsx`, `ResumenIva.tsx`, `ListasCuentaProveedor.tsx`, `PantallaCuentaProveedor.tsx`) más `Ticket80mm.tsx` y `globals.css`.
  - Detectado que en modo oscuro `.dark .dark:text-*` ganaba en especificidad `(0,2,0)` sobre `print:text-*` `(0,1,0)`, además de hojas abiertas (`MarcoHoja`), `BotonAtajos`, `Reintentar` y chips (`Mes abierto`, `Archivada`, `Anulado`, `Falta papel`, `Sin IVA`) sin estilos claros de impresión.
  - Arreglados con clases `print:` / `dark:print:` en `BotonAtajos.tsx`, `MarcoErp.tsx`, `MarcoHoja.tsx`, `ReporteContador.tsx`, `EncabezadoReporte.tsx`, `ResumenIva.tsx`, `MovimientosReporte.tsx`, `LibroCompras.tsx`, `PagosYSaldos.tsx` y `ListasCuentaProveedor.tsx`.
  - La vista previa `Ctrl + P` con capturas del dueño quedó pendiente (ver *No lo vi en pantalla*).
- **Punto 62.2 (Estrés con página temporal `/estres`):**
  - Creada la ruta temporal `src/app/(erp)/estres/` (`page.tsx` con `if (process.env.NODE_ENV === 'production') notFound()`, `VistaEstres.tsx`, `datosEstres.ts`, `datosEstresCatalogo.ts`; luego eliminada por Claude en `2bdee20`), con 50 filas inventadas, nombres de 60+ letras y montos `Q1,234,567.89` sin tocar Supabase.
  - Probada en `320×568`, `375×812`, `640×900` (equivalente a zoom `200 %` de `1280`), `768×1024` y `1280×900` en claro y oscuro, detectando 6 desbordes/colisiones que se corrigieron directo en los componentes reales y se re-verificaron en verde.
- **Punto 63 (`HojaAtajos` y `BotonAtajos`):**
  - Ajustado `BotonAtajos.tsx` (`ring-fuerte/20`, `text-dark`, `transition-colors hover:bg-track`, `print:hidden`) para igualar visualmente a `Promos` (`52 px` de alto).
  - Verificada `HojaAtajos` en `375×812` claro, `768×1024` oscuro y `1280×900` claro/oscuro: apertura por `?`, `Ctrl + /` y botón; `<kbd>` legibles en oscuro; grupos separados; `Cerrar` no tapa la última fila (`20 px` libres); `Esc` devuelve el foco a `BotonAtajos`; escribir `?` dentro de `/vender`, `Ctrl + K` o `"Nuevo cliente"` no abre la hoja.
- **Punto 64 (`PasosArranque`, sin conectar al Panel):**
  - Creados `src/lib/pasosArranque.ts` y `src/components/erp/PasosArranque.tsx` (barra SVG sin `style`, `return null` cuando todos están hechos). Probado con `0`, `2`, `4` y `5` hechos en `320×568`, `768×1024` y `1280×900` (claro y oscuro).
  - **Propuesta de ubicación en `PanelInicio.tsx`:** colocar `<PasosArranque />` inmediatamente después del banner dorado de `pendientes` y justo encima de la cuadrícula `<ul>` de módulos (mostrando solo al Dueño el paso de `/miembros`).
- **Punto 65 (Cajero en oscuro y en tablet):**
  - Ejecutado con sesión activa de **Cajero** en `Deposito Kandy` (`768×1024` y `1280×900`, modo oscuro, sin mutaciones): revisados `/panel`, `/caja` (`Turno actual` con cierre a ciegas activo en cabecera y sin `Anular`), `/vender` y `HojaAtajos`, todos con `scrollX=false`, `chicos=0` en `768` y buen contraste.

### Tabla de impresión (Punto 62.1)

| Elemento / pantalla | Revisión en código | Vista previa `Ctrl + P` |
| :--- | :--- | :--- |
| `BarraErp`, `NavInferiorErp`, cabecera móvil de `MarcoErp` | Ocultos con `print:hidden`; `MarcoErp` agrega `print:bg-white print:h-auto print:overflow-visible`. | No vista en pantalla |
| `BotonAtajos`, `MarcoHoja` (hojas abiertas), botón `Reintentar` | Agregado `print:hidden` (antes podían salir al imprimir reportes). | No vista en pantalla |
| `/productos/etiquetas` (`Etiquetas.tsx`, `ZonaImpresion.tsx`, `globals.css`) | `ZonaImpresion` se monta en `<body>` y `body:has(.zona-impresion) > *:not(.zona-impresion)` oculta el resto; `@page` `termica` (50×25 mm) y `hoja` (carta 3 cols). | No vista en pantalla |
| `/reportes-erp` (`EncabezadoReporte`, `ResumenIva`, `LibroCompras`, `MovimientosReporte`, `PagosYSaldos`, `ReporteContador`) | Agregados `print:bg-white print:text-black` y `dark:print:text-black*` donde `.dark .dark:text-*` ganaba en especificidad; `print:min-h-0` en `ChipSinIva`. | No vista en pantalla |
| `/compras/por-pagar/[id]` (`PantallaCuentaProveedor`, `ListasCuentaProveedor`) | `CabeceraPantalla` oculta en `print:hidden`, encabezado dedicado `print:block` y chip `Anulado` ajustado con `print:bg-white print:text-black`. | No vista en pantalla |
| Ticket térmico 80 mm (`Ticket80mm.tsx`, `HojaTicketVenta.tsx`) | `ZonaTicket80mm` usa `.zona-impresion` y `.pagina-ticket-80` con fondo blanco y tinta negra forzada. | No vista en pantalla |

### Tabla de estrés en `/estres` (Punto 62.2 y 64)

| Componente | Tamaños probados | Hallazgo antes | Arreglo en componente y resultado final |
| :--- | :--- | :--- | :--- |
| `PasosArranque` (`0/2/4/5`) | `320`, `768`, `1280` (claro/oscuro) | Limpio desde la primera prueba (`scrollX=false`, `chicos=0` `< lg`). | Sin cambios necesarios; `5` hechos devuelve `null`. |
| `CabeceraPantalla` (`4` y `8` números) | `320`, `375`, `640`, `768`, `1280` (claro/oscuro) | `Q1,234,567.89` y `V-001234567` desbordaban tarjetas en `320`, `768` y `1280` (8 números). | `CabeceraPantalla.tsx`: `grid-cols-1 min-[360px]:grid-cols-2`, `md:basis-[11.5rem]`, `overflow-hidden`, `text-base sm:text-lg lg:text-xl`. Pasa limpio (`fits: true`). |
| `TicketVenta` / `LineaMadre` | `320`, `375`, `640`, `768`, `1280` (claro/oscuro) | En `320`, `"a Q1,234,567.89"` montaba sobre subtotal y controles `< 44 px` en `< lg`. | `LineaMadre.tsx`: `flex-wrap`, `shrink-0` en subtotal y `min-h-11` / `size-11` hasta `lg`. Pasa limpio. |
| `ListaVentasHistorial` (`50` filas Caja) | `320`, `375`, `640`, `768`, `1280` (claro/oscuro) | En `320`, `375` y `1280`, `V-001234567`, chip `Anulada` y fecha/monto se encimaban. | `ListaVentasHistorial.tsx`: `flex-wrap` sin `flex-none` en `<p>` y columnas `lg:grid-cols-[11rem_...]` / `xl:grid-cols-[11.5rem_...]`. Pasa limpio. |
| `ListaProductos` (`50` filas, lista y cuadrícula) | `320`, `375`, `640`, `768`, `1280` (claro/oscuro) | Limpio en todos los tamaños (`scrollX=false`, `chicos=0` `< lg`). | Sin cambios necesarios. |
| `ListaInventario` + `FilaExistencia` (`50` filas) | `320`, `375`, `640`, `768`, `1280` (claro/oscuro) | KPI `Q1,234,567.89` rozaba borde en `320`; `Dónde` (`whitespace-nowrap`) montaba sobre `Mínimo 12` en `320` y `1280`; `Vale` chocaba con `>` en `320`. | `ListaInventario.tsx` (`text-base min-[360px]:text-lg`) y `FilaExistencia.tsx` (`truncate` en ubicación con `justify-between` y `text-sm min-[360px]:text-base lg:text-lg` en `Vale`). Pasa limpio. |
| `PantallaClientes` / `TarjetaCliente` (`50` filas) | `320`, `375`, `640`, `768`, `1280` (claro/oscuro) | En `320`, el nombre se comprimía a ~2–4 letras junto a `Q1,234,567.89`. | `TarjetaCliente.tsx`: `flex-wrap min-[375px]:flex-nowrap` y `min-w-[9rem] flex-1` para dar ancho completo arriba en `320`. Pasa limpio. |
| `TablaCompras` + `ListaAnuladas` (`50` filas) | `320`, `375`, `640`, `768`, `1280` (claro/oscuro) | En `1280`, `Q1,234,567.89` en `Anuladas` quedaba muy pegado al motivo. | `ListaAnuladas.tsx`: columna total a `8.75rem` y `xl:gap-x-5`. Pasa limpio. |

### Capturas reales en `docs/capturas/ronda11/` (`13` archivos)

- `atajos-1280-claro.png`, `atajos-375-claro.png`
- `cajero-atajos-768-oscuro.png`, `cajero-caja-768-oscuro.png`, `cajero-panel-1280-oscuro.png`, `cajero-vender-1280-oscuro.png`
- `estres-cabeceras-320-claro.png`, `estres-cabeceras-320-claro-despues.png`, `estres-caja-1280-oscuro-despues.png`, `estres-listas-640-oscuro.png`, `estres-pasos-1280-oscuro.png`, `estres-pasos-320-claro.png`
- `vender-boton-atajos-1280-oscuro.png`

### Pendientes para Claude

- Conectar `PasosArranque` en `PanelInicio.tsx` (entre el aviso dorado de pendientes y la cuadrícula de módulos, calculando `hecho` y filtrando `equipo` solo para el Dueño).
- En `src/styles/globals.css`, mover `.dark .text-primary { color: #a98bff; }` dentro de `@media screen` (o añadir `dark:print:text-black` donde aplique) para no aclarar enlaces primarios al imprimir en oscuro.

### No lo vi en pantalla

- Vistas previas reales de impresión (`Ctrl + P` en claro y oscuro para etiquetas, `/reportes-erp`, proveedor y ticket 80 mm), pendientes de capturas del dueño.
- Escribir `?` dentro de un campo en `/productos/nuevo` (bloqueado para el rol Cajero activo en ese momento; se comprobó en `/clientes` → `"Nuevo cliente"`, buscador de `/vender` y `Ctrl + K`).


---

## 19. Duodécima ronda (Aty)

**Fecha:** 2026-12-17
**Sesión activa al probar:** `Tu rol: Cajero` en `Deposito Kandy` (`http://localhost:3000`). Las rutas protegidas para Dueño/Gerente (`/compras/directa`, `/compras/que-comprar`) se probaron en su diseño nuevo mediante `/muestra-compras` (ver *No lo vi en pantalla*).

### Resumen por punto

- **Punto 67 (Menú, portada y textos formales en Compras):**
  - Reordenado el submenú `Compras` en `src/components/erp/gruposNavErp.ts` (`142` L): `Resumen de compras`, `Nueva compra`, `Pedidos a proveedores`, `En ruta`, `Recomendación de compras` y al final `Recibir mercadería` (sin cambiar rutas).
  - Reordenada la portada `src/components/erp/compras/inicio/PanelCompras.tsx` (`94` L): tarjeta principal arriba cambiada a **«Nueva compra»** (`/compras/directa`) y `Recibir mercadería` movido al final de `Pasos de una compra` junto a `Pedidos a proveedores`, `En ruta` y `Recomendación de compras`.
  - Cambiado «En camino» por **«En ruta»** en `src/lib/enCamino.ts` (`56` L, `ETAPAS`), `PantallaEnCamino.tsx` (`68` L), `ListaQueComprar.tsx` (`89` L), `FilaQueComprar.tsx` (`64` L), `gruposNavErp.ts` y `PanelCompras.tsx`.
  - Eliminados modismos (`¿Llegó el camión?`, `su papel`, `tocalo`, `a cuánto te las deja`, `ponéselo en su ficha`, `El camión no traía esto`) en componentes de Compras, y ajustados a `min-h-11` (`44 px`) los enlaces inline de estado vacío en `PantallaEnCamino.tsx` y `ListaQueComprar.tsx` tras detectar `chicosCount: 1` en `375×812` y `768×1024`.
- **Punto 68 (Nueva compra — contrato y componentes puros):**
  - Creados `src/lib/nuevaCompra.ts` (`99` L) y `src/components/erp/compras/nuevaCompra/{PasoTipoCompra.tsx (54L), PasoDestinoCompra.tsx (68L), ResumenNuevaCompra.tsx (106L)}`.
  - Actualizados `AsistenteRecepcion.tsx` (`84` L), `PasosInicioRecepcion.tsx` (`102` L — diferenciado el texto de ubicaciones vendibles entre punto de venta y bodega, y pulido `+ Nuevo proveedor`), `PasosFinRecepcion.tsx` (`112` L — pulida fila buscador + `Producto nuevo`) y `HojaProductoRapido.tsx` (`50` L — orden y etiquetas formales).
  - Comprobado en `/muestra-compras` (`375×812`, `768×1024`, `1280×900`, claro y oscuro) con `scrollX=false` y `chicosCount=0` en `375`/`768`.
- **Punto 69 (En ruta — contrato y componentes puros):**
  - Creados `src/lib/comprasEnRuta.ts` (`100` L) y `src/components/erp/compras/enRuta/{TarjetaEnRuta.tsx (124L), PantallaEnRutaMuestra.tsx (95L)}`.
  - Detectado en vivo en `375×812` desborde horizontal (`scrollX=true`, `card1` ~`723 px`) por faltar `min-w-0` / `grid-cols-[minmax(0,1fr)]`; corregido en `TarjetaEnRuta.tsx`, `PantallaEnRutaMuestra.tsx` y preventivamente en `TarjetaRecomendacion.tsx`, pasando luego limpio (`scrollX=false`, `chicosCount=0`, `cardFitsHdr=true`) en `375`, `768` y `1280` (claro y oscuro).
- **Punto 70 (Recomendación de compras — contrato y componentes puros):**
  - Creados `src/lib/recomendacionCompras.ts` (`144` L) y `src/components/erp/compras/recomendacion/{TarjetaRecomendacion.tsx (98L), PantallaRecomendacionMuestra.tsx (134L)}`.
  - Comprobado en `/muestra-compras` en escenarios `Vacío`, `Carga`, `Error`, `1 producto` y `40 / estrés` (modos `Por urgencia` y `Por proveedor`), con edición reactiva de cantidad y botón `Quitar`, `scrollX=false` y `chicosCount=0` en `375` y `768` (claro y oscuro).
- **Banco visual temporal:** `src/app/(erp)/muestra-compras/{page.tsx (20L), VistaMuestraCompras.tsx (134L), datosMuestra.ts (95L), datosMuestraRecomendacion.ts (61L)}`.

---

### Contratos de datos y estado de campos (`existe` / `falta`)

#### 1. Punto 68 — `src/lib/nuevaCompra.ts` (`DatosNuevaCompra`) y props/callbacks de componentes

| Campo / Propiedad | Tipo | Estado en BD / App | Origen o qué falta |
| :--- | :--- | :--- | :--- |
| `tipo` | `'en_sitio' \| 'en_ruta'` | **falta** | Hoy `confirm_purchase_receipt` siempre ingresa de inmediato; falta estado en `useRecepcion` y en tránsito SQL. |
| `proveedorId` | `string \| null` | **existe** | `FormaRecepcion.proveedorId` (nullable falta si no se registra proveedor). |
| `proveedorNombre` | `string` | **existe** | `suppliers.name`. |
| `proveedorSinRegistrar` | `boolean` | **falta** | Opcional para compras eventuales sin dar de alta al proveedor en catálogo. |
| `destinoId` / `destinoNombre` | `string` | **existe** | `locations.id` / `locations.name` (`FormaRecepcion.ubicacionId`). |
| `destinoVendible` | `boolean` | **existe** | `locations.is_sellable` (`Ubicacion.vendible`). |
| `fechaLlegada` | `string` | **falta** | En recepción directa no existe; en pedidos existe `purchase_orders.expected_date`. |
| `lineas` | `LineaNuevaCompra[]` | **existe** | Adaptable desde `FormaRecepcion.lineas` (producto, presentación, factor, cantidad, costo, bonificaciones). |
| `total` | `number` | **existe** | `FormaRecepcion.total`. |
| `formaPagoPrevista` | `'contado' \| 'credito'` | **falta** | Hoy se define recién al registrar la factura (`/compras/facturas/nueva`). |

- **Props y retornos de los 3 componentes (`components/erp/compras/nuevaCompra/*`)**:
  - `PasoTipoCompra`: recibe `{ tipo: TipoCompraNueva, onTipo: (tipo: TipoCompraNueva) => void }`.
  - `PasoDestinoCompra`: recibe `{ tipo, ubicaciones: UbicacionCompra[], destinoId, llega, onDestino: (id: string) => void, onLlega: (fecha: string) => void }`.
  - `ResumenNuevaCompra`: recibe `{ datos: DatosNuevaCompra, onFormaPago?: (forma: FormaPagoPrevista) => void }`.

#### 2. Punto 69 — `src/lib/comprasEnRuta.ts` (`CompraEnRuta` y `ProductoEnRuta`)

| Campo | Tipo | Estado en BD / App | Origen o qué falta |
| :--- | :--- | :--- | :--- |
| `id`, `numero` | `string` | **existe** | `purchase_orders.id` / `purchase_orders.number` (faltará unificar compras directas en ruta). |
| `origen` | `'pedido' \| 'compra_directa'` | **falta** | Hoy solo lista pedidos abiertos; falta distinguir compra directa «Va en ruta». |
| `proveedor` | `string` | **existe** | `suppliers.name` (`Pedido.proveedor`). |
| `destinoNombre` | `string` | **falta** | Existe en recepciones, pero falta en `purchase_orders` / `types/pedidos.ts`. |
| `fechaCompra` | `string` | **existe** | `purchase_orders.created_at`. |
| `fechaEsperada` | `string` | **existe** | `purchase_orders.expected_date` (`Pedido.llega`). |
| `total` | `number` | **existe** | Calculado de `valorPedido(p)`. |
| `estadoPago` | `'pagada' \| 'credito' \| 'pendiente_documento'` | **falta** | Solo existe en `supplier_invoices.payment_status`, no en pedidos ni compras en tránsito. |
| `etapa` | `0 \| 1 \| 2 \| 3` | **existe** | Derivado de `purchase_orders.status`. |
| `productos[]` (`id`, `nombre`, `presentacion`, `cantidadPedida`, `cantidadRecibida`, `costoUnitario`, `bonificacion`) | `ProductoEnRuta[]` | **existe** | `purchase_order_lines` + join con catálogo de productos y presentaciones. |

#### 3. Punto 70 — `src/lib/recomendacionCompras.ts` (`ProductoRecomendado`)

| Campo | Tipo | Estado en BD / App | Origen o qué falta |
| :--- | :--- | :--- | :--- |
| `productoId`, `nombre`, `unidadBase` | `string` | **existe** | `products` (`Producto`). |
| `urgencia` | `'agotado' \| 'pocos_dias' \| 'bajo_minimo'` | **falta** (parcial) | `agotado` y `bajo_minimo` existen (`existencia === 0`, `e.bajo`); `pocos_dias` falta rotación 30d. |
| `existenciaTotal`, `minimo` | `number` | **existe** | `Existencia.total` y `Producto.minimo`. |
| `existenciaPorLugar` | `ExistenciaLugar[]` | **existe** (en Inventario) | `Existencia.porUbicacion` existe en Inventario, pero falta expuesto en `PorComprar`. |
| `enRuta` | `number` | **existe** | `PorComprar.enCamino` (unidades base en pedidos abiertos). |
| `ventas30Dias` | `number` | **falta** | Falta consulta agregada de `sale_lines` confirmadas de los últimos 30 días por producto. |
| `diasRestantes` | `number \| null` | **falta** | Calculado a partir de `existenciaTotal / (ventas30Dias / 30)`. |
| `presentacionSugerida`, `factorPresentacion`, `cantidadSugerida` | `string \| null`, `number` | **existe** | `PorComprar.presentacion` y `PorComprar.sugerido`. |
| `ultimoCostoPresentacion` | `number \| null` | **falta** | Hoy existe costo promedio base (`VariantCostRow.avg_cost`), no último costo pagado por presentación. |
| `ultimoProveedorId`, `ultimoProveedorNombre`, `fechaUltimaCompra` | `string \| null` | **falta** | Falta consulta del último ingreso/factura confirmada de cada producto. |
| `motivo` | `string` | **falta** | Frase generada al cruzar días sin existencia/cobertura con rotación reciente. |

---

### Tabla de textos cambiados (antes → después)

| Archivo | Antes | Después |
| :--- | :--- | :--- |
| `gruposNavErp.ts` | Orden: `Resumen`, `Qué comprar`, `Pedidos`, `En camino`, `Recibir`, `Compra directa` | Orden: `Resumen`, `Nueva compra`, `Pedidos`, `En ruta`, `Recomendación de compras`, `Recibir mercadería` |
| `PanelCompras.tsx` | Tarjeta principal `Recibir mercadería` (*"¿Llegó el camión? Anotá lo que entra a bodega."*) y `En camino` / `Qué comprar` / `Papeles, pagos y lo que debés` | Tarjeta principal `Nueva compra` (*"Registrá una compra directa con su costo, en tienda o en ruta."*), orden pedido con `Recibir mercadería` al final y *"Comprobantes, pagos y saldos pendientes"* |
| `lib/enCamino.ts` | `['Pedido hecho', 'En camino', 'Llegó una parte', 'Recibido']` | `['Pedido realizado', 'En ruta', 'Entrega parcial', 'Recibida']` |
| `PantallaEnCamino.tsx` | `En camino` / `No viene nada en camino` / `Ver qué comprar` | `En ruta` / `No hay compras en ruta` / `Ver recomendación de compras` |
| `ListaQueComprar.tsx` y `FilaQueComprar.tsx` | `Qué comprar` / `Falta pedir` / `en camino` / `ponéselo en su ficha` | `Recomendación de compras` / `Por solicitar` / `en ruta` / `configuralo en su ficha` |
| `ListaCompras.tsx` | *"Lo que entra a bodega y su papel"* / *"Cuando llegue el camión, tocá «Recibir mercadería»"* | *"Ingresos a inventario y su comprobante (factura o recibo)."* / *"Todavía no hay ingresos registrados. Cuando completés una compra o recepción, aparecerá aquí."* |
| `HojaAnular.tsx` | Placeholder `'El camión no traía esto'` | Placeholder `'La mercadería no fue entregada'` |
| `AsistenteRecepcion.tsx` | `Compra directa` / *"Lo que compraste entra al inventario…"* | `Nueva compra` / *"Registrá los productos que compraste con su costo; luego anotás el documento y cómo pagaste."* |
| `PasosInicioRecepcion.tsx` | `'¿Quién la trajo?'` y ubicación repetida `'Se vende desde aquí.'` | `'Seleccioná el proveedor'` y descripciones diferenciadas para tienda (*"Punto de venta principal..."*), bodega vendible (*"Bodega con despacho habilitado..."*) y reserva |
| `PasosFinRecepcion.tsx` | *"tal como viene en el papel"*, *"a cuánto te las deja"*, *"tocalo para abrirlo"* | Textos formales sin modismos sobre comprobante, lista vigente y líneas resumidas |
| `HojaProductoRapido.tsx` | *"¿Cómo lo trae?"*, *"Unidades que trae"*, *"como dice el papel"*, *"Mínimo en bodega"* | *"Presentación de compra (opcional)"*, *"Unidades por presentación"*, *"Con IVA incluido, según el comprobante"*, *"Existencia mínima (opcional)"* |

---

### Propuestas de producto (Puntos 68.2 y 70.7)

- **Propuesta «Proveedor sin registrar» (Punto 68.2):** conviene agregar un proveedor de catálogo o bandera `proveedor_sin_registrar` (equivalente a `Consumidor final` en ventas) que permita completar una compra menor o eventual al contado sin pedir NIT ni teléfono. Restricción sugerida para Claude: si elige «Proveedor sin registrar», bloquear pago **a crédito** (las cuentas por pagar siempre requieren proveedor identificado) y limitar la factura a `sin_documento` / `recibo` con CF.
- **Propuesta de ubicación para «Recomendación de compras» (Punto 70.7):** conviene **mantenerlo como pantalla operativa dentro de Compras** (porque el resultado inmediato de la lista es emitir órdenes en «Armar pedido» o abrir «Nueva compra»), **y enlazarlo también desde Inventario** (en la cabecera o junto a «Bajos o agotados», porque allí es donde se detecta qué producto escasea) además de mantener un indicador compacto en `/panel`. No conviene sacarlo por completo de Compras ni encerrarlo solo en Reportes porque duplicaría navegación al momento de comprar.

### Capturas reales en `docs/capturas/ronda12/` (`12` archivos)

- `compras-antes-1280-claro.png`, `compras-antes-375-claro.png`, `compras-despues-1280-claro.png`
- `en-ruta-antes-1280-claro.png`, `en-ruta-despues-1280-claro.png`, `en-ruta-375-claro-antes.png`, `en-ruta-375-claro.png`
- `nueva-compra-375-claro.png`, `nueva-compra-1280-oscuro.png`
- `recomendacion-375-claro.png`, `recomendacion-768-oscuro.png`, `recomendacion-1280-claro.png`

### Comprobaciones finales

- `npx tsc --noEmit`: código `0` (sin errores de tipos).
- `npm run lint`: `✔ No ESLint warnings or errors`.
- Límite de líneas: todos los archivos creados/editados en Ronda 12 quedaron entre `20` y `144` líneas (`<= 200`).
- Sin `git commit` ni ediciones en `hooks/`, `services/`, `supabase/`, `lib/accesoErp.ts` ni archivos protegidos.

### Pendientes para Claude

1. **Borrar `src/app/(erp)/muestra-compras/`** al revisar/integrar la duodécima ronda.
2. **Conectar Punto 68 (`nuevaCompra/*`) en `useRecepcion` y `/compras/directa`:** agregar estado `tipo` (`'en_sitio' | 'en_ruta'`), soporte SQL para compras directas en tránsito que no sumen existencia hasta recibirse, fecha estimada de llegada, selector `formaPagoPrevista` y opción de `Proveedor sin registrar` (si se aprueba).
3. **Conectar Punto 69 (`enRuta/*`) en `/compras/en-camino`:** unificar pedidos abiertos y compras directas en ruta, agregar `destinoNombre` y `estadoPago` en los tipos/consultas de pedidos y compras en tránsito.
4. **Conectar Punto 70 (`recomendacion/*`) en `/compras/que-comprar`:** consultar rotación de 30 días, último costo por presentación, último proveedor y fecha de última compra para poblar `ProductoRecomendado`; conectar botones `Armar pedido a …` y `Comprar ahora` con productos precargados.
5. **Limpiar textos coloquiales restantes en capas de lógica:** en `src/lib/recepcion.ts` (`TITULO_PASO_RECEPCION.proveedor`: `'¿Quién la trajo?'` → `'Proveedor'`) y revisar mensajes/comentarios en `src/hooks/useCompra.ts` y `src/hooks/useRecepcion.ts`.

### No lo vi en pantalla

- **Rutas reales `/compras/directa` y `/compras/que-comprar` como Dueño/Gerente:** durante las pruebas el navegador seguía iniciado como **Cajero** (`Tu rol: Cajero`), donde ambas rutas bloquean por rol (`"Tu rol no registra compras"` / `"Tu rol no hace pedidos"`). Todos los rediseños nuevos se validaron en `/muestra-compras` con 0, 1 y 40 elementos, y `/compras` y `/compras/en-camino` sí se comprobaron en vivo.
- **Guardado real en base de datos:** prohibido por la regla de cero mutaciones.


### Retroalimentación del dueño en pruebas reales (17-dic, tarde)

#### A. Flujo de compra al instante / fuera del local y fallo en `Registrar compra` (`R-000013`, Señorial, `Q2,700.00`)

- **Requerimiento real de negocio (lógica para Claude):**
  1. Cuando un colaborador sale a comprar fuera del local (**compra al instante / en tránsito**), necesita registrar en un flujo único y claro: qué compró, **si la mercadería ya ingresó a bodega/tienda o si viene «En ruta» (sin sumar al inventario todavía)**, y **si pagó en el momento** (efectivo que llevaba o cajón/banco, medio de pago, **cuánto pagó** —total o parcial— o si quedó a crédito).
  2. Hoy `/compras/directa` crea primero una recepción en inventario (`R-000013`) y luego salta a `/compras/facturas/nueva?recepcion=…` («Registrar compra» / `Guardar y pagar`), lo que confunde porque mezcla dos momentos y no deja claro si la mercadería ya entró a bodega ni de dónde sale el efectivo que ya se gastó en calle.
  3. **Error al confirmar `Guardar y pagar Q2,700.00` (Señorial, `Recibo(s) 320321`, `Transferencia`, ref. `54`, 4 errores en consola del navegador):** revisar el mensaje exacto devuelto por `confirmarFactura` / `pagarProveedor` en consola/Supabase (cuenta origen, saldo o validación RPC). Como mejora inmediata en UI, `HojaConfirmarCompra` ahora muestra `forma.error` directamente dentro del diálogo de confirmación en lugar de quedar oculto detrás en el toast `AvisoErp`.
- **Mejoras puras de UI ya aplicadas:**
  - `src/components/erp/compras/compra/HojaConfirmarCompra.tsx` (`86` L): agregado `{forma.error}` visible dentro de la hoja antes de confirmar y etiquetas formales (`Comprobante`, `Fecha del comprobante`).
  - `src/components/erp/compras/CamposPago.tsx` (`69` L): agregadas etiquetas visibles `Cuenta de origen (efectivo o banco)` y `Medio de pago`, más aviso explícito de pago en efectivo cuando la cuenta seleccionada solo admite efectivo (`Cajón`).
  - `src/components/erp/compras/compra/SeccionesCompra.tsx` (`108` L): aviso explícito bajo la recepción (*"Esta mercadería ya ingresó al inventario con la recepción seleccionada."*), títulos/etiquetas formales (`Comprobante de compra`, `Total y fecha del comprobante`, `Pago de la compra`, `Fecha de vencimiento`).
  - `src/components/erp/compras/compra/ComparaBodega.tsx` (`50` L): etiquetas formales (`En recepción`, `Comprobante`).
  - `src/components/erp/compras/directa/HojaProductoRapido.tsx` (`50` L): agregado `items-end` a las filas de 2 columnas para alinear los campos cuando una etiqueta ocupa 2 líneas.

#### B. Costo inicial sugerido `Q93.29` en `COCA JUMBO 2.5 LT` (lógica en `src/lib/recepcion.ts:60`, para Claude)

- **Qué pasa exactamente:** en `costoSugerido()` (`src/lib/recepcion.ts:58-61`), al agregar `COCA JUMBO 2.5 LT` (fardo de `6`, precio de venta `Q90.00`), toma `existencia.costo` (`avg_cost` ≈ `Q13.8824/u`, es decir `~Q83.29/fardo`) y, al estar seleccionado un proveedor de **Régimen General** (`Distribuidora Prueba`, `conIva = true`), lo multiplica por `factorIva(true) = 1.12`, calculando **`Q93.29`**.
- **Problema de raíz:**
  1. Si el costo en inventario provenía de **Inventario inicial** (`inventarioInicial.ts` no descuenta IVA) o de un proveedor que no emitía factura con IVA, volver a multiplicar por `1.12` aplica **doble IVA**.
  2. Como resultado, el costo sugerido (`Q93.29`) supera el precio de venta (`Q90.00`) y dispara la alerta falsa *"Te cuesta Q93.29 y lo vendés en Q90.00: no le ganás"*, bloqueando el paso 4 hasta marcar la casilla o editar el costo manualmente.
  3. Además usa `existencia.costo` (`avg_cost`) en lugar del último costo real pagado (`last_cost` / último comprobante).



---

## 20. Decimotercera ronda (Aty)

**Fecha:** 2026-12-17  
**Sesión activa al probar:** `Tu rol: Cajero` en `Deposito Kandy` (`http://localhost:3000`, NIT `96137525`).  
**Cero mutaciones:** no se crearon, editaron ni guardaron registros reales en Supabase ni se hizo `git commit`.

---

### 1. Investigación previa (Punto 72)

- Documento completo en [docs/investigacion/lista-productos.md](investigacion/lista-productos.md) cubriendo **8 referencias públicas** sin cuenta ni inicio de sesión: **Shopify Admin + Polaris (`IndexTable`)**, **Square for Retail**, **Loyverse Back Office**, **Odoo Inventory (Stock Report)**, **Zoho Inventory**, **Alegra**, **Lightspeed Retail** y guías de tablas de **IBM Carbon (`Expandable Data Table`)** + **Material Design 3**.
- Captura pública guardada: `docs/capturas/ronda13/referencias/carbon-data-table-expandable.png` (`1280×800`, claro).
- Diagnóstico inicial confirmado en vivo en `/productos` e `/inventario` antes de editar:
  - En `/productos`: alturas de fila desiguales (`68 px` a `110 px` en desktop y `166–210 px` en `375 px`) por apilar presentaciones dentro de cada fila, hueco amplio entre nombre de presentación y precio, categoría ausente en tarjetas móviles y variantes pasivas sin expansión inline.
  - En `/inventario`: ausencia de un encabezado único de tabla en PC (cada fila repetía `DÓNDE`, `MÍNIMO`, `COSTO / …`, `PRECIO / …` y `VALE`), barra muda sin texto claro de faltante, y números sin coma en `Cuadrícula` (`3570`) frente a `Lista` (`3,570`).

---

### 2. Propuestas en `/muestra-productos` y elecciones aplicadas (Puntos 73–75)

Ruta temporal bloqueada en producción (`src/app/(erp)/muestra-productos/page.tsx`: `if (process.env.NODE_ENV === 'production') notFound();`, sin enlace desde el menú), probada en `375`, `768`, `1280` y `1600` (claro y oscuro) con casos límite reales (1, 2, 4 y 7 presentaciones, nombre de 60 caracteres, `24 cajas + 1 media docena + 2 bolsas`, sin precio, sin código, 16 variantes, archivado, `Q1,234,567.89`, 1 y 4 ubicaciones, agotado, `Bajo: faltan 12`, al día, sin mínimo, sin costo y lote por vencer).

1. **Lista de Productos (`/productos`):**
   - Propuestas construidas: **A. Compacta expandible** (`PropuestaCompacta.tsx`), **B. Con subfilas** (`PropuestaSubfilas.tsx`) y **C. Tabla base + mayorista** (`PropuestaTablaDirecta.tsx`).
   - **Elegida y aplicada en vivo (`FilaProducto.tsx`, `ListaProductos.tsx`, `TarjetaProducto.tsx`):** **Propuesta A (Compacta expandible)** siguiendo Shopify Polaris + Loyverse + IBM Carbon: filas de altura uniforme con un solo encabezado en PC, resumen inteligente de precios (`Desde Q… · N precios` o precio único), normalización homogénea de nombres/existencias en `lib/listaProductosVisual.ts` y botón expandible accesible (`aria-expanded`) que despliega la tabla completa de presentaciones y los chips de variantes sin salir de la lista.
   - Verificada en vivo en **16 combinaciones** (`375`, `768`, `1280`, `1600` × claro/oscuro × `Lista`/`Cuadrícula`) con `scrollX=false`, `chicos=0` (`< 1024 px`), `sub12=0`, búsqueda (`"coca"`), `Por categoría`, chip `Archivados`, expansión de 4 presentaciones (`Bom Bom Colombina`) y 16 variantes (`Golosina Señorial Q1`), y teclado (`Tab` + `Enter` abriendo la ficha).

2. **Lista de Existencias (`/inventario`):**
   - Propuestas construidas: **1. Tabla con columnas por ubicación** (`PropuestaExistenciasMatriz.tsx`) y **2. Tabla compacta con sedes desplegables** (`PropuestaExistenciasCompacta.tsx`).
   - **Elegida y aplicada en vivo (`ListaInventario.tsx`, `TarjetaExistencia.tsx`):** **Propuesta 1 (Columnas por ubicación)** ordenada en 3 bloques de lectura natural (**`Producto | Existencia | Tienda | Bodega… | Estado | Costo u. | Precio u. | Valor`**): un solo encabezado uniforme en PC (sin sombra sticky innecesaria cuando hay <= 3 ubicaciones, y con columna `Producto` fija opaca desde 4+ sedes), separadores suaves entre Producto/Sedes/Dinero, plurales corregidos en `normalizarTextoHay` (`24 cajas + 1 media docena + 2 bolsas`, `595 fardos`), montos en 1 sola línea (`—` en agotados sin costo para ser coherente con `Sin costo: 0`, y unidad explicada una vez bajo el SKU: `por bolsa`), columna propia para `>` para alinear `VALOR` al píxel, estado claro contra el mínimo (`Agotado`, `Bajo: faltan N`, `Al día`, `Sin mínimo`), tarjetas KPI compactas en móvil y corrección en `TarjetaExistencia.tsx` para separador de miles y no duplicar la pastilla `Agotado`.
   - Verificada en vivo en **16 combinaciones** (`375`, `768`, `1280`, `1600` × claro/oscuro × `Lista`/`Cuadrícula`) con `scrollX=false`, `chicos=0`, `sub12=0`, filtros `Tienda`, `Bodega`, `Solo bajos`, `Todas`, `Por categoría` (agrupando tablas limpiamente), buscador y teclado (`Tab` + `Enter` abriendo Kardex).

---

### 3. Archivos creados y editados (todos `<= 175` líneas)

- **Helpers puros nuevos:** `src/lib/listaProductosVisual.ts` (`115` L), `src/lib/listaExistenciasVisual.ts` (`62` L).
- **Piezas visuales de Productos (`src/components/erp/productos/`):** `FilaProducto.tsx` (`84` L), `TarjetaProducto.tsx` (`57` L), `ListaProductos.tsx` (`150` L), `lista/ComunProductos.tsx` (`115` L), `lista/PropuestaCompacta.tsx` (`157` L), `lista/PropuestaSubfilas.tsx` (`105` L), `lista/PropuestaTablaDirecta.tsx` (`105` L).
- **Piezas visuales de Existencias (`src/components/erp/inventario/`):** `ListaInventario.tsx` (`159` L), `TarjetaExistencia.tsx` (`87` L), `lista/ComunExistencias.tsx` (`134` L), `lista/PropuestaExistenciasMatriz.tsx` (`167` L), `lista/PropuestaExistenciasCompacta.tsx` (`149` L), más corrección móvil en `historial/TarjetaDocumento.tsx` (`70` L).
- **Muestra temporal e investigación:** `src/app/(erp)/muestra-productos/{page.tsx (21 L), VistaMuestraProductos.tsx (166 L), datosMuestra.ts (175 L), datosMuestraExistencias.ts (135 L)}`, `docs/investigacion/lista-productos.md`.

---

### 4. Validación de las 6 pantallas de Claude del 17-dic (Punto 76 · CERO guardados)

| Pantalla | Anchos / temas probados | Regla de ancho en `1600 px` | Hallazgos y estado |
| :--- | :--- | :--- | :--- |
| **1. Clientes** (`/clientes` y detalle) | `375`, `768`, `1280`, `1600` (claro/oscuro) | `mainW 1360 px` · `innerW 1296 px` (`max-w-screen-2xl`, sin franjas) | `scrollX=false`, `sub12=0`, filtros `Todos/Deben/Vencido`, buscador, modal `Nuevo cliente` (`Tab`/`Esc`) y detalle correctos. En `< 1024 px` el enlace `<a class="after:inset-0">` mide `20 px` de alto propio aunque el área clicable del pseudo-elemento cubre toda la tarjeta (`TarjetaCliente.tsx`). |
| **2. Movimientos** (`/inventario/movimientos`) | `375`, `768`, `1280`, `1600` (claro/oscuro) | `mainW 1360 px` · `innerW 1280.8 px` (sin franjas) | `scrollX=false`, `chicos=0`, `sub12=0`, 7 chips de filtro por tipo + expansión por clic y `Tab`/`Enter` correctos. En `375 px`, `Traslado TR-000002` se truncaba a `Tra...` por el resumen derecho; corregido en `TarjetaDocumento.tsx` pasando el resumen abajo en `< sm` y re-verificado limpio. (No tiene filtros por ubicación ni fecha). |
| **3. Inventario inicial** (`/inventario/inicial`) | `375`, `768`, `1280`, `1600` (claro/oscuro) | Pantalla de acceso bloqueado limpia | **Bloqueada para `Tu rol: Cajero`** (*"Tu rol no carga inventario inicial"*): `scrollX=false`, `chicos=0`, `sub12=0`, buen contraste en claro/oscuro. Formulario completo pendiente de validar con Dueño/Gerente. |
| **4. Ficha del producto** (`/productos/[id]`) | `375`, `768`, `1280`, `1600` (claro/oscuro) | `mainW 1360 px` · `innerW 1280.8 px` (sin franjas) | Probada sin editar (`Bom Bom Colombina` y `Golosina Señorial Q1` de 16 variantes): `scrollX=false`, `chicos=0`, voseo y moneda `Q10.00` bien. **Hallazgos para Claude (no tocada por regla):** 1) etiquetas `"Desde 1"`/`"Desde 3"`/`"Desde 12"` usan `text-[11px]` (`< 12 px`); 2) en `Bom Bom Colombina` la tarjeta superior trunca `"24 Caja + 1 Media Docena + ..."` incluso a `1280` y `1600 px`. |
| **5. Nuevo producto** (`/productos/nuevo`) | `375`, `768`, `1280`, `1600` (claro/oscuro) | Pantalla de acceso bloqueado limpia | **Bloqueada para `Tu rol: Cajero`** (*"Tu rol no crea productos"*): `scrollX=false`, `chicos=0`, `sub12=0`. Pasos 3 (`PasoPrecios`) y 4 (`PasoRevisar`) pendientes de validar con Dueño/Gerente/Bodeguero. |
| **6. Compras** (`/compras/que-comprar`, `en-camino`, `directa`) | `375`, `768`, `1280`, `1600` (claro/oscuro) | `en-camino`: `mainW 1360 px` · `innerW 1296 px` | **`en-camino`** accesible y limpio (`scrollX=false`, `chicos=0`, `sub12=0`, voseo correcto); detalle UX: su enlace `"Ver recomendación de compras"` apunta a `/compras/que-comprar`, donde `Cajero` ve bloqueo. **`que-comprar`** (*"Tu rol no hace pedidos"*) y **`directa`** (*"Tu rol no registra compras"*) bloqueadas por rol; pantallas de aviso limpias. |

---

### 5. Datos que conviene agregar/exponer para mejorar aún más (para Claude)

1. **En `ListaProductos` (`/productos`):** la lista recibe solo `existencias: Map<string, number>` sin mínimo ni detalle por ubicación ni costo base; agregar mínimo o existencia por ubicación opcional permitiría avisar también desde Catálogo si un producto va bajo el mínimo.
2. **En `ListaInventario` (`/inventario`):** los KPI superiores marcan `Sin costo: 0` porque solo cuentan productos con existencia `> 0`, mientras las filas agotadas muestran `Sin costo` en su columna de costo; conviene definir si el KPI o la celda de agotados muestran `—` para evitar confusión visual.
3. **En `/inventario/movimientos`:** la pantalla solo filtra por tipo de movimiento; según uso diario del dueño puede convenir añadir filtro por ubicación o rango de fechas.

---

### 6. Capturas reales en `docs/capturas/ronda13/` (`21` archivos)

- `referencias/carbon-data-table-expandable.png`
- `antes-productos-1280-claro.png`, `antes-productos-1280-oscuro.png`, `antes-productos-375-claro.png`
- `antes-inventario-1280-claro.png`, `antes-inventario-1280-oscuro.png`, `antes-inventario-375-claro.png`, `antes-inventario-grid-1280-claro.png`
- `propuesta-productos-a-1280-claro.png`, `propuesta-existencias-1-4sedes-1280-claro.png`, `propuesta-existencias-1-4sedes-1280-oscuro.png`, `propuesta-existencias-1-4sedes-375-claro.png`
- `final-productos-1280-claro.png`, `final-productos-1280-oscuro.png`, `final-productos-375-claro.png`
- `final-inventario-1280-claro.png`, `final-inventario-1280-oscuro.png`, `final-inventario-375-claro.png`
- `validacion-clientes-375-claro.png`, `validacion-movimientos-1280-claro.png`, `validacion-movimientos-375-claro.png`

---

### Pendientes para Claude

1. **Borrar `src/app/(erp)/muestra-productos/`** tras revisar/aprobar la propuesta aplicada (la ruta ya está bloqueada en producción con `notFound()`).
2. **En Ficha del producto (`productos/ficha/*`):** cambiar `text-[11px]` de las etiquetas de escalas (`"Desde 1"`, etc.) por `text-xs` (`12 px` mínimo) y permitir envolver en 2 líneas el texto de `Hay` en la tarjeta superior para que no trunque `"24 Caja + 1 Media Docena + ..."` a `1280`/`1600 px`.
3. **En `PantallaEnCamino.tsx` (`/compras/en-camino`):** ocultar el enlace `"Ver recomendación de compras"` cuando el rol activo no tenga permiso para pedir (`PIDEN_COMPRAS`), evitando llevar al Cajero a una pantalla de acceso denegado.
4. *(Opcional)* En `TarjetaCliente.tsx`, envolver o dar `inline-flex min-h-11 items-center lg:min-h-0` al `<Link>` del nombre (además de su `after:inset-0`) si se quiere que el rectángulo propio del `<a>` mida `>= 44 px` en auditorías automáticas.

---

### No lo vi en pantalla

- **Formularios completos de `/inventario/inicial`, `/productos/nuevo` (pasos 3 y Revisar), `/compras/que-comprar` y `/compras/directa` (incluido el diálogo `Producto nuevo`):** durante toda la ronda la sesión del navegador estuvo autenticada con **`Tu rol: Cajero`**, rol que recibe pantalla de bloqueo de permisos en esas 4 rutas. Se validaron las pantallas de bloqueo y quedan pendientes los formularios reales con usuario **Dueño** o **Gerente**.
- **Edición de costos/precios y guardado real en base de datos:** prohibido por la regla de cero mutaciones de la ronda.
- **Vista de `/inventario` real con 4 ubicaciones:** la tienda de prueba `Deposito Kandy` solo tiene 2 ubicaciones reales (`Tienda` y `Bodega`); el comportamiento con 1 y 4 ubicaciones se verificó en `/muestra-productos?lista=existencias`.



---

## 21. Decimocuarta ronda (Aty)

**Fecha:** 2026-12-17 / 2026-12-18  
**Sesión activa al probar:** **`Tu rol: Dueño`** en `Deposito Kandy` (`http://localhost:3000`, NIT `96137525`).  
**Cero mutaciones:** no se confirmó ninguna venta, compra, pedido, producto, precio ni inventario inicial en Supabase ni se hizo `git commit`.

---

### 1. Validación como Dueño — Punto 78

| Pantalla | Tamaños y temas probados | Qué se vio en vivo | Qué se arregló o quedó para Claude |
| :--- | :--- | :--- | :--- |
| **Ficha del producto** (`COCA JUMBO 2.5 LT` y `Bom Bom Colombina`) | `375`, `768`, `1280`, `1600` (claro/oscuro) | `scrollX=false`, `chicos=0` `< 1024 px`, `sub12=0`. Los 3 bloques (`Por unidad`, `Existencia valorada`, `Ventas y ganancias`), intervalos (`Hoy`…`Elegir fechas`), editor inline de precios (`Editar` → `Cancelar` → `Terminar`), `Movimientos` y `Ver ticket` (`V-000029` → `Esc`) operan bien. | Observaciones menores para Claude: 1) falta indicador de carga breve mientras recalcula `Ventas y ganancias` al cambiar de intervalo; 2) al volver a la ficha de `COCA JUMBO 2.5 LT` desde otra navegación mostró `Movimientos (0)` hasta expandir para cargar los `32`. |
| **Recomendación de compras** (`/compras/que-comprar`) | `375`, `768`, `1280`, `1600` (claro/oscuro) | `scrollX=false`, `chicos=0`, `sub12=0`. `2 Productos por comprar` reales (`Galleta Wafer Rich Fresa` y `Golosiona para dar a Q1`); alterna `Por urgencia` y `Por proveedor`, edita cantidad, `Quitar` resta al contador, y `Armar pedido` / `Comprar ahora` precargan ambos asistentes (salido con `Cancelar`). | Arreglado en `PantallaRecomendacion.tsx` (`151` L): el texto de tarjetas ahora usa singular cuando corresponde (`1 Producto por comprar` / `1 Agotado`). |
| **En ruta** (`/compras/en-camino`) | `375`, `768`, `1280`, `1600` (claro/oscuro) | `scrollX=false`, `chicos=0`, `sub12=0`. La BD no tenía pedidos abiertos en tránsito, mostrando estado vacío (`0 Compras en ruta · Q0.00`). | Flujo vacío y responsive correctos; tarjetas con datos reales se validaron en `/muestra-compras` (Ronda 12). |
| **Nueva compra** (`/compras/directa` + `Producto nuevo`) | `375`, `768`, `1280`, `1600` (claro/oscuro) | `Va en ruta` abre `/compras/pedidos/nuevo`. `Ya la tengo aquí` → `Distribuidora Prueba` → `Tienda` → `COCA JUMBO 2.5 LT` sugiere **`Q88.00` por Fardo (6)** (`= Q14.67/u`); `Producto nuevo` abre limpio en `375` y `1280` y cierra con `Esc`; Paso 4 (`Revisar y guardar`) calcula `Q176.00`. **Hallazgo a `1280×800` Paso 3:** la etiqueta `PRESENTACIÓN` rozaba la `C` de `CANTIDAD` (`PRESENTACIÓNCANTIDAD`). | Arreglado en `FilaRecepcion.tsx` (`133` L): ancho mínimo `minmax(7.25rem, 1fr)` en `Presentación` + `truncate` en rótulos; re-verificado a `1280×800` claro con `presentacionRight = 836 < cantidadLeft = 844` (`8 px` libres). |
| **Inventario inicial** (`/inventario/inicial`) | `375`, `768`, `1280`, `1600` (claro/oscuro) | `scrollX=false`, `chicos=0` `< 1024 px`, `sub12=0`. Muestra `Tienda`/`Bodega`, `Sin existencia todavía (2)`, subtotal en vivo (`5 × Q12.50 = Q62.50`), alerta de costo mayor al precio y `Quitar`. | Sin fallos visuales; limpio en todos los anchos y temas. |
| **Nuevo producto** (`/productos/nuevo`, pasos 3 y Revisar) | `375`, `768`, `1280`, `1600` (claro/oscuro) | `scrollX=false`, `chicos=0` `< 1024 px`, `sub12=0`. Paso 3 (`Precio`) calcula margen en vivo (`Ganás Q5.00 (33.3%)`); Paso 4 (`Revisar`) muestra resumen completo + enlace `Cancelar` (usado para salir sin guardar). | Observación menor en `375×812` Paso 4: al quedar abajo del scroll inicial, la barra sticky de acciones (`Crear producto`) cubre la última fila de precio hasta deslizar. |

---

### 2. Vender y Pedidos en oscuro, `1024` / `1600`, teclado y ticket largo — Punto 79

1. **Pedidos (`/compras/pedidos`) en oscuro (`1024×768` y `1600×900`):**
   - A `1600×900` oscuro (`scrollX=false`, `sub12=0`, `Para hoy` y `Pedidos abiertos` con `yDiff: 0`) se ve limpio.
   - **Fallo hallado y corregido a `1024×768`:** las 7 columnas iniciaban en `lg:` (`1024 px`), comprimiendo cada día a `90 px` y recortando `Hoy` → `"Ho"` y `"Distribuidora"` contra el borde, además de bajo contraste en el texto del chip `Pedir` en oscuro.
   - **Arreglo en `SemanaPedidos.tsx` (`82` L):** grilla de 7 días movida a `xl:` (`1280 px+`), carrusel cómodo `w-44` en `1024 px` y nombre del proveedor con `text-dark break-words`; re-verificado en `1024×768` y `1280×800` oscuro (`hoyFits: true`, texto nítido).
2. **Vender (`/vender`) en oscuro (`1024×768` y `1600×900`) y teclado:**
   - Contraste limpio en oscuro para los 4 accesos rápidos pastel (*Escanear `F2`*, *Promos `F6`*, *Elegir cliente `F8`*, *Cliente nuevo*) y modales.
   - Teclado verificado: `F2` enfoca buscador, `F6` abre promos y `Esc` cierra, `F8` abre cliente y `Esc` cierra, `Tab` recorre líneas del ticket, `F9` abre `Cobrar venta` y `Esc` cierra sin cobrar, `Vaciar` → `Sí` limpia a `0`.
   - **Fallo crítico hallado y corregido a `1024×768`:** la columna derecha de `22rem` dejaba al buscador en `94.79 px` y `BuscadorVenta` encerraba `#resultados-venta` en `146.79 px`, colapsando el nombre del producto en los resultados.
   - **Arreglo (`PantallaVender.tsx` `164` L, `BuscadorVenta.tsx` `187` L, `CombosDisponibles.tsx` `137` L):** columna derecha adaptada por ancho (`lg:18.5rem`, `xl:22.5rem`, `2xl:24.5rem`), `<kbd>F6</kbd>` desde `xl:`, `#resultados-venta` anclado a toda `BarraBusqueda` (`424 px` a `1024×768`) y botón de resultado con `min-w-[10rem]`. Re-verificado con `"coca"` mostrando completo `COCA JUMBO 2.5 LT` (`384 px`) y placeholder completo (`181.19 px`).
3. **Ticket largo (`9` ítems, `Total Q282.00`, `112 u`) a `1280×800` y `1280×560`:**
   - La lista izquierda (`ul[aria-label="Ticket"]`) se desplaza por dentro manteniendo `bodyHeight === viewportHeight` (`800` y `560`) y `Cobrar F9` siempre visible (`444..492 <= 560` en `1280×560`; `684..732 <= 800` en `1280×800`).
   - **Fallo hallado y corregido en `1280×560`:** `MiniResumenVenta` (`max-h-[36dvh]`) montaba `37.6 px` sobre `Artículos · 9 productos` en ventanas bajas. Corregido en `MiniResumenVenta.tsx` (`94` L), `PanelTotal.tsx` (`145` L) y `PantallaVender.tsx` usando `min-h-0 flex-1 overflow-hidden/overflow-y-auto`; re-verificado con `26.8 px` libres entre `Resumen` (`bottom: 338`) y `Artículos` (`top: 364.8`) en `1280×560` y `1280×800`, y ticket vaciado (`0 productos · Q0.00`) al finalizar.

---

### 3. Compra al instante en un solo flujo (`/muestra-compra-instante`) — Punto 80

- **Contrato en `src/lib/compraInstante.ts` (`150` L · `CONTRATO_COMPRA_INSTANTE`):**

| Campo / Regla | Tipo | Estado en BD / App | Origen o qué falta |
| :--- | :--- | :--- | :--- |
| `tipo` | `'en_sitio' \| 'en_ruta'` | **existe** | `PasoTipoCompra` (hoy `en_ruta` abre pedido separado). |
| `proveedorId` / `regimen` | `'general' \| 'pequeno'` | **existe** | `suppliers.id` y `separaIva(proveedor)` en `lib/proveedores.ts`. |
| `destinoId` / `fechaLlegada` | `string` | **existe** | `locations.id` y `purchase_orders.expected_date`. |
| `modalidadPago` | `'contado' \| 'parcial' \| 'credito'` | **falta** | Hoy `useCompra` solo tiene `credito: boolean` (no hay pago parcial en el mismo flujo). |
| `cuentaId` + estado de caja abierta | `CuentaInstante` | **existe** (parcial) | `money_accounts` existe; falta validar si el turno de caja está abierto antes de permitir pagar desde `Cajón`. |
| `cuenta.tipo = 'efectivo_calle'` | `'efectivo_calle'` | **falta** | Falta cuenta o bolsa de caja chica para efectivo que llevaba el colaborador en calle. |
| `metodo = 'tarjeta'` | `'tarjeta'` | **falta** | `pay_supplier` (`39_cuentas_por_pagar.sql`) y `lib/pagos.ts` hoy solo aceptan `efectivo`, `transferencia`, `deposito` y `cheque`. |
| `montoPagado` / `saldoPendiente` | `number` | **falta** | `confirmarFactura` + `pagarProveedor` en `useCompra` solo pagan el `100 %` al contado o `0 %` a crédito. |
| `compraEnRutaPagadaAdelantado` | RPC transacción | **falta** | No existe en la base registrar una compra `en_ruta` (sin sumar existencia) ya pagada o con abono inicial. |

- **Componentes puros (`src/components/erp/compras/compraInstante/`):** `PasoPagoInstante.tsx` (`191` L), `PasoRevisarInstante.tsx` (`110` L), `PasosPreviosMuestra.tsx` (`117` L) y `FlujoCompraInstante.tsx` (`100` L), reutilizando `PasoTipoCompra.tsx`, `RielPasos.tsx` y `BarraAccionesPaso.tsx`.
- **Ruta temporal (`src/app/(erp)/muestra-compra-instante/`):** `page.tsx` (`20` L, bloqueada en producción con `notFound()`), `datosMuestraInstante.ts` (`124` L) y `VistaMuestraCompraInstante.tsx` (`66` L).
- **Los 7 escenarios validados** en `375×812`, `768×1024`, `1280×800` y `1600×900` (claro y oscuro, `chicos=0` `< 1024 px`, `sub12=0`, sin amontonamiento en `375 px`): Contado completo, Pago parcial (`Saldo por pagar: Q1,700.00`), A crédito, En ruta ya pagada (frase única en Paso 5), Régimen pequeño (`Total sin IVA desglosado`), Total `Q1,234,567.89` y Caja cerrada (bloquea avanzar a Paso 5 con aviso dorado).

---

### 4. Textos cambiados (antes → después)

| Archivo | Antes | Después |
| :--- | :--- | :--- |
| `PantallaRecomendacion.tsx` | `'Productos por comprar'` y `'Agotados'` fijos | Singular/plural dinámico (`1 Producto por comprar` / `1 Agotado`) |

---

### 5. Capturas reales en `docs/capturas/ronda14/` (`14` archivos)

- `p78-ficha-1280-claro.png`, `p78-directa-antes-1280-claro.png`, `p78-directa-despues-1280-claro.png`, `p78-nuevo-producto-1280-claro.png`
- `p79-pedidos-antes-1024-oscuro.png`, `p79-pedidos-despues-1024-oscuro.png`, `p79-vender-antes-1024-oscuro.png`, `p79-vender-despues-1024-oscuro.png`, `p79-vender-ticket-antes-1280x560.png`, `p79-vender-ticket-largo-1280x560.png`
- `p80-pago-parcial-1280-claro.png`, `p80-pago-parcial-375-claro.png`, `p80-revisar-en-ruta-1280-oscuro.png`, `p80-caja-cerrada-1280-claro.png`

---

### Pendientes para Claude

1. **Borrar `src/app/(erp)/muestra-compra-instante/`** tras revisar e integrar la decimocuarta ronda (ya lleva `if (process.env.NODE_ENV === 'production') notFound();`).
2. **Integrar Compra al instante en 1 flujo (`lib/compraInstante.ts` + `components/erp/compras/compraInstante/*`):**
   - Habilitar en backend/RPC pagos parciales al registrar la compra (`montoPagado` + `saldoPendiente` con vencimiento).
   - Permitir compras `en_ruta` pagadas por adelantado o con abono inicial sin sumar existencia hasta que se reciban.
   - Validar estado de caja abierta cuando se selecciona `Cajón`, soportar `efectivo_calle` (colaborador fuera del local) y agregar método `'tarjeta'` en `pay_supplier` / `lib/pagos.ts`.
3. **Pulir detalles menores vistos en Ficha del producto y Nuevo producto:**
   - Mostrar indicador breve de carga en `Ventas y ganancias` (`FichaProducto`) al cambiar de intervalo.
   - Revisar por qué `Movimientos (0)` en la ficha de `COCA JUMBO 2.5 LT` mostró `0` hasta expandir cuando se volvió desde otra navegación.
   - En `/productos/nuevo` Paso 4 a `375×812`, dar espacio inferior o ajustar `BarraAccionesPaso` para que no tape la última fila al quedar arriba del scroll.

### No lo vi en pantalla

- **Tarjetas reales con pedidos abiertos en `/compras/en-camino` y botón `Recibir` en vivo con datos reales:** durante la prueba la BD no tenía pedidos abiertos activos en tránsito (`0 Compras en ruta`), por lo que en vivo solo se vio el estado vacío (las tarjetas con datos se validaron en `/muestra-compras`).
- **Guardado real en base de datos y cobro real en `/vender`:** prohibidos por la regla de cero mutaciones de la ronda.


---

## 22. Decimoquinta ronda (Aty)

**Fecha:** 2026-12-23  
**Negocio / sesión al probar:** `Deposito Kandy · Abarrotería` (`http://localhost:3000`, menú completo de administración con acceso a `/compras/directa`, `Pagar` y `Anular`).  
**Cero mutaciones:** no se confirmó ningún pago, anulación ni compra; en `/compras/directa` siempre se salió con `Cancelar` → `Sí, salir`. **Sin `git commit`**.

---

### 1. Qué se hizo y archivos tocados (`19` archivos, todos `<= 147` líneas)

#### Punto 82 — Compras registradas compacta (`/compras/facturas`, ALTO)
- **`src/components/erp/compras/registradas/MenuFilaFactura.tsx` (nuevo, `84` L):** menú desplegable `⋯` (`aria-haspopup="menu"`, `aria-expanded`, cierre con `Escape` y clic fuera) con acciones secundarias uniformes (`Anotar número` cuando falta número y `Anular compra`). Quita el ruido del botón `Anular` repetido en cada fila.
- **`src/components/erp/compras/FilaFactura.tsx` (`129` L):** eliminado el círculo decorativo de la inicial; en PC (`lg:`) una fila de tabla densa (`Proveedor · Documento · Fecha · Total · Estado · Acciones`) con `tabular whitespace-nowrap` a la derecha para el total, etiqueta compacta de estado y aviso de vencimiento/saldo en la misma fila; en celular (`< lg`) diseño compacto sin círculo con wrap limpio en la píldora de saldo para que no se monte con `Pagar`. Ajuste final de proporción en `COLUMNAS_FACTURA` para leer completo `Sin documento (R-000014)` en `1280 px`.
- **`src/components/erp/compras/registradas/TablaCompras.tsx` (`135` L):** en `Todas`, las compras con saldo se separan arriba bajo **`POR PAGAR · N`** (ordenadas por vencimiento, con `Pagar` visible) y abajo quedan las pagadas agrupadas por mes. Un solo encabezado de columnas por bloque y `overflow-visible` para que el menú `⋯` nunca se recorte. Se verificaron filtros (`Todas`, `Por pagar`, `Vencidas`, `Pagadas`, `Anuladas`) y búsqueda (`"zzzzzz"`, `"5525"` y vacío).
- **`src/components/erp/compras/ListaFacturas.tsx` (`128` L):** `gap-5` → `gap-3.5`.
- **`src/components/erp/compras/registradas/PapelesPendientes.tsx` (`93` L):** padding/gaps más compactos y botones `lg:h-8 lg:min-h-0`.
- **`src/components/erp/compras/registradas/ListaAnuladas.tsx` (`60` L):** tarjetas sueltas convertidas en tabla dividida densa con encabezado único en PC.

*(Hallazgo verificado en baseline antes de editar: en los 10 botones `Anular` anteriores **ninguno** tenía un fondo distinto — todos compartían exactamente las mismas clases; el ruido venía de repetirlos en cada fila.)*

#### Punto 83 — Revisión compacta en Compras y Pagos (MEDIO)
- **Portada de Compras y recepciones (`/compras`):**
  - `src/components/erp/compras/ListaCompras.tsx` (`136` L): `gap-3.5`, `grid-cols-1` (corrige el desbordamiento horizontal que ocurría en `375×812`) y lista de entregas dentro de un solo contenedor dividido denso con encabezado único.
  - `src/components/erp/compras/inicio/PanelCompras.tsx` (`99` L): agregado `min-w-0` en `<aside>` (junto con `grid-cols-1` elimina por completo el `scrollX` en `375 px`), compactados KPIs (`text-xl`), iconos (`size-8`), filas de acceso (`p-1.5`) y textos de ayuda más concisos.
- **Pedidos (`/compras/pedidos`):**
  - `src/components/erp/compras/pedidos/CalendarioPedidos.tsx` (`137` L): `gap-3.5`, `grid-cols-1`, padding `p-3 md:p-4`, botones `lg:h-8` / `lg:h-9`.
  - `src/components/erp/compras/pedidos/ListaPedidos.tsx` (`110` L): padding `p-3 md:p-4`, filas de `Anteriores` más compactas (`py-1.5`).
  - `src/components/erp/compras/pedidos/TarjetaPedido.tsx` (`123` L): eliminado círculo decorativo de 44×44 px, padding `p-3 gap-2`, botones `lg:h-8`.
  - `src/components/erp/compras/pedidos/HoyPedidos.tsx` (`101` L): círculo de 44×44 px reemplazado por ícono compacto `size-8`, padding `p-2.5 gap-2.5`, botones `lg:h-8`.
- **Pagos a proveedores (`/compras/por-pagar`):**
  - `src/components/erp/compras/porPagar/PantallaPorPagar.tsx` (`87` L): `gap-3.5`.
  - `src/components/erp/compras/porPagar/ListaPorPagar.tsx` (`147` L): celdas de tabla `px-3.5 py-2`, botón `Pagar` compacto `h-8` en PC y tarjetas móviles `p-2.5 gap-2`.
- **Proveedores (`/compras/proveedores`):**
  - `src/components/erp/compras/FilaProveedor.tsx` (nuevo, `101` L): fila de tabla densa en PC (sin cuadrado de iniciales de 48 px) y 2 líneas compactas en celular.
  - `src/components/erp/compras/ListaProveedores.tsx` (`113` L): tarjetas en cuadrícula reemplazadas por tabla dividida densa, `gap-3.5` y botones `lg:h-10` (`min-h-11` en `< lg`).

#### Punto 84 — Validación y ajuste compacto de «Documento y pago» (`/compras/directa`, MEDIO)
- Recorrido completo hasta «Revisar y guardar» **sin guardar** (saliendo con `Cancelar` → `Sí, salir`), validando:
  - `Sí, todo` → muestra cuenta de origen (`Cajón`) y nota de pago en efectivo.
  - `Sí, una parte` → con monto vacío muestra `«Escribí cuánto pagaste hoy (solo números, ej. 1000.00).»`; con `40` actualiza `«Queda por pagar: Q48.00»`.
  - `No, quedó a crédito` → oculta cuenta de origen y valida la fecha de vencimiento (`«La fecha de pago no puede ser antes de la fecha de la compra.»`).
  - Frase exacta en «Revisar y guardar»: `«Entra al inventario de Tienda, se pagan Q88.00 en efectivo desde Cajón y no queda saldo.»` (`Comprobante: Factura sin número`).
  - Revisado en `375`, `768`, `1280` y `1600`, claro y oscuro: `scrollX=false`, `chicos=0` (`< 1024 px`), `sub12=0` y contraste oscuro limpio una vez terminada la transición CSS del tema.
- Ajustes compactos (solo clases, sin tocar lógica):
  - `src/components/erp/compras/compraInstante/PasoDocumentoPago.tsx` (`81` L): `gap-4`, `pt-4`, `gap-3`, `whitespace-nowrap` en `Total: Q…`.
  - `src/components/erp/compras/compraInstante/ModalidadPago.tsx` (`63` L): `gap-2`, `p-3`.
  - `src/components/erp/compras/compraInstante/ResumenCompraDirecta.tsx` (`42` L): `mb-3.5`, `gap-2.5`, `p-3`.

---

### 2. Tabla de filas visibles a `1280 × 800` (antes → después)

| Pantalla | Filas visibles a `1280 × 800` (antes → después) | Qué se cambió |
| :--- | :--- | :--- |
| **`/compras/facturas`** | **4 completas / 5 parciales → 7 completas / 8 parciales** (de 10 en DOM) | Tabla densa sin círculo inicial, «Por pagar» arriba con `Pagar`, `Anular` dentro de menú `⋯`, ajuste de columnas para mostrar `Sin documento (R-000014)` completo y `PapelesPendientes` / `ListaAnuladas` compactos. |
| **`/compras`** | **7 completas / 8 parciales → 11 completas / 12 parciales** (de 13 en DOM) | Entregas en tabla dividida densa, `PanelCompras` compacto y corrección de `scrollX` en `375×812` (`grid-cols-1` + `min-w-0`). |
| **`/compras/pedidos`** | **4 → 4** (solo había 4 eventos en calendario + 6 colapsados en `Anteriores`) | Sin círculos decorativos en `TarjetaPedido` y `HoyPedidos`, menor padding en `CalendarioPedidos`, `ListaPedidos` y botones `lg:h-8`. |
| **`/compras/por-pagar`** | **1 → 1** (solo 1 proveedor con deuda en BD: `Señorial`) | Tabla más densa (`py-2` en vez de `py-3.5`, botón `Pagar` `h-8` en PC) y tarjeta móvil `p-2.5` para cuando crezca la lista. |
| **`/compras/proveedores`** | **2 → 2** (solo 2 proveedores en BD: `Distribuidora Prueba`, `Señorial`) | De tarjetas grandes en cuadrícula con inicial `48×48` a tabla densa (`50 px` de alto por fila en PC, 2 líneas en celular). |

---

### 3. Textos cambiados (antes → después)

| Archivo | Antes | Después |
| :--- | :--- | :--- |
| `PanelCompras.tsx` | Ayudas largas en accesos (ej. *"Calendario y órdenes para solicitar a proveedores"*, *"Compras y pedidos que se encuentran en tránsito"*, *"Productos sugeridos según existencias y mínimos"*, *"Confirmá ingresos pendientes a tienda o bodega"*, *"Comprobantes, pagos y saldos pendientes"*, *"A quién le debés y fecha de vencimiento"*, *"Caja y bancos para registrar pagos"*) | Ayudas breves de 1 línea (*"Calendario y órdenes para solicitar"*, *"Compras y pedidos en tránsito"*, *"Sugeridos según existencias"*, *"Confirmá ingresos pendientes"*, *"Comprobantes, pagos y saldos"*, *"A quién le debés y vencimientos"*, *"Caja y bancos para pagar"*) |
| `MenuFilaFactura.tsx` | Botón visible `Anular` repetido en cada fila | Menú `⋯` con `Anular compra` y (si falta número) `Anotar número` |
| `ListaFacturas` / `TablaCompras.tsx` | En `Todas`, compras con saldo mezcladas dentro del mes (`DICIEMBRE 2026 · 10`) | Bloque superior separado `POR PAGAR · N` y debajo los grupos mensuales de pagadas |
| `FilaFactura.tsx` | `Factura · falta el número` | `Factura · falta número` (en PC) / `Factura sin núm.` (en `< lg`) |

---

### 4. Comprobaciones técnicas y capturas en `docs/capturas/ronda15/` (`38` archivos)

- `npm run lint`: **`✔ No ESLint warnings or errors`** (código `0`).
- `npx tsc --noEmit`: **código `0`** (sin errores de tipos).
- `git status --short`: intactos los archivos protegidos (`hooks/`, `services/`, `lib/` existentes, `supabase/`, `tokens.ts`, `globals.css`) y el WIP de Claude en `compraDirecta` / `recepcion`.
- **Capturas verificadas:**
  - *Antes (`18`):* `{facturas,compras,pedidos,por-pagar,proveedores}-antes-{1280,375}-claro.png`, `directa-paso{4,5}-{1280,375}-{claro,oscuro}.png`.
  - *Después (`20`):* `facturas-despues-{1280-claro,1280-oscuro,menu-1280,375-claro,375-oscuro,768-claro,1600-claro}.png`, `compras-despues-{1280-claro,375-claro,1280-oscuro}.png`, `{pedidos,por-pagar,proveedores}-despues-{1280,375}-claro.png`, `directa-paso4-despues-{1280-oscuro,1280-claro,375-claro}.png`, `directa-paso5-despues-1280-oscuro.png`.

- **`docs/capturas/ronda15/` (`40` archivos):** incluye las capturas actualizadas `facturas-despues-menu-1280.png`, `facturas-despues-menu-arriba-1280.png` y `facturas-despues-menu-375.png`.

*(Corrección posterior al reporte del dueño — menú `⋯` debajo de la siguiente fila: se quitó `enCascada(i)` de `FilaFactura` en `TablaCompras.tsx` para que la animación `transform` no creara un contexto de apilamiento por fila, se agregó `relative focus-within:z-30` en el `<li>` y `relative focus-within:z-20` en cada `BloqueTabla`, y `MenuFilaFactura.tsx` ahora mide `window.innerHeight - rect.bottom < 120` al abrir para desplegarse hacia arriba (`bottom-full mb-1`) cerca del borde inferior, con `z-50`. Verificado en `Todas`, `Pagadas`, última fila visible y `375×812`.)*

---

### Pendientes para Claude

1. **Compras registradas (`/compras/facturas`) — compras con saldo:** hoy la BD tiene 1 sola compra con saldo; si en el futuro hay 20+, conviene evaluar un enlace o resumen directo hacia `/compras/por-pagar` o un límite inicial de filas pagadas.
2. **Transición CSS al cambiar de tema (claro ↔ oscuro):** en `/compras/directa` Paso 4 se observó que durante ~500 ms tras cambiar de tema algunos elementos con `transition-colors` todavía mostraban fondo claro mientras el panel ya estaba oscuro; al terminar la transición (~800–1000 ms) el contraste queda perfecto.
3. **Menú `⋯` en filas cercanas al fondo de la pantalla:** opcionalmente agregar detección de espacio inferior para abrir el menú hacia arriba (`bottom-full mb-1`) en las últimas filas.
4. **En `/compras/facturas`, `375×812` — píldora `Debés … · abonaste …`:** el `wrap` en 2 líneas ya eliminó por completo el solapamiento con `Pagar`; si se busca aún más compacidad en móvil, podría separarse el texto `abonaste Q…` como subtexto de la línea siguiente.

### No lo vi en pantalla

- **Estados con `PapelesPendientes` activo (entregas sin registrar / compras sin número):** en la BD actual `Papeles · todo anotado` (`0`), así que se compactaron las clases pero no se vieron filas pendientes reales en vivo.
- **Estado con compras `Vencidas` (> 0):** en la BD actual `Vencidas (0)` (la única compra por pagar vence en 3 días), por lo que solo se vio el estado vacío del filtro `Vencidas` y no el resaltado `bg-gold-soft/30`.
- **Estado con 15+ filas en `/compras/por-pagar` y `/compras/proveedores`:** la BD actual solo tiene `1` proveedor por pagar y `2` proveedores activos.
- **Guardado real de pagos, anulaciones o compra directa:** prohibido por la regla de cero mutaciones.


---

## 23. Decimosexta ronda (Aty)

**Fecha:** 2026-12-23  
**Negocio / sesión al probar:** `Deposito Kandy · Abarrotería` (`http://localhost:3000`, `Kilmer Cutz · Dueño`).  
**Cero mutaciones:** no se guardó, cobró, pagó ni anuló ningún registro real; en `/compras/directa` se salió con `Cancelar` → `Sí, salir`. **Sin `git commit`**.

---

### 1. Piezas transversales (Puntos 86, 87b, 87d, 87e, 87f.4 y 87f.6)

- **Punto 86 — `CabeceraPantalla.tsx` compacta en celular:** en `< md` las cifras dejan de apilarse ocupando media pantalla y pasan a una franja horizontal compacta/deslizable (`overflow-x-auto snap-x`, `min-h-11`), manteniendo la barra de tarjetas en `md:`. Impactó positivamente todas las pantallas que usan la cabecera (por ejemplo, `/compras/facturas` en `375×812` pasó de **1 → 3 tarjetas visibles**).
- **Punto 87b — Menú móvil flotante tipo píldora + `HojaMasErp`:**
  - `NavInferiorErp.tsx`: píldora oscura flotante separada del borde (`bg-carbon/95`, `shadow-float`), solo íconos (`44×44 px`, `aria-label`, `title`, sin texto debajo), máximo 5 botones (4 diarios + `Más`) y opción activa dentro de círculo violeta (`bg-primary`).
  - `HojaMasErp.tsx`: lista de filas (`ícono + nombre + ›`) agrupada según el menú nuevo (`Ventas`, `Compras`, `Proveedores`, `Inventario`, `Caja y bancos`, más accesos directos).
  - `MarcoErp.tsx`: `pb-24 lg:pb-6` en `<main>` para que la píldora no tape `Cobrar` en `/vender` ni `Atrás / Seguir` en `/compras/directa` (confirmado en vivo).
- **Puntos 87d y 87f.6 — Barra lateral de PC (`BarraErp.tsx`, `EntradaBarraErp.tsx`, `MarcoErp.tsx`):**
  - Pantalla activa en **píldora blanca llena con sombra** (`bg-white text-carbon shadow-card`).
  - Grupo padre marcado incluso cerrado (`bg-white/10` + punto `bg-primary`), flecha que gira (`duration-200`), línea guía vertical en hijos, soporte opcional de `contadores?: Record<string, number>`, foco visible con `focus-visible:ring-primary` y micro-animaciones suaves (`motion-safe:`).
  - Ficha de usuario al pie (`Kilmer Cutz · Dueño` con avatar circular violeta, sobre `Tema` y `Salir`). No se cambió el orden de `gruposNavErp.ts`.
- **Punto 87e — `CifraTabla.tsx` (alineación contable):** componente puro nuevo (`Q` fija a la izquierda, cifra `tabular` alineada a la derecha con `formatCifra`). Aplicado en: `FilaFactura`, `ListaAnuladas`, `ListaCompras`, `ListaPorPagar`, `ListasCuentaProveedor`, `PropuestaExistenciasMatriz`, `LibroCompras`, `ProductosVendidos`, `PagosYSaldos`, `ListaMovimientos`, `ListaVentasTurno` (PC) y `TarjetaCliente` (PC).

---

### 2. Tabla de revisión de pantallas (Punto 87)

| Pantalla | Estado | Visibles `1280×800` (antes → después) | Visibles `375×812` (antes → después) | Qué cambió y archivos |
| :--- | :--- | :--- | :--- | :--- |
| **`/panel`** | **Se quedó igual** (propuesta en `/muestra-panel`) | `7 → 7` | `5 → 5` | El Panel real no se tocó; la propuesta nueva por gadgets está en `/muestra-panel` (87c). |
| **`/pendientes`** | **Se ajustó** | `0 → 0` (vacío) | `0 → 0` (vacío) | Frase más corta y `gap-3.5` en `PantallaPendientes.tsx`. |
| **`/vender`** | **Se quedó igual** (verificado) | Estado inicial limpio | Estado inicial limpio (`Cobrar` sobre píldora) | Solo protegido por `pb-24` de `MarcoErp`; probado con teclado `Tab` y `375×812`. |
| **`/clientes`** | **Se ajustó** | `2/2 → 2/2` | `0/2 → 2/2` | Tabla dividida densa en PC con `CifraTabla`, sin cuadro decorativo `size-10`, frases cortas y fix `soloPc` en `TarjetaCliente.tsx` para evitar colisión móvil con `Abonar`. |
| **`/clientes/[id]`** | **Se ajustó** | No medido con lista larga | — | `gap-3.5`, miga de pan `Clientes y fiado` (`PantallaCuentaCliente.tsx`). |
| **`/productos/combos`** | **Se quedó igual** | Limpia (`1` combo) | — | Ya compacta y legible. |
| **`/productos/listas`** | **Se quedó igual** | Limpia (`3` listas) | — | Ya compacta y con nota breve de 1 línea. |
| **`/compras`** | **Se quedó igual** (solo `CifraTabla`) | `11/13 → 11/13` | — | Ya compactada en ronda 15; se agregó `CifraTabla` en `ListaCompras.tsx`. |
| **`/compras/pedidos`** | **Se quedó igual** | `4 → 4` | — | Ya compactada en ronda 15; hereda `CabeceraPantalla` compacta. |
| **`/compras/pedidos/nuevo`** | **Se quedó igual** | — | — | Hereda `pb-24` en móvil; sin cambios en asistente. |
| **`/compras/en-camino`** | **Se ajustó** (+ muestra 87f.2) | `0 → 0` (vacío) | `0 → 0` (vacío) | Textos más cortos, `gap-3` y tarjetas `p-3.5 gap-2.5` (`PantallaEnRuta.tsx`, `TarjetaEnRuta.tsx`). Seguimiento de llamadas en `/muestra-panel`. |
| **`/compras/recibir`** | **Se quedó igual** | — | — | Hereda `pb-24` en móvil; sin cambios de lógica. |
| **`/compras/que-comprar`** | **Se ajustó** | `1/2 → 1/2` (con cabecera compacta) | `0/2 → 1/2` | Frases más cortas, tarjetas `p-3 gap-2` y rótulos breves (`PantallaRecomendacion.tsx`, `TarjetaRecomendacion.tsx`). |
| **`/compras/proveedores`** | **Se quedó igual** | `2/2 → 2/2` | — | Ya compactada en tabla densa en ronda 15. |
| **`/compras/por-pagar/[id]`** | **Se ajustó** | — | — | `CifraTabla` y padding compacto en `ListasCuentaProveedor.tsx`. |
| **`/compras/facturas`** | **Se ajustó** | `7/10 → 7/10` (`10/10` en `1600×900`) | `1/10 → 3/10` | `CifraTabla` en `FilaFactura.tsx` y `ListaAnuladas.tsx`, miga `Proveedores` en `ResumenCompras.tsx` y cabecera compacta en móvil. |
| **`/compras/por-pagar`** | **Se ajustó** | `1/1 → 1/1` | `1/1 → 1/1` | `CifraTabla` en `ListaPorPagar.tsx`, miga `Proveedores` y frase más corta en `PantallaPorPagar.tsx`. |
| **`/productos` y `[id]`** | **Se quedó igual** | `7/8 → 7/8` | `2/8` | Ya rediseñada en ronda 13; `scrollX=false`. |
| **`/inventario`** | **Se ajustó** | `5/8 → 5/8` | `0/8 → 0/8` | `CifraTabla` en `Costo u.`, `Precio u.` y `Valor` (`PropuestaExistenciasMatriz.tsx`). |
| **`/inventario/movimientos`** | **Se quedó igual** | Densa y limpia | — | Ya compacta y ordenada. |
| **`/inventario/inicial`** | **Se quedó igual** | — | — | Sin cambios de lógica. |
| **`/inventario/lotes-pendientes`** | **Se ajustó** | `17` lotes compactos | — | `gap-3.5` y subtítulo corto (`LotesPendientes.tsx`). |
| **`/productos/categorias`** | **Se quedó igual** | Limpia (`11` cat.) | — | Ya compacta. |
| **`/productos/etiquetas`** | **Se quedó igual** | Cola vacía limpia | — | Lista de presentaciones sin texto de más. |
| **`/caja`** | **Se ajustó** (fix móvil) | `2/2 → 2/2` | `0/2 → 2/2` (sin solape) | Corregido traslape `V-000029` / `2:16 p. m.` en `375×812` y agregada `CifraTabla` en PC (`ListaVentasTurno.tsx`). |
| **`/caja/cuentas`** | **Se ajustó** | `7/7 → 7/7` | `2/7 → 4/7` | `CifraTabla` con signo en `ListaMovimientos.tsx`, íconos `size-9`, menor aire y textos breves (`ListaCuentas.tsx`, `TarjetaCuenta.tsx`). |
| **`/reportes-erp`** | **Se ajustó** | `4/4` KPIs + gráfica | `4/4` KPIs + gráfica | `CifraTabla` en `LibroCompras.tsx`, `ProductosVendidos.tsx` y `PagosYSaldos.tsx`. |
| **`/miembros`** | **Se ajustó** | `3/3 → 3/3` | `2/3` | Sin cuadro decorativo `size-11`, menor padding y frase más corta (`PantallaMiembros.tsx`, `TarjetaMiembro.tsx`). |

---

### 3. Muestra temporal `/muestra-panel/` (Puntos 87c, 87f.2 y 87f.3)

Bloqueada en producción con `notFound()` y comentario `// TEMPORAL: la borra Claude al revisar la decimosexta ronda`.
- **Contrato puro:** `src/lib/panelGadgets.ts` (`GADGETS_PANEL` con cada campo marcado **`existe`** o **`falta`**).
- **Pestaña 1 — Panel nuevo por gadgets (`87c`):** columna izquierda angosta en PC (`ColumnaHoyMuestra.tsx`: tareas de hoy, recordatorios interactivos y mini calendario semanal), 4 tarjetas KPI con sparkline SVG (`TarjetasCifrasPanel.tsx`, ajustadas para que `Q1,234,567.89` se lea completo a `1280×800`), gráfica de ventas + dona por categoría (`GraficasPanelMuestra.tsx`), tablas compactas con `CifraTabla` + estados **vacío** y **error** (`TablasPanelMuestra.tsx`), selector de fechas y modo **«Ajustar panel»** (ocultar/mostrar y subir/bajar con teclado).
- **Pestaña 2 — En ruta seguimiento (`87f.2`):** `MuestraEnRutaSeguimiento.tsx` con fecha esperada, resumen de productos, `CifraTabla`, botón **`Llamar` (`tel:`)** y cambio local de estado (`Sin revisar`, `Ya llamé`, `Viene bien`, `Con problema`).
- **Pestaña 3 — Compra rápida en 1 pantalla (`87f.3`):** `MuestraCompraRapida.tsx` (`Proveedor → Productos → Cuánto pagaste hoy → Guardar`, con comprobante/ubicación/lotes plegados y análisis de qué pasos sobran del asistente actual).

---

### 4. Textos quitados / acortados (antes → después)

| Archivo | Antes | Después |
| :--- | :--- | :--- |
| `PantallaClientes.tsx` | `"Clientes"` / `"Directorio de clientes, cuentas por cobrar y abonos."` | `"Clientes y fiado"` / `"Saldos por cobrar y abonos."` |
| `PantallaCuentaCliente.tsx` | Miga `"Clientes"` | Miga `"Clientes y fiado"` |
| `ResumenCompras.tsx` / `PantallaPorPagar.tsx` | Miga `"Compras"` / `"A quién le debés y cuándo vence cada factura."` | Miga `"Proveedores"` / `"Deuda por proveedor y vencimientos."` |
| `PantallaEnRuta.tsx` | `"Pedidos y compras directas en tránsito hacia tienda o bodega."` | `"Pedidos y compras en tránsito."` |
| `PantallaRecomendacion.tsx` | `"Sugerencias calculadas con la existencia por ubicación, las ventas de los últimos 30 días, los mínimos y lo que viene en ruta."` | `"Sugerencias según existencias, ventas y pedidos en ruta."` |
| `ListaCuentas.tsx` / `ListaMovimientos.tsx` | `"Saldo consolidado en cuentas"` / explicación larga de movimientos en estado vacío | `"Saldo total"` / `"Todavía no hay movimientos."` |
| `TarjetaCuenta.tsx` | `"Está en negativo: registrá el movimiento que falta (saldo al empezar, aporte, traslado…)"` | `"Saldo negativo: registrá el movimiento faltante."` |
| `PantallaMiembros.tsx` / `PantallaPendientes.tsx` / `LotesPendientes.tsx` | Explicaciones de 2 líneas | Frases directas de 4–6 palabras |

---

### 5. Prueba de estrés y verificación técnica

- `npm run lint`: **`✔ No ESLint warnings or errors`** (código `0`).
- `npx tsc --noEmit`: **código `0`** (sin errores).
- **Prueba de estrés en vivo:** `scrollX === false` en `375`, `768`, `1280` y `1600`, claro y oscuro, en `/compras/facturas`, `/clientes`, `/muestra-panel`, `/caja`, `/vender`, `/inventario`, `/caja/cuentas`, `/reportes-erp`, `/miembros`, `/pendientes`, `/compras/en-camino`, `/compras/que-comprar` y `/compras/directa`. Sin errores de consola ni respuestas HTTP `4xx/5xx`.
- **Capturas reales en `docs/capturas/ronda16/` (`51` archivos PNG):** pares `-antes-`/`-despues-` en `1280` y `375`, `hoja-mas-375.png`, `caja-despues-375.png`, `vender-despues-375.png`, `directa-despues-375.png` y todas las pestañas de `muestra-panel`.

---

### Pendientes para Claude

1. **Borrar `src/app/(erp)/muestra-panel/`** al revisar la decimosexta ronda (ya lleva `notFound()` en producción).
2. **Panel real (`lib/panelGadgets.ts`):**
   - Guardar preferencia por usuario (qué gadgets ve y en qué orden).
   - Traer datos faltantes: dinero disponible por cuenta y caja abierta, lo recibido hoy, total deuda acumulada a proveedores, ventas por categoría (dona), serie sparkline por hora y filtro de fechas en `today_panel`.
3. **En ruta (`87f.2`):** agregar teléfono del proveedor en `CompraEnRuta` y columna/tabla para persistir el estado de seguimiento (`sin_llamar | ya_llame | viene_bien | con_problema`).
4. **Barra lateral (`BarraErp.tsx`):** pasar los contadores reales (`Por pagar`, `En ruta`, `Pendientes`) vía prop `contadores={{ [RUTA_POR_PAGAR]: n, ... }}`.
5. **Constante de barra móvil (`87b`):** si se desea configurar por negocio/rol cuáles 4 botones van en la píldora flotante, mover la constante de `NavInferiorErp.tsx` a `lib/`.
6. **Pulido menor en `/muestra-panel` a `1280×800`:** las líneas chicas de comparación junto a la mini-gráfica en `TarjetasCifrasPanel` (`+9 % v...`) y el margen derecho de los montos de `Ventas por categoría` pueden refinarse si se adopta ese layout en el Panel real.
7. **Migas de pan de `ResumenCompras.tsx` / `PantallaPorPagar.tsx`:** el texto ya dice `Proveedores`, pero `href` sigue apuntando a `RUTA_COMPRAS` (respetando la regla de solo cambiar texto); si se prefiere, apuntarlo a `RUTA_PROVEEDORES`.

### No lo vi en pantalla

- **Pedidos en ruta reales en `/compras/en-camino`:** la BD sigue sin pedidos abiertos en tránsito (`0`); las tarjetas con datos y el tablero de seguimiento se validaron en `/muestra-panel`.
- **Tarjetas reales con datos en `/pendientes`:** la BD está vacía (`0` autorizaciones esperando).
- **Mutaciones reales (Guardar, Cobrar, Pagar, Anular):** prohibidas por la regla de cero mutaciones de la ronda.


---

## 24. Decimoséptima ronda (Aty)

**Fecha:** 2026-12-23  
**Negocio / sesión al probar:** `Deposito Kandy · Abarrotería` (`http://localhost:3000`, `Dueño`, datos reales del SQL 46).  
**Cero mutaciones:** no se guardó, cobró, pagó ni anuló ningún registro real. **Sin `git commit`**.

---

### 1. Qué se hizo y archivos (`13` archivos, todos `<= 152` líneas)

Construido el **Panel real de 6 bloques** siguiendo `docs/PANEL_INVESTIGACION.md` §5 y los tipos reales de `src/lib/panelBloques.ts` (no se tocó `panelBloques.ts`, `panelHoy.ts`, `hooks/`, `services/`, `app/(erp)/panel/page.tsx` ni `supabase/`):

- **Helpers puros (`src/lib/panelGadgets.ts`, `102` L):** eliminados `GADGETS_PANEL` y los rótulos `existe`/`falta`. Agregados `NOMBRE_BLOQUE`, `normalizarPreferencia`, `moverBloque`, `alternarOculto` y `comparacionEnPalabras` (ej. `«Q600.00 más que ayer a esta hora»` con `%` solo de apoyo).
- **Componentes puros del Panel (`src/components/erp/panel/`):**
  - `MarcoBloquePanel.tsx` (nuevo, `84` L): cabecera común con enlace único `Ver todo ›` y botones accesibles de modo `Ajustar` (`Subir …`, `Bajar …`, `Ocultar …`).
  - `CifrasPanel.tsx` (nuevo, `116` L): 1 a 4 tarjetas según permiso (`Ventas de hoy` destacada, `Dinero disponible`, `Recibido hoy`, `Por pagar` con pagos de la semana). En `< md` va en franja horizontal deslizable; sin mini-gráficas ni `%` sin base.
  - `TareasDeHoy.tsx` (actualizado, `71` L): título `Lo de hoy`, textos en 2 líneas sin corte, vacío en 1 línea (`Todo al día.`).
  - `BloqueVentasMes.tsx` (nuevo, `45` L): título `Ventas de [mes]`, comparación en quetzales y `<BarrasDelMes />`.
  - `BloqueMasVendido.tsx` (nuevo, `48` L): título `Lo más vendido · hoy` (hasta 5), nombres completos en 2 líneas y `CifraTabla`.
  - `BloqueRecibidoHoy.tsx` (nuevo, `46` L): título `Recibido hoy` (hasta 5 entregas), proveedor completo en 2 líneas y `CifraTabla`.
  - `BloqueDineroPanel.tsx` (nuevo, `65` L): **`Caja 1 · turno abierto · Q1,401.20 en efectivo`** en renglón separado arriba; debajo las cuentas y su saldo en el libro con `CifraTabla` (nunca se suman ni se mezclan).
  - `EstadoPanel.tsx` (nuevo, `41` L): esqueleto con la misma forma (4 cifras + 2 columnas) y error con `Reintentar`.
- **`src/components/erp/PanelInicio.tsx` (`152` L):** cabecera de 1 línea (`Hoy · miércoles 23 de diciembre` + botón `Ajustar` / `Listo`), eliminada la cuadrícula `Ir a`, 2 columnas iguales en PC (sin `max-w-*` + `mx-auto` ni 3 columnas), ocultos mostrados solo en modo `Ajustar`, y prop opcional `onCambiarPreferencia?: (p: PreferenciaPanel) => void` lista para conectar en `app/(erp)/panel/page.tsx`.
- **Muestra temporal `/muestra-panel/`:** `datosMuestraPanel.ts` (`93` L), `VistaMuestraPanel.tsx` (`84` L) y `page.tsx` (`22` L, `notFound()` en producción, `// TEMPORAL: la borra Claude al revisar la decimoséptima ronda`). Renderiza el `PanelInicio` real con selector de rol (**Dueño**, **Cajero**, **Bodega**) y estado (**Con datos**, **Sin ventas hoy**, **Sin tareas**, **Cargando**, **Error**), montos de 7 cifras, 5 nombres largos y 5 entregas; eliminados rótulos técnicos y números de punto.
- **Archivos obsoletos borrados (`6`):** `ColumnaHoyMuestra.tsx`, `GraficasPanelMuestra.tsx`, `TablasPanelMuestra.tsx`, `TarjetasCifrasPanel.tsx`, `ResumenDeHoy.tsx` y `VentasDeHoy.tsx`.

---

### 2. Medidas del punto 92 (`/panel`, antes → después)

| Medida | Antes | Después |
| :--- | :--- | :--- |
| **Celular `375×812` — posición de la 1.ª cifra (`Ventas de hoy`)** | `top = 542.3 px` (debajo de 4 tareas) | **`top = 130 px` (`scrollNeeded = 0 px`)** |
| **PC `1280×800` — bloques visibles sin desplazarse** | `3` secciones (`Ir a` cortado en `y = 800`) | **`5` de `6` bloques al 100 %** + encabezado y parte del 6.º (`Dinero disponible`, `y = 611..849`, solo `49 px` de scroll) |
| **Alineación `CifraTabla` en `Dinero disponible`** | — | `Q` alineada en `x = 611`, montos en `right = 723` (`Q83,117.64`, `Q2,911.20`, `Q86,028.84`) |
| **Rótulos técnicos en pantalla** | Presentes en muestra | **`0` coincidencias** |
| **`scrollX` (`375`, `768`, `1280`, `1600`, claro y oscuro)** | — | **`false` en todos** |

**Datos reales verificados en `/panel` (SQL 46):**
- `Dinero disponible`: `Q86,028.84` (`Caja 1 · turno abierto · Q1,401.20 en efectivo` separado de `Bryan Nery Cutz Cale Q83,117.64` y `Cajón Q2,911.20`).
- `Recibido hoy`: `Q0.00` (`Hoy no ha llegado mercadería.`).
- `Por pagar`: `Q5,299.97` (`Q5,299.97 esta semana`).

**Verificación en `/muestra-panel`:**
- **Dueño:** 7 cifras (`Q1,234,567.89`, `Q1,286,028.84`, `Q1,252,788.36`, `Q2,450,890.50`), 5 productos con nombres largos en 2 líneas y 5 entregas.
- **Cajero:** sin Ventas, Dinero ni Recibido; solo `Lo de hoy`.
- **Bodega:** sin Ventas ni Dinero; `Recibido hoy` con 5 entregas y `Lo de hoy`.
- **Estados:** `Sin ventas hoy`, `Sin tareas` (`Todo al día.`), `Cargando` (8 esqueletos) y `Error` (con `Reintentar`).
- **Teclado y modo `Ajustar`:** `Tab` con foco visible en `Ajustar`, tarjetas y botones `Subir`/`Bajar`/`Ocultar`; ocultar `Lo más vendido hoy` → `Ocultos: Lo más vendido hoy` → mover `Lo de hoy` → restaurar → `Listo`.

---

### 3. Textos del Panel (antes → después)

| Zona | Antes | Después |
| :--- | :--- | :--- |
| Cabecera | 3 líneas (`Hoy, miércoles…` / `Deposito Kandy` / `Abarrotería · NIT… · Tu rol: Dueño`) | 1 línea (`Hoy · miércoles 23 de diciembre`) + `Ajustar` |
| Cuadrícula de módulos | `Ir a` (9 tarjetas) | **Eliminada** (ya vive en el menú y en `Más`) |
| Comparaciones | `Ayer a esta hora: sin ventas para comparar` / `%` sin contexto | `Sin ventas en ayer a esta hora para comparar` o `Q… más/menos que ayer a esta hora` (`+… %`) |
| Títulos de bloques | `Qué hay que hacer hoy`, `Vendido hoy`, `El mes hasta hoy`, `Lo más vendido hoy` | `Lo de hoy`, `Ventas de hoy`, `Ventas de diciembre`, `Lo más vendido · hoy`, `Recibido hoy`, `Dinero disponible` |
| Vacío de tareas | `Todo al día. No hay nada pendiente por ahora.` | `Todo al día.` |

---

### 4. Comprobaciones técnicas y capturas (`docs/capturas/ronda17/`, `12` PNG)

- `npm run lint`: **`✔ No ESLint warnings or errors`** (código `0`).
- `npx tsc --noEmit`: **código `0`**.
- **Capturas:** `panel-antes-1280.png`, `panel-antes-375.png`, `panel-despues-1280.png`, `panel-despues-1280-oscuro.png`, `panel-despues-375.png`, `panel-despues-1600.png`, `panel-ajustar-1280.png`, `muestra-dueno-1280.png`, `muestra-dueno-375.png`, `muestra-cajero-1280.png`, `muestra-bodega-1280.png`, `muestra-error-1280.png`.

---

### Pendientes para Claude

1. **Conectar `onCambiarPreferencia` en `src/app/(erp)/panel/page.tsx`** usando `useGuardarPreferenciaPanel` para guardar por persona y empresa el orden y bloques ocultos del Panel.
2. **Borrar `src/app/(erp)/muestra-panel/`** (y los tipos de seguimiento temporal al final de `src/lib/panelGadgets.ts` si ya no se usan) tras revisar la decimoséptima ronda.
3. *(Menor, opcional)* En `comparacionEnPalabras`: cuando `base <= 0`, la frase dice `"Sin ventas en ayer a esta hora para comparar"`; si preferís más natural, `"Sin ventas ayer a esta hora para comparar"` (quitar la preposición `en` cuando `contra` empieza por `ayer`).

### No lo vi en pantalla

- **Persistencia real de `Ajustar` tras recargar `/panel`:** `onCambiarPreferencia` aún no está conectado en `app/(erp)/panel/page.tsx` (tarea de Claude).
- **Guardado real en Supabase:** prohibido por la regla de cero mutaciones.

---

## 25. Decimoctava ronda (Aty)

**Fecha:** 2026-12-23  
**Negocio / sesión al probar:** `Deposito Kandy · Abarrotería` (`http://localhost:3000`, `Kilmer Cutz · Dueño`).  
**Cero mutaciones:** no se guardó ninguna compra, pedido ni recepción real; todas las salidas se hicieron con `Cancelar` → `Sí, salir`. **Sin `git commit`**.

---

### 1. Qué se hizo y archivos (`10` archivos, todos `<= 140` líneas)

Integrado el bloque **«Se te está acabando»** dentro del paso **Productos** y el aviso opcional de agotados en **Revisar**, únicamente en **Nueva compra** (`/compras/directa`) y **Nuevo pedido** (`/compras/pedidos/nuevo`). No se tocó `src/hooks/`, `src/services/`, `src/lib/`, `supabase/`, `/compras/recibir`, `/compras/que-comprar` ni `/muestra-panel`:

- **Componentes nuevos (`src/components/erp/compras/sugerencias/`):**
  - `FilaSugerenciaProveedor.tsx` (`101` L): nombre completo sin truncar (`break-words`), agotados destacados en dorado (`border-l-2 border-gold bg-gold-soft/40` + pill `Agotado`, nunca rojo), línea gris de estado (`Queda 1, el mínimo es …` / `Quedan N · alcanza D días`), cantidad sugerida en su presentación, costo con `CifraTabla` y botón `Agregar` (`>= 44 px` en móvil/tablet).
  - `SugerenciasProveedor.tsx` (`137` L): título `Se te está acabando · de [Proveedor]` con botón `Agregar todo`, plegable y recuerda la decisión del usuario, muestra hasta `5` filas con botón `Ver N más` / `Ver menos`, y en celular (`< 768 px`) con más de `3` productos arranca plegado (`Se te está acabando · N productos ›`) para no tapar el buscador. En error o con `0` sugerencias no pinta nada ni frena el flujo.
  - `AvisoAgotadosRevisar.tsx` (`45` L): línea gris discreta en «Revisar» cuando quedan productos agotados de ese proveedor sin agregar (`Quedó 1 agotado sin pedir · Agregar` / `Quedaron N agotados sin pedir · Agregar`). Nunca bloquea guardar.
- **Integración (props opcionales; «Recibir mercadería» no recibe `sugerencias`):**
  - `src/components/erp/compras/recepcion/PasosFinRecepcion.tsx` (`131` L): extrajo `ListaLineas` y ubicó `<SugerenciasProveedor />` arriba del buscador.
  - `src/components/erp/compras/recepcion/RevisarRecepcion.tsx` (`103` L): `<AvisoAgotadosRevisar />` debajo de `<Total />`.
  - `src/components/erp/compras/recepcion/AsistenteRecepcion.tsx` (`103` L): reenvía `sugerencias`, `proveedorNombre` y `proveedorClave`.
  - `src/components/erp/compras/pedidos/PasosPedido.tsx` (`114` L): `<AvisoAgotadosRevisar />` debajo de `<Total />`.
  - `src/components/erp/compras/pedidos/AsistentePedido.tsx` (`95` L): reenvía `sugerencias`, `proveedorNombre` y `proveedorClave`.
  - `src/app/(erp)/compras/directa/page.tsx` (`104` L) y `src/app/(erp)/compras/pedidos/nuevo/page.tsx` (`73` L): **solo** llaman `useSugerenciasProveedor(companyId, forma.proveedorId, inventario.data, forma)` y pasan el resultado por props.
- **Pulido tras revisar capturas en `375×812`:** en `SugerenciasProveedor.tsx` y `FilaSugerenciaProveedor.tsx` se ajustó la cabecera a `flex-col gap-2 sm:flex-row sm:items-center sm:justify-between` y los botones `Agregar todo` / `Agregar` a `w-full justify-center sm:w-auto` para que en celular el título tenga todo el ancho en lugar de envolverse en 4 líneas junto al botón.

---

### 2. Casos del punto 96 y qué se vio

Datos reales en `/compras/que-comprar` (`8` productos por comprar, `Q1,522.90`, `2` agotados):
- **`Distribuidora Prueba`:** `4` productos (`0` agotados, todos bajo el mínimo: `PRUEBA Galleta Chiky`, `GALLETA MARIA`, `TRIDENT`, `COCA JUMBO 2.5 LT`, subtotal `Q1,377.60`).
- **`Señorial`:** `2` productos (`0` agotados: `Bom Bom Colombina`, `Golosina Señorial Q1`, subtotal `Q145.30`).
- **`Sin proveedor anterior asignado`:** `2` agotados (`Galleta Wafer Rich Fresa`, `Golosiona para dar a Q1`, sin costo/proveedor).

| Caso | Resultado |
| :--- | :--- |
| **Nueva compra `1280×800` (claro, `Distribuidora Prueba`)** | Correcto. Título `Se te está acabando · de Distribuidora Prueba`, `+ Agregar todo`, nombres completos sin `…`, estado en gris, presentación (`1 caja 24`, `1 caja`, `2 fardos`), `CifraTabla` alineada (`Q` fija a la izquierda, cifras a la derecha: `45.60`, `56.00`, `1,100.00`, `88.00`). `scrollX === false`. |
| **Modo oscuro `1280×800`** | Correcto tras esperar ~950 ms (`html.classList.contains('dark') === true`). Contraste legible en textos, botones y `CifraTabla`. |
| **Plegar y desplegar** | Al hacer clic en el título se pliega a `Se te está acabando · 4 productos` (`aria-expanded="false"`) y vuelve a desplegarse (`aria-expanded="true"`). |
| **Teclado (`Tab`)** | Foco violeta (`focus-visible:ring-primary`) claramente visible al recorrer el botón de plegar, `+ Agregar todo` y `+ Agregar`. |
| **`Agregar` y `Agregar todo` + editar cantidad** | Al pulsar `Agregar` en `PRUEBA Galleta Chiky`, desaparece del bloque (quedan `3`) y baja a la lista (`Q45.60`). Al pulsar `Agregar todo`, se suman los `3` restantes (`4` en total, `Q1,468.80`), se editó la cantidad a `3` (`Q136.80`) y el bloque desapareció al vaciarse. |
| **Cambio de proveedor** | Al volver a Paso 1, cambiar a `Señorial` y regresar a Productos, `PRUEBA Galleta Chiky` permaneció en la lista y el bloque pasó a `Se te está acabando · de Señorial` (`2` productos). |
| **Responsive `768×1024`, `1600×900` y `375×812`** | `scrollX === false` en `768` y `1600`. En `375×812` arrancó **plegado** (`Se te está acabando · 4 productos ›`) sin tapar el buscador; al abrirlo se detectó que la cabecera se estrechaba en 4 líneas junto a `Agregar todo` (ya corregido en código). Detalle menor: `scrollWidth` reportó `375.2 px` frente a `375 px` (subpíxel de `0.2 px`). |
| **Nuevo pedido (`1280×800` y `375×812`)** | Mismo comportamiento limpio: `4` sugerencias en `1280` (`scrollX === false`) y plegado inicial en `375` con buscador visible debajo. |
| **Llegar desde `/compras/que-comprar`** | Quitando `COCA JUMBO 2.5 LT` de `Distribuidora Prueba` y pulsando `Armar pedido`, los `3` productos elegidos llegaron precargados en la lista inferior (`Q1,201.60`) y «Se te está acabando» mostró **únicamente** `COCA JUMBO 2.5 LT` (`2 fardos`, `Q88.00`), sin duplicados. |
| **Recibir mercadería (`/compras/recibir`)** | Confirmado que el bloque **no** aparece. |
| **Proveedor con `0` sugerencias** | En una corrida previa (antes de agregar datos de prueba en la BD), tanto `Distribuidora Prueba` como `Señorial` tenían `0` sugerencias y se confirmó que el bloque no aparecía ni en Nueva compra ni en Nuevo pedido. |
| **Consola y red** | Sin errores de consola ni respuestas HTTP `4xx/5xx` de negocio (solo `net::ERR_ABORTED` en prefetches `_rsc` al cancelar/navegar). |

---

### 3. Comprobaciones técnicas y capturas (`docs/capturas/ronda18/`, `10` PNG)

- `npm run lint`: **`✔ No ESLint warnings or errors`** (código `0`, también tras el pulido móvil).
- `npx tsc --noEmit`: **código `0`** (también tras el pulido móvil).
- **Capturas verificadas:** `nueva-compra-1280.png`, `nueva-compra-oscuro-1280.png`, `nueva-compra-375-plegado.png`, `nueva-compra-375-abierto.png`, `nuevo-pedido-1280.png`, `nuevo-pedido-revisar-1280.png`, `nuevo-pedido-375.png`, `revisar-nueva-compra-1280.png`, `teclado-focus-agregar-todo-1280.png`, `teclado-focus-agregar-1280.png`.

---

### Pendientes para Claude

1. **Orden del buscador frente a «Se te está acabando» (reportado por el dueño):** el dueño vio que el buscador quedaba «en medio» entre las sugerencias y las líneas ya agregadas. Aty lo movió arriba del bloque de sugerencias en `PasosFinRecepcion.tsx` y rotuló la lista inferior (`En tu pedido` / `En esta compra`). Confirmar en revisión si queda así definitivamente.
2. **Productos sin proveedor ni costo llegados desde `/compras/que-comprar` (`Q0.00`):** en la captura del dueño, al abrir un pedido con `Galleta Wafer Rich Fresa` y `Golosiona para dar a Q1` (sin proveedor previo) y luego elegir `Señorial`, ambos quedan en la lista inferior sin costo mientras arriba aparecen sugerencias de `Señorial`. Evaluar si al venir sin proveedor o al cambiar proveedor conviene un aviso/flujo distinto o permitir asignar proveedor preferido al producto.
3. **Aviso de costo sospechosamente bajo en presentaciones grandes sin compras previas (`lib/recepcion.ts` → `avisosRecepcion`):** en `Golosiona para dar a Q1` (`Caja (432)` vendida en `Q335.80` / `Q1.00` c/u), escribir `Q8.75` (`= Q0.02 por unidad`, típico error de poner costo de unidad/docena en vez de caja) no dispara alerta porque `avisosRecepcion` solo avisa si `costo >= precio` o si hay compra previa (`antes > 0`). Evaluar agregar una alerta suave cuando `costo` sea muy bajo frente al precio de venta (ej. `< 10 %` del precio) en presentaciones con `factor > 1`.
4. **Desborde subpíxel en `375×812` (`0.2 px`):** `document.documentElement.scrollWidth` marcó `375.2 px` frente a `375 px` tanto en Nueva compra como en Nuevo pedido (no produce recorte visual, viene del marco general de la página).
5. **Capturas extra si se cargan más datos:** con un proveedor que tenga `>= 6` sugerencias y al menos `1` agotado, validar visualmente `Ver N más`, el resaltado dorado y la línea `Quedaron N agotados sin pedir · Agregar`.

### Correcciones visuales aplicadas tras revisión en vivo del dueño (23-dic)

- **`PasosFinRecepcion.tsx`:** buscador (`<BuscadorProducto />` + `Producto nuevo`) movido **arriba** de `<SugerenciasProveedor />` para que no quede en medio; rótulo `En tu pedido` / `En esta compra` sobre la lista agregada cuando hay sugerencias visibles; aviso `· falta costo en N` en dorado dentro de `Total` cuando hay líneas sin costo.
- **`TicketRecepcion.tsx`:** en pedidos ahora dice **`son`** en lugar de `entran` (`3 cajas · son 48 bolsas`); cuando una línea cerrada no tiene costo, muestra píldora dorada **`Falta costo`** y borde `ring-gold/70` en vez de `Q0.00`.
- **`FilaRecepcion.tsx`:** `= Q… por unidad` se movió a la misma fila horizontal que `Extras` (`Agregar bonificación` / lote) para que no quede flotando a la derecha debajo de la `×`.
- **`FilaSugerenciaProveedor.tsx`:** contenedor de `CostoSugerido` ajustado de `w-24` (`min-w-[5rem]`) a `w-[5.25rem]` (`min-w-[4.75rem]`) para acercar la `Q` al monto manteniendo la alineación vertical.

### No lo vi en pantalla

- **Resaltado dorado (`Agotado`) y línea gris en «Revisar» (`Quedaron N agotados sin pedir · Agregar`):** ninguno de los 2 proveedores activos tiene productos agotados en la BD actual (los 2 agotados pertenecen a `Sin proveedor anterior asignado`).
- **Botón `Ver N más` / `Ver menos`:** el proveedor con más sugerencias (`Distribuidora Prueba`) tiene `4` productos (`<= 5`).
- **Recaptura tras el pulido móvil en `375×812` (`nueva-compra-375-abierto.png`):** al recargar para verificar el cambio CSS (`flex-col` + botones `w-full sm:w-auto`), la sesión del navegador expiró y redirigió a `/login`. La captura guardada `nueva-compra-375-abierto.png` refleja el estado previo al pulido.
- **Guardado real en Supabase:** prohibido por la regla de cero mutaciones.

---

## 26. Decimonovena ronda (Aty)

**Fecha:** 2026-12-24  
**Negocio / sesión al probar:** `Deposito Kandy · Abarrotería` (`http://localhost:3000`, `Kilmer Cutz · Dueño`).  
**Base usada:** punto 98 de Claude (`lib/pasosCompra.ts`, `hooks/useRecepcion.ts`, `hooks/usePedidoNuevo.ts`, `hooks/useRecibirYPagar.ts`, `hooks/useCompartirTicket.ts`, `lib/imagenSvg.ts`, commit `65dba3e`).  
**Cero mutaciones:** no se guardó ninguna compra, pedido ni recepción real; se salió siempre con `Cancelar` → `Sí, salir`. **Sin `git commit`**.

---

### 1. Qué se hizo y archivos (`20` archivos, todos `<= 182` líneas)

No se tocó `src/hooks/`, `src/services/`, `src/lib/` existentes, `supabase/`, `src/styles/tokens.ts`, `src/styles/globals.css` ni `/muestra-panel`.

- **Punto 102 — Ticket del pedido en SVG puro y `HojaMandarPedido`:**
  - `src/components/erp/compras/pedidos/datosTicketPedido.ts` (nuevo, `110` L): arma líneas pendientes, bonificaciones, fecha, día esperado, total opcional con/sin IVA y envuelve nombres largos para 80 mm.
  - `src/components/erp/compras/pedidos/TicketPedido.tsx` (nuevo, `182` L): SVG puro (`forwardRef`, `viewBox` dinámico ancho `384`), cero clases Tailwind internas, colores desde `marca` (`styles/tokens.ts`) + `white`, fuente `Outfit, Arial, sans-serif`, siempre papel claro y pie discreto `Hecho con EVI`.
  - `src/components/erp/compras/pedidos/HojaMandarPedido.tsx` (actualizado, `135` L): interruptor `Con precios` (apagado por defecto), vista previa del ticket, `useCompartirTicket`, avisos de compartido/descargado y botones **`Mandar ticket`** (ancho completo arriba), **`Copiar`** y **`Abrir WhatsApp`** (en 2 columnas debajo, sin scroll horizontal).
- **Punto 99 — Flujo unificado «Comprar» (2 pasos: Armar → Confirmar):**
  - `src/components/erp/compras/comprar/ElegirTipoCompra.tsx` (nuevo, `79` L): dos tarjetas grandes (`Ya lo tengo` / `Va en camino`).
  - `src/components/erp/compras/comprar/SelectorProveedorRapido.tsx` (nuevo, `131` L): chips con los 4 proveedores más usados (franja deslizable en `375 px`) + `Otro proveedor` con buscador y botón `Nuevo`.
  - `src/components/erp/compras/comprar/BarraResumenFija.tsx` (nuevo, `48` L): barra inferior `sticky bottom-20 lg:bottom-4` (despeja la píldora móvil) con conteo, total y `Seguir`.
  - `src/components/erp/compras/comprar/PasoArmarCompra.tsx` (nuevo, `134` L): proveedor, buscador, «Se te está acabando», lista de líneas y barra fija.
  - `src/components/erp/compras/comprar/RenglonConfirmar.tsx` (nuevo, `50` L) y `EditorPagoConfirmar.tsx` (nuevo, `120` L): renglones tocables con editores inline (`fecha`, `ubicación`, `pago`, `documento`).
  - `src/components/erp/compras/comprar/PasoConfirmarCompra.tsx` (nuevo, `172` L): resumen compacto en 1 pantalla móvil con lista plegada (`N productos · ver`), `AvisoAgotadosRevisar`, confirmación de costos en dorado y botón final contextual (`Guardar y pagar Q…` / `Guardar a crédito` / `Guardar pedido` / `Guardar recepción`).
  - `src/components/erp/compras/comprar/MarcoComprar.tsx` (nuevo, `71` L): cabecera ligera de 1 línea, indicador `1 · Armar → 2 · Confirmar` (oculto en «Llegó todo»), botón de cambio de modo y `CancelarConAviso`.
  - `src/app/(erp)/compras/directa/page.tsx` (actualizado, `172` L) y `src/app/(erp)/compras/pedidos/nuevo/page.tsx` (actualizado, `83` L): conectados a `PASOS_ARMAR_CONFIRMAR` y `PASOS_PEDIDO_CORTO`. Con `?proveedor` o `?productos` salta las tarjetas iniciales.
- **Punto 100 — En ruta y «Llegó todo» / «Llegó distinto»:**
  - `src/components/erp/compras/enRuta/TarjetaEnRuta.tsx` (`141` L), `PantallaEnRuta.tsx` (`110` L) y `src/app/(erp)/compras/en-camino/page.tsx` (`41` L): dos botones (`Llegó distinto` y `Llegó todo` principal en menta).
  - `src/app/(erp)/compras/recibir/page.tsx` (actualizado, `134` L): `?pedido=ID` usa `PASOS_LLEGO_TODO` (un paso: Confirmar con «¿Ya le pagaste?» vía `useRecibirYPagar`); `&distinto=1` usa `PASOS_ARMAR_CONFIRMAR`.
- **Punto 101 — Menú de Compras de 3 entradas y pestaña «Pedidos» en Resumen:**
  - `src/components/erp/gruposNavErp.ts` (`146` L): solo se cambió el grupo `compras` → `Comprar`, `En ruta`, `Resumen`.
  - `src/components/erp/compras/inicio/PanelCompras.tsx` (`93` L): botón principal `Comprar` y lista de accesos simplificada.
  - `src/app/(erp)/compras/page.tsx` (`96` L): pestañas `Entregas` | `Pedidos` (`?tab=pedidos` abre directo `CalendarioPedidos` con `HojaMandarPedido`, `HojaCerrarPedido` y `HojaProveedor`). Las rutas viejas (`/compras/pedidos`, `/compras/pedidos/nuevo`, `/compras/recibir`, `/compras/que-comprar`) siguen abriendo.

---

### 2. Tabla de toques de punta a punta (Punto 103)

Contados en pantalla sobre `Deposito Kandy` con 2 productos sugeridos (sin sabor obligatorio). *(El toque final de «Guardar» no se pulsó; se suma entre paréntesis).*

| Recorrido | Antes (pasos / pantallas) | Después (ronda 19) | Toques (hasta Confirmar / +Guardar) |
| :--- | :--- | :--- | :--- |
| **Compra en el momento (2 productos)** | 6 pasos (Tipo → Proveedor → Dónde → Productos → Documento y pago → Revisar) | 2 pasos (`Ya lo tengo` → Armar → Confirmar) | **5 toques** *(6 con Guardar)* |
| **Pedido al proveedor (2 productos)** | 5 pasos (Proveedor → Cuándo → Productos → Revisar → Mandar) | 2 pasos (`Va en camino` → Armar → Confirmar) | **5 toques** *(6 con Guardar)* |
| **Recibir pedido completo** | 7 pasos en 2 pantallas (En ruta → Dónde → Productos → Revisar → Registrar compra → Elegir entrega → Documento y pago) | 1 pantalla (`Llegó todo` → Confirmar con «¿Ya le pagaste?») | **1 toque** *(2 con Guardar y pagar)* |

*(Si un producto exige sabor, ej. `TRIDENT`, suma 1 toque adicional en Armar).*

---

### 3. Prueba de estrés y resultados (Punto 103)

- **Menú Compras y Resumen (`/compras`):** 3 entradas exactas (`Comprar`, `En ruta`, `Resumen`); pestañas `Entregas` y `Pedidos` verificadas (`Semana del 21 al 27 de diciembre` y pedido abierto `PE-000007`).
- **Comprar (`/compras/directa`):**
  - Tarjetas iniciales verificadas en `1280×800` y `375×812`.
  - En `Armar`: chips de proveedor (`Distribuidora Prueba`, `Señorial`, `Otro proveedor`), buscador arriba, sugerencias «Se te está acabando» (ya con el pulido móvil de ronda 18 limpio), cambio de proveedor manteniendo los 2 productos intactos, y barra fija `sticky bottom-20` claramente por encima de la píldora móvil en `375×812`.
  - Prueba de estrés «Va en camino» con los **8 productos únicos** disponibles en catálogo: todos cargaron en lista y barra inferior (`8 productos`) sin romperse.
  - En `Confirmar`: `Se guarda en Tienda`, `Pago de contado · Cajón`, `Documento: Factura`, lista plegada `2 productos · ver` (probada expandida y plegada), cambio a **A crédito** (botón pasa a `Guardar a crédito` y regresa a `Guardar y pagar Q…`). En `375×812` cabe completo en **1 sola pantalla** con la lista plegada.
  - **Modo oscuro (`1280×800`):** verificado tras esperar > 1 s (`html.classList.contains('dark') === true`). Buen contraste en cabecera, renglones tocables y total.
  - **Anchos `768×1024`, `1280×800`, `1600×900` y `375×812`:** `scrollX === false` en todos (solo redondeo subpíxel `375.2 px` en `375`).
- **En ruta (`/compras/en-camino`):** pedido real `PE-000007` (`Señorial`, atrasado 1 día, 4 productos, Q260.28) con botones **`Llegó distinto`** y **`Llegó todo`**:
  - `Llegó todo` → `/compras/recibir?pedido=…` abre directo **Confirmar** (`Recibir PE-000007 · Llegó todo`, `4 productos · ver`, `Revisé los costos (1) y están bien`, `Guardar y pagar Q291.51`).
  - `Llegó distinto` → `/compras/recibir?pedido=…&distinto=1` abre **Armar** precargado con los 4 productos (`Q291.51`).
- **Ticket del pedido (`HojaMandarPedido` con `PE-000007`):**
  - Interruptor **`Con precios`** arranca apagado (`false`); al encenderlo muestra precios por línea y `TOTAL ESTIMADO Q291.51` en papel blanco legible tanto en `1280×800` como en `375×812`.
  - **Corrección aplicada en vivo:** la fila de 3 botones provocaba un scroll horizontal dentro de `Hoja`; se cambió a `grid grid-cols-1 sm:grid-cols-2` (`Mandar ticket` en `sm:col-span-2`) y se verificó en captura y por medidas (`384.8 px <= 448 px`, sin scroll horizontal).
- **Rutas viejas:** `/compras/pedidos/nuevo`, `/compras/recibir` y `/compras/que-comprar` devuelven HTTP `200` y abren sin errores.
- **Consola / red:** cero errores de consola y cero respuestas HTTP `4xx/5xx` (solo `net::ERR_ABORTED` en prefetches `_rsc` al cancelar navegación).

---

### 4. Comprobaciones técnicas y capturas (`docs/capturas/ronda19/`, `15` PNG)

- `npm run lint`: **`✔ No ESLint warnings or errors`** (código `0`, también tras el ajuste de `HojaMandarPedido`).
- `npx tsc --noEmit`: **código `0`** (también tras el ajuste de `HojaMandarPedido`).
- **Capturas:** `menu-compras-1280.png`, `resumen-pedidos-1280.png`, `comprar-inicio-1280.png`, `comprar-inicio-375.png`, `comprar-armar-1280.png`, `comprar-armar-375.png`, `comprar-confirmar-1280.png`, `comprar-confirmar-375.png`, `comprar-confirmar-oscuro-1280.png`, `en-ruta-1280.png`, `en-ruta-llego-todo-1280.png`, `ticket-sin-precios-1280.png`, `ticket-con-precios-1280.png`, `ticket-botones-1280.png`, `ticket-375.png`.

---

### Pendientes para Claude

1. **Botón `Recibir` en pestaña `Pedidos` (`Para hoy`):** sigue en `/compras?tab=pedidos` apuntando al flujo de recibir general; evaluar si conviene unificarlo con «Llegó todo» / «Ya lo tengo» de la ronda 19.
2. **Alineación `BarraErp` en modo oscuro:** en `comprar-confirmar-oscuro-1280.png` se nota que el buscador `Buscar Ctrl K` y el botón `+` de la barra lateral se ven con fondo blanco (estilo global de la barra, fuera de `compras/`).
3. **Datos de prueba en Supabase (`pruebas/sugerencias_preparar.sql`):** sigue pendiente correr `sugerencias_deshacer.sql` cuando el dueño termine de probar.
4. **Limpieza opcional de `src/components/erp/compras/recepcion/AsistenteRecepcion.tsx` y `pedidos/AsistentePedido.tsx`:** ya no los usan las páginas principales, pero se conservaron sin borrar por seguridad.

### No lo vi en pantalla

- **Descarga o compartido nativo de `Mandar ticket` (`navigator.share` / PNG en Descargas):** no se pulsó en el sandbox automatizado para no disparar descargas ni menús nativos del sistema; se verificó el renderizado SVG y el interruptor `Con precios`.
- **Pedido de 15 productos exactos:** el catálogo real de `Deposito Kandy` tiene `8` productos únicos; se estresó `Armar` con los `8` cargados.
- **Proveedor a crédito configurado de fábrica:** los 2 proveedores actuales son `De contado`; la modalidad `A crédito` se validó cambiándola manualmente en `Confirmar` (`Guardar a crédito`).
- **Vista de Bodeguero (`puedePagar = false`):** no se cambió de cuenta; el código oculta `Pago` y `Documento` cuando `compra === null`.
- **Guardado real en Supabase:** prohibido por la regla de cero mutaciones.

---

## Celular y Safari de iPhone: tareas 1 a 5 (26-dic-2026, Claude, sin commit)

Encargo: `docs/CLAUDE_TAREAS_MOVIL.md`. Sin dependencias nuevas, sin tocar `.env*` ni `supabase/`.

| Tarea | Qué cambió | Archivos |
|---|---|---|
| 1. Zoom al tocar un campo | Todo campo mide 16 px o más hasta 1023 px (`text-base lg:text-sm`). Red de seguridad en CSS con `:where`, que no pesa más que las clases. El zoom con dos dedos sigue permitido. | `ui/Input`, `ui/CampoSelect`, `erp/inventario/CampoFila` (la usan inventario y recepción), `erp/SelectorCategoria`, `SelectorEmpresa`, `BuscadorConFiltro`, 6 de `vender/`, 4 de `caja/`, 5 de `compras/`, `combos/ElegirPresentaciones`, `etiquetas/ColaEtiquetas`, `productos/CodigosProducto`, `events/detalle/PanelTareas`, `finance/registro/{DetallesOpcionales,PasoDividir}`, `layout/MenuTema`, `globals.css` |
| 2. Teclado que se abre solo | `Input` y `CampoMonto` toman el foco solo si hay mouse; así quedan cubiertas todas las hojas sin tocarlas. `tieneMouse()` ya no falla en el servidor. | **nuevo** `hooks/useFocoConMouse.ts`, `lib/dispositivo.ts`, `ui/Input`, `ui/CampoMonto`, `BuscadorErp`, `PasosMovimiento`, `CamposLote`, `PasoNombreEvento`, `PasoNuevaCategoria`, `auth/EntrarConContrasena` |
| 3. Hojas y teclado | La hoja ocupa lo que queda libre sobre el teclado (`visualViewport` → `--vv-altura` y `--vv-top`), el fondo queda quieto y el campo activo sigue a la vista. «Cobrar» y «Dar a crédito» quedan pegados abajo. | **nuevo** `hooks/useFondoQuieto.ts`, `hooks/useVentana.ts`, `ui/{MarcoHoja,Hoja,PantallaPasoAPaso}`, `globals.css`, `MarcoErp` (solo `overscroll-contain`), `HojaCobro`, `HojaFiado`, `BuscadorErp`, `HojaMasErp`, `AsistenteMovimiento`, `MovementDetailSheet` |
| 4. Doble toque | `touch-action: manipulation` en botones, enlaces y `summary`. | `globals.css` |
| 5. Textos | «2 fardos» en vez de «2 fardo»; ayudas cortas que caben a 375 px. | `HojaProducto`, `BuscarClienteVenta`, `BuscadorSabores` |

**Decisión:** en la contraseña y el PIN de una cuenta ya elegida el foco se conserva también en el celular: es lo único que falta llenar.

**Visto en pantalla (Chrome, datos ficticios, 375×812 y 1280×660/800):** cobro en efectivo y mixto, producto de un sabor y de 16,
buscar cliente, marco paso a paso, hoja sobre hoja, portada y acceso. Teclado simulado reduciendo `visualViewport` a 420 px:
el campo y «Cobrar» quedan visibles. Oscuro: solo el cobro en PC.

**No visto:** las pantallas con sesión (`/vender`, `/caja`, `/clientes`, `/compras`, `/productos`, `/inventario`) y **nada en un iPhone real**.

**Por probar en un iPhone con Safari:**
1. Tocar cada buscador y cantidad de `/vender`: la página no se acerca.
2. Cobrar: el teclado no se abre solo; al tocar «¿Con cuánto paga?» se ven el campo y «Cobrar».
3. Deslizar dentro de la hoja y sobre el fondo oscuro: atrás no se mueve nada.
4. Cerrar el teclado y la hoja: la pantalla vuelve a su sitio, sin franja vacía.
5. Tocar rápido `+1`, `+5` y `+10`: suma sin acercar.
6. Girar el teléfono con una hoja abierta.

**Para Aty:** el nuevo relleno de `<main>` en `MarcoErp` (`pb-32 lg:pb-24`) no coincide con el alto calculado de
`PantallaVender` (`100dvh-9.5rem`, `lg:100dvh-4.5rem`): por las medidas, `/vender` se desplazaría unos 48 px en PC. No se tocó.
