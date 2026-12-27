# Errores en móvil (iOS Safari): zoom automático y desplazamiento de pantalla

> **Fecha:** 26 de diciembre de 2026
> **Fuente:** Grabación de pantalla `ScreenRecording_12-26-2026_16-49-26_1.mov`
> **Dispositivo / entorno:** iPhone · Safari sobre `https://evi-murex.vercel.app`
> **Alcance:** Flujo completo de venta (`/vender`) e impacto transversal en el resto de pantallas del ERP.
> **Estado:** Pendiente de corrección (este documento registra el diagnóstico antes de modificar código).

---

## 1. Resumen del problema

Al usar la aplicación desde iPhone en Safari, **toda la pantalla se acerca (auto-zoom) y se desplaza fuera de encuadre** en múltiples pantallas, especialmente durante el flujo de venta en `/vender`. Además, al abrir hojas (`Hoja` / `MarcoHoja`) con el teclado abierto o con `autoFocus`, el contenido queda recortado, los botones principales quedan ocultos detrás del teclado y al intentar desplazarse se mueve toda la vista junto con el fondo.

---

## 2. Errores observados en el video (línea de tiempo)

| Tiempo | Pantalla / hoja | Qué ocurre en la grabación |
|---|---|---|
| `00:00–00:04` | `/vender` · buscador «Escanee o busque» | Al tocar el campo de búsqueda, iOS Safari aplica auto-zoom (~1.14×) y corre toda la pantalla hacia los lados. Se recortan el encabezado (`Deposito Kandy`), la tarjeta `CLIENTE`, `Venta actual`, los resultados (`COCA JUMBO 2.5 LT`, `,164 u disponibles`, `Desde Q20.00 >`) y la barra inferior de Safari queda flotando sobre el contenido. |
| `00:05–00:08` | `HojaProducto` · «COCA JUMBO 2.5 LT» | Al abrir la hoja tras elegir el producto, Safari conserva el zoom anterior. El modal abre recortado del lado izquierdo (`OCA JUMBO 2.5 LT`, `eleccione la presentación…`, `nidad Q20.00`, botón `−` fuera de pantalla y `20.00` en lugar de `Q20.00`). El usuario debe hacer pellizco manual (*pinch-out*) en `00:08` para recuperar el ancho real. |
| `00:10` | `HojaProducto` · resumen de cantidad | Detalle menor: al elegir 2 fardos muestra «Lleva 2 fardo · Q180.00» y «Agregar 2 fardo · Q180.00» en singular en lugar de plural («2 fardos»). |
| `00:11` | `HojaClienteVenta` / `BuscarClienteVenta` · «¿A nombre de quién va esta venta?» | El buscador de cliente usa `text-sm` (14 px), lo que vuelve a activar el auto-zoom en iOS al tocarlo. Además, su placeholder se corta en móvil (`…Enter vacío = Consumidor f`). |
| `00:14–00:19` | `HojaCobro` / `CobroEfectivo` · «Cobrar venta» | Al abrir la hoja, el campo `¿Con cuánto paga?` se enfoca solo (`autoFocus`) y abre el teclado numérico de iOS de inmediato, tapando los botones rápidos (`Exacto`, `Q200.00`) y el botón principal `Cobrar Q180.00`. Al intentar desplazar para verlos (`00:15–00:19`), se mueve toda la pantalla: la barra de Safari flota sobre `Transferencia`/`Mixto`, el campo queda oculto tras el teclado (`00:16–00:17`) y luego el encabezado `Cobrar venta` se desplaza fuera del borde superior (`00:18–00:19`). |

---

## 3. Causas raíz verificadas en el código

### 3.1. Auto-zoom de iOS Safari por `font-size < 16px` en campos de formulario (**CRÍTICO — toda la app**)

En iOS Safari, enfocar cualquier `<input>`, `<select>` o `<textarea>` con un tamaño de fuente menor a `16px` activa zoom automático. Safari **no restaura el zoom** al cerrar el teclado ni al abrir un modal o cambiar de hoja, de modo que toda la pantalla siguiente aparece corrida y recortada.

- **Componentes base (reutilizados en 109 archivos):**
  - `src/components/ui/Input.tsx` (línea 53): usa `text-sm` (14 px).
  - `src/components/ui/CampoSelect.tsx` (línea 62): usa `text-sm` (14 px).
- **En `/vender`:**
  - `src/components/erp/vender/BuscadorVenta.tsx` (línea 180): `text-sm xl:text-base` (14 px en móvil).
  - `src/components/erp/vender/BuscarClienteVenta.tsx` (línea 87): `text-sm` (14 px).
- **Otros ~54 archivos** con `<input>`, `<select>` o `<textarea>` directos en `text-xs` o `text-sm`, entre ellos:
  - `src/components/erp/BuscadorErp.tsx`
  - `src/components/erp/SelectorEmpresa.tsx`
  - `src/components/erp/caja/turno/PanelVentasCaja.tsx`
  - `src/components/erp/caja/turno/HojaElegirAbono.tsx`
  - `src/components/erp/caja/turno/TarjetaDenominacion.tsx`
  - `src/components/erp/caja/transferencias/HojaRevisionTransferencia.tsx`
  - `src/components/erp/compras/comprar/FilaCarrito.tsx`
  - `src/components/erp/productos/PasoPrecios.tsx`
  - `src/components/erp/reportes/BuscadorReportes.tsx`

### 3.2. `autoFocus` sin comprobar `tieneMouse()` (**ALTO — abre el teclado al entrar y empuja hojas**)

Varias hojas y formularios enfocan el primer campo de forma incondicional. En PC agiliza la escritura, pero en celular abre el teclado virtual apenas se abre la hoja, ocultando controles y disparando el desplazamiento del viewport.

- **En `/vender`:**
  - `src/components/erp/vender/CobroEfectivo.tsx` (línea 37): `<CampoMonto etiqueta="¿Con cuánto paga?" ... autoFocus />`
  - `src/components/erp/vender/HojaFiado.tsx` (línea 87): `<CampoMonto ... autoFocus />`
- **Patrón repetido en ~30+ hojas y formularios del ERP:**
  - `src/components/erp/caja/turno/HojaMovimientoCaja.tsx:86`
  - `src/components/erp/caja/movimiento/PasosMovimiento.tsx:72`
  - `src/components/erp/caja/HojaCuenta.tsx:50,56`
  - `src/components/erp/clientes/HojaAbono.tsx:108`
  - `src/components/erp/clientes/HojaCredito.tsx:47`
  - `src/components/erp/clientes/HojaDatosCliente.tsx:46`
  - `src/components/erp/compras/HojaProveedor.tsx:119`
  - `src/components/erp/compras/HojaPago.tsx:48`
  - `src/components/erp/compras/HojaNumero.tsx:43`
  - `src/components/erp/compras/porPagar/PasosPagoProveedor.tsx:36`
  - `src/components/erp/compras/proveedor/HojaVisitador.tsx:49`
  - `src/components/erp/compras/directa/HojaProductoRapido.tsx:74`
  - `src/components/erp/productos/ficha/HojaPresentacion.tsx:67`
  - `src/components/erp/productos/variantes/HojaVariante.tsx:51,55`
  - `src/components/erp/productos/FiltrosProductos.tsx:61`
  - `src/components/erp/miembros/HojaAgregarMiembro.tsx:81`
  - `src/components/erp/miembros/CamposPersonal.tsx:36`
  - `src/components/erp/BuscadorErp.tsx:83`
  - `src/components/finance/cuentas/HojaAjustarSaldo.tsx:63`
  - *(y demás hojas/formularios del listado de `autoFocus` sin `tieneMouse()`).*

### 3.3. Hojas `fixed inset-0` + teclado virtual en iOS Safari sin `visualViewport` ni bloqueo del fondo (**ALTO — «mueve toda la pantalla»**)

- `src/styles/globals.css` (líneas 91–97): `.hoja-marco` usa `fixed inset-0`.
- `src/components/ui/MarcoHoja.tsx` (líneas 41–55) y `src/components/ui/Hoja.tsx` (línea 44): el panel usa `max-h-[90dvh]` (o `85dvh`).
- En iOS Safari, al abrir el teclado virtual, `fixed inset-0` y `dvh` **no se encogen** al área visible sobre el teclado; únicamente cambia `window.visualViewport`. Como consecuencia, el botón principal queda debajo del teclado y al intentar desplazarse se mueve el viewport completo y el fondo.
- `MarcoHoja` / `useVentana` (`src/hooks/useVentana.ts`) no bloquean el scroll del documento de atrás ni aplican `overscroll-behavior: contain` en el panel desplazable.
- `html` / `body` en `src/styles/globals.css` no declaran contención de rebote ni de desborde horizontal.
- `src/components/erp/MarcoErp.tsx` (línea 110, `h-dvh overflow-hidden` con `<main>` desplazable) y `src/components/erp/vender/PantallaVender.tsx` (líneas 100–116 y 141, `min-h-[calc(100dvh-9.5rem)]` con `PanelTotal` en `sticky bottom-0`): los cambios de `100dvh` en Safari al abrir o cerrar el teclado o la barra de direcciones provocan saltos de layout en `/vender`.

### 3.4. Zoom por doble toque en botones rápidos del POS (**MEDIO**)

Controles que suelen tocarse varias veces seguidas (`−`, `+`, `+1`, `+5`, `+10`) en:
- `src/components/erp/vender/PasoCantidadUnica.tsx`
- `src/components/erp/vender/LineaMadre.tsx`
- `src/components/erp/vender/TarjetaSabor.tsx`

no tienen `touch-action: manipulation`, por lo que toques rápidos en Safari iOS pueden interpretarse como doble toque y activar zoom accidental.

### 3.5. Detalles menores detectados en `/vender` (**BAJO**)

- `src/components/erp/vender/HojaProducto.tsx` (línea 125): usa `pres?.nombre.toLowerCase()` en lugar de `enPlural(cantidad, pres.nombre).toLowerCase()`, mostrando «2 fardo» en lugar de «2 fardos».
- `src/components/erp/vender/BuscarClienteVenta.tsx` (línea 86): placeholder demasiado largo para móvil («Ingrese NIT o nombre · Enter vacío = Consumidor final»).

---

## 4. Guía de corrección recomendada (por prioridad)

1. **Prioridad 1 — Eliminar auto-zoom sin romper accesibilidad:**
   - Garantizar `font-size: 16px` (`text-base`) en móvil (`lg:text-sm` opcional en PC) en `Input.tsx`, `CampoSelect.tsx`, `BuscadorVenta.tsx`, `BuscarClienteVenta.tsx` y en los ~54 controles directos `<input>`, `<select>` y `<textarea>`.
   - **No** desactivar el zoom manual con `user-scalable=no` ni `maximum-scale=1` (afecta accesibilidad).
   - Aplicar `touch-action: manipulation` en botones interactivos/rápidos (o en `@layer base` para `button, a, [role="button"]`).

2. **Prioridad 2 — Evitar apertura automática del teclado en celular:**
   - Reemplazar `autoFocus` directo por `autoFocus={tieneMouse()}` (de `src/lib/dispositivo.ts`) en `CobroEfectivo.tsx`, `HojaFiado.tsx` y las demás hojas/formularios del ERP donde abrir el teclado no sea indispensable.

3. **Prioridad 3 — Contener hojas y pantallas frente al teclado virtual en iOS Safari:**
   - En `MarcoHoja.tsx` / `Hoja.tsx`: escuchar `window.visualViewport` (`resize` / `scroll`) para ajustar alto y posición del panel al área visible real sobre el teclado, y dejar visible el botón principal.
   - Bloquear el scroll del fondo mientras una hoja esté abierta y añadir `overscroll-behavior: contain` (`overscroll-contain`) en `.hoja-panel` y contenedores internos desplazables.
   - Revisar `html`/`body` (`globals.css`), `MarcoErp.tsx` (`h-dvh`) y `PantallaVender.tsx` (`min-h-[calc(100dvh-9.5rem)]` y `sticky bottom-0` de `PanelTotal`) para evitar saltos cuando Safari muestra u oculta la barra o el teclado.

4. **Prioridad 4 — Ajustes menores en `/vender`:**
   - `HojaProducto.tsx:125`: usar `enPlural(cantidad, pres.nombre).toLowerCase()` para mostrar «2 fardos».
   - `BuscarClienteVenta.tsx:86`: acortar el placeholder para que quepa completo en 375 px (por ejemplo: «NIT o nombre (vacío = CF)»).

---

## 5. Lista de verificación (probar en iPhone real con Safari)

- [ ] `/vender` → tocar el buscador «Escanee o busque»: no debe hacer zoom ni correrse hacia los lados.
- [ ] `/vender` → elegir un producto y abrir `HojaProducto`: el título, las presentaciones, `− / +` y el monto deben verse centrados y completos sin hacer pellizco.
- [ ] `/vender` → pulsar `+1` / `+` varias veces seguidas rápidamente: no debe disparar zoom por doble toque.
- [ ] `/vender` → elegir 2 fardos: debe decir «Lleva 2 fardos» y «Agregar 2 fardos».
- [ ] `/vender` → abrir «Elegir cliente»: el placeholder cabe completo y tocar el campo no hace zoom.
- [ ] `/vender` → abrir «Cobrar venta»: el teclado no tapa la hoja ni se mueve el fondo; `Exacto`, billetes rápidos y `Cobrar Q…` siguen accesibles sin perder el encabezado.
- [ ] Repetir prueba básica de foco y hojas en `/caja`, `/clientes`, `/compras`, `/productos` e `/inventario`.
- [ ] Verificar que `npm run lint` y `npx tsc --noEmit` queden en verde tras aplicar los cambios.
