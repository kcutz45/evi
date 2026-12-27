# Tareas para Claude — corrección de errores en móvil (iOS Safari)

> **Fecha:** 26 de diciembre de 2026
> **Origen:** Reporte del dueño con grabación de pantalla (`ScreenRecording_12-26-2026_16-49-26_1.mov`) en iPhone / Safari sobre `https://evi-murex.vercel.app`.
> **Diagnóstico completo (línea de tiempo segundo a segundo):** `docs/ERRORES_MOVIL_SAFARI.md`.
> **Meta:** Que la aplicación no haga auto-zoom, no se corra hacia los lados ni mueva toda la pantalla/fondo al abrir el teclado o una hoja en iOS Safari (con prioridad en `/vender`, pero corrigiendo la causa raíz para todo el ERP).

---

## Antes de empezar (reglas y trampas del repositorio)

Respete `AGENTS.md` y tenga presentes estas restricciones técnicas:

- **Sin `style` inline en JSX** (prohibido por ESLint). Si necesita pasar medidas dinámicas de `window.visualViewport` a una hoja, hágalo mediante **variables CSS en `document.documentElement.style.setProperty(...)`** dentro de un hook/efecto y consúmalas desde `src/styles/globals.css`, nunca con `style={{ ... }}` en un componente `.tsx`.
- **Cuidado con SSR y `tieneMouse()` (`src/lib/dispositivo.ts`):** hoy lee `window.matchMedia('(hover: hover) and (pointer: fine)').matches` directamente sin comprobar `typeof window !== 'undefined'`. Si lo usa durante el render (por ejemplo en `autoFocus={tieneMouse()}` dentro de un componente que pueda renderizarse en servidor o hidratarse), proteja el helper o llámelo dentro de `useEffect` / tras comprobar `typeof window !== 'undefined'` para no romper SSR ni generar *hydration mismatch*.
- **Límites de código:** máximo 200 líneas por archivo `.ts`/`.tsx` y máximo 40 líneas por función; sin `any`; sin colores hex en componentes (use `src/styles/tokens.ts` / clases de Tailwind).
- **Textos:** español formal, de usted.
- **No** instale dependencias nuevas, **no** toque `.env*` ni `supabase/`, **no** haga `git commit` ni `git push`.
- **Accesibilidad:** **no** agregue `user-scalable=no` ni `maximum-scale=1` al viewport para «esconder» el zoom; corrija la causa raíz (`font-size >= 16px` en campos y `touch-action: manipulation` en botones).

---

## Resumen de lo que falla en iPhone / Safari

1. Al tocar cualquier campo con `font-size < 16px` (en `/vender` y en el resto de pantallas), iOS Safari hace auto-zoom y **no lo restaura** al cerrar el teclado ni al abrir una hoja (`HojaProducto` aparece recortada y obliga a hacer pellizco manual).
2. Al abrir `HojaCobro` (y otras ~30 hojas), el campo tiene `autoFocus` sin comprobar si hay mouse, por lo que el teclado numérico se abre solo y tapa los botones rápidos y `Cobrar Q…`.
3. Las hojas (`MarcoHoja` / `Hoja`) usan `fixed inset-0` y `dvh` sin ajustarse a `window.visualViewport` ni bloquear el scroll del fondo: al desplazar para ver botones tapados, se mueve toda la pantalla y el encabezado sale de vista.
4. Controles táctiles rápidos (`−`, `+`, `+1`, `+5`, `+10`) no declaran `touch-action: manipulation` y pueden disparar zoom por doble toque.
5. Dos detalles menores en `/vender`: «2 fardo» en lugar de «2 fardos» en `HojaProducto.tsx:125` y placeholder recortado en `BuscarClienteVenta.tsx:86`.

---

## Tarea 1 (CRÍTICA) — Eliminar auto-zoom de iOS Safari (`font-size >= 16px` en móvil)

Todo `<input>`, `<select>` y `<textarea>` que sea editable en móvil debe renderizar **al menos `16px` (`text-base`)** en pantallas menores a `lg:` (en PC puede volver a `lg:text-sm` si se desea conservar la densidad visual).

### 1.1 Componentes base (cubre 109 archivos)
- `src/components/ui/Input.tsx:53` → cambiar `text-sm` a `text-base lg:text-sm`.
- `src/components/ui/CampoSelect.tsx:62` → cambiar `text-sm` a `text-base lg:text-sm`.

### 1.2 Prioridad `/vender`
- `src/components/erp/vender/BuscadorVenta.tsx:176-180` (`text-sm xl:text-base` → `text-base lg:text-sm xl:text-base`).
- `src/components/erp/vender/BuscarClienteVenta.tsx:85-87` (`text-sm` → `text-base lg:text-sm`).
- `src/components/erp/vender/BuscadorSabores.tsx:48`.
- `src/components/erp/vender/CobroMixto.tsx:47,51,65,75`.
- `src/components/erp/vender/CombosDisponibles.tsx:89`.

### 1.3 Resto de controles directos `<input>`, `<select>` y `<textarea>` con `text-xs`/`text-sm`
Revisar y asegurar `text-base lg:text-sm` (o `lg:text-xs` donde corresponda en PC):
- `src/components/erp/caja/transferencias/HojaRevisionTransferencia.tsx:103`
- `src/components/erp/caja/turno/HojaElegirAbono.tsx:53`
- `src/components/erp/caja/turno/PanelVentasCaja.tsx:92`
- `src/components/erp/caja/turno/TarjetaDenominacion.tsx:57`
- `src/components/erp/combos/ElegirPresentaciones.tsx:77`
- `src/components/erp/compras/comprar/FilaCarrito.tsx:53`
- `src/components/erp/compras/pedidos/HojaMandarPedido.tsx:55`
- `src/components/erp/compras/recomendacion/TarjetaRecomendacion.tsx:55`
- `src/components/erp/compras/registradas/TablaCompras.tsx:125`
- `src/components/erp/compras/HojaProveedor.tsx:61`
- `src/components/erp/etiquetas/ColaEtiquetas.tsx:54`
- `src/components/erp/productos/CodigosProducto.tsx:61`
- `src/components/erp/productos/PasoPrecios.tsx` (verificar inputs de precio/escala)
- `src/components/erp/BuscadorConFiltro.tsx:40`
- `src/components/erp/SelectorEmpresa.tsx:47`
- `src/components/events/detalle/PanelTareas.tsx:60`
- `src/components/events/nuevo/PasoNombreEvento.tsx:26`
- `src/components/finance/registro/DetallesOpcionales.tsx:52`
- `src/components/finance/registro/PasoDividir.tsx:93,98`
- `src/components/layout/MenuTema.tsx:56`
- *(Además, revisar `src/components/erp/BuscadorErp.tsx:83` y `src/components/erp/reportes/BuscadorReportes.tsx` por si heredan o declaran menos de `16px`, y la carpeta `src/components/erp/panel/MuestraCompraRapida.tsx:79,80` si sigue activa.)*

### 1.4 Regla defensiva opcional en `src/styles/globals.css`
Puede añadir en `@layer base` una red de seguridad solo para dispositivos táctiles (`@media (hover: none) and (pointer: coarse)` o `max-width: 1023px`) que asegure `font-size: 16px` en `input, select, textarea` que no sean `checkbox`/`radio`/`hidden`, sin dejar de corregir explícitamente los componentes anteriores para que los tamaños y alineaciones sean intencionales.

**Listo cuando:** ningún campo de texto, búsqueda, nota o selector en móvil (375 px) computa menos de `16px`, y tocar el buscador de `/vender` o el de cliente en iOS Safari no acerca la pantalla.

---

## Tarea 2 (ALTA) — Condicionar `autoFocus` con `tieneMouse()` en campos de texto y monto

### 2.1 Enfoque recomendado
Evalúe centralizar de forma segura en `src/components/ui/Input.tsx` y `src/components/ui/CampoMonto.tsx` (respetando SSR: por ejemplo usando `useEffect` + ref en lugar de pasar `autoFocus` directo en el HTML inicial) o condicionar `autoFocus={tieneMouse()}` en cada punto. La centralización en `Input` y `CampoMonto` evita que una hoja nueva vuelva a abrir el teclado por accidente en celular; en `<input>`/`<textarea>`/`BuscadorProducto` sueltos se aplica directamente.

### 2.2 Prioridad `/vender`
- `src/components/erp/vender/CobroEfectivo.tsx:37` (`<CampoMonto etiqueta="¿Con cuánto paga?" ... autoFocus />`)
- `src/components/erp/vender/HojaFiado.tsx:87` (`<CampoMonto ... autoFocus />`)

### 2.3 Resto de hojas y formularios del ERP con `autoFocus` sin `tieneMouse()`
- `src/components/erp/caja/movimiento/PasosMovimiento.tsx:72`
- `src/components/erp/caja/turno/HojaMovimientoCaja.tsx:86`
- `src/components/erp/caja/HojaCuenta.tsx:50,56`
- `src/components/erp/clientes/HojaAbono.tsx:108`
- `src/components/erp/clientes/HojaCredito.tsx:47`
- `src/components/erp/clientes/HojaDatosCliente.tsx:46`
- `src/components/erp/compras/comprar/SelectorProveedorRapido.tsx:92`
- `src/components/erp/compras/directa/HojaProductoRapido.tsx:74`
- `src/components/erp/compras/porPagar/PasosPagoProveedor.tsx:36`
- `src/components/erp/compras/proveedor/HojaVisitador.tsx:49`
- `src/components/erp/compras/recepcion/BonificacionesLinea.tsx:87`
- `src/components/erp/compras/recepcion/CamposLote.tsx:49`
- `src/components/erp/compras/HojaNumero.tsx:43`
- `src/components/erp/compras/HojaPago.tsx:48`
- `src/components/erp/compras/HojaProveedor.tsx:119`
- `src/components/erp/miembros/CamposPersonal.tsx:36`
- `src/components/erp/miembros/HojaAgregarMiembro.tsx:81`
- `src/components/erp/precios/FilaLista.tsx:39`
- `src/components/erp/productos/ficha/HojaPresentacion.tsx:67`
- `src/components/erp/productos/variantes/HojaVariante.tsx:51,55`
- `src/components/erp/productos/FiltrosProductos.tsx:61`
- `src/components/erp/BuscadorErp.tsx:83` *(mantener foco en PC al pulsar Ctrl K; en móvil el usuario toca el botón Buscar para abrirlo)*
- `src/components/erp/NombreEnLinea.tsx:42`
- `src/components/erp/RegistrarEmpresa.tsx:82`
- `src/components/events/nuevo/PasoNombreEvento.tsx:26`
- `src/components/finance/cuentas/HojaAjustarSaldo.tsx:63`
- `src/components/finance/registro/PasoNuevaCategoria.tsx:55`

> **Nota aparte (evaluar antes de cambiar):** las pantallas de acceso (`CasillasPin.tsx`, `EntrarConPin.tsx`, `EntrarConContrasena.tsx`, `LoginPersonalForm.tsx`, `RecuperarForm.tsx`) tienen `autoFocus` intencional para entrar rápido. Compruebe en iOS Safari si en esas pantallas conviene dejarlo o condicionarlo tras asegurar `font-size >= 16px` y `visualViewport`.

**Listo cuando:** al abrir «Cobrar venta» en celular el teclado **no** se abre solo, y se ven de inmediato `Total a cobrar`, las formas de pago, `Exacto`, los billetes rápidos y `Cobrar Q…`. En PC el foco sigue cayendo en el campo como antes.

---

## Tarea 3 (ALTA) — Estabilizar hojas y marco móvil frente al teclado virtual de iOS Safari

### 3.1 Hojas (`MarcoHoja.tsx`, `Hoja.tsx`, `globals.css`)
Archivos implicados:
- `src/styles/globals.css:91-97` (`.hoja-marco` y `.hoja-panel`)
- `src/components/ui/MarcoHoja.tsx:41-55`
- `src/components/ui/Hoja.tsx:44`
- `src/components/ui/PantallaPasoAPaso.tsx:23-25`
- `src/hooks/useVentana.ts`

Qué hacer:
1. **Sincronizar con `window.visualViewport` (sin `style` inline en JSX):** crear un pequeño efecto/hook (por ejemplo dentro de `useVentana` o `useViewportVisual.ts`) que escuche `visualViewport.resize` y `visualViewport.scroll`, y actualice variables CSS en `document.documentElement` (por ejemplo `--vv-altura` y `--vv-top`) mientras haya una ventana abierta. Limpiar al cerrar la última ventana (usar un contador si hay hojas anidadas).
2. En `.hoja-marco` y `.hoja-panel` (`src/styles/globals.css`):
   - Posicionar el marco usando el área visible real (`top: var(--vv-top, 0px); height: var(--vv-altura, 100dvh);`) cuando el teclado esté abierto en móvil, de modo que la hoja suba y se encoja **encima** del teclado en lugar de quedar tapada.
   - Usar `max-h` relativo al alto real del marco (por ejemplo `max-h-[90%]` / `max-h-[85%]` dentro de `.hoja-marco` en vez de `90dvh`/`85dvh`, que en iOS Safari no descuenta el teclado).
   - Añadir `overscroll-behavior: contain` (`overscroll-contain`) en `.hoja-panel` para que al llegar al inicio o final del scroll de la hoja no arrastre ni rebote la página de atrás.
3. **Bloquear el scroll del fondo** mientras exista al menos una hoja o `PantallaPasoAPaso` montada (guardar/restaurar la clase en `document.documentElement`/`body` y el `overflow` de `<main>` en `MarcoErp` si corresponde, evitando `overflow-hidden` roto en Safari iOS cuando hay un solo scroll interno).
4. En `src/components/erp/vender/HojaCobro.tsx`: verificar que con teclado abierto (al tocar `¿Con cuánto paga?`) el usuario pueda desplazarse dentro de la hoja para ver el vuelto y el botón `Cobrar Q…` sin perder el encabezado ni mover el fondo.

### 3.2 Marco principal y `/vender` (`MarcoErp.tsx`, `PantallaVender.tsx`, `globals.css`)
- `src/styles/globals.css`: revisar `html, body` para evitar rebote horizontal (`overflow-x: clip`) sin romper `position: sticky`.
- `src/components/erp/MarcoErp.tsx:110`: revisar `h-dvh overflow-hidden`; al aparecer o desaparecer el teclado o la barra de direcciones de Safari, `dvh` salta. Evaluar combinar con `overscroll-contain` en `<main>` y comprobar cómo se comporta junto a `NavInferiorErp` (`fixed bottom-3`).
- `src/components/erp/vender/PantallaVender.tsx:111,141`: revisar `min-h-[calc(100dvh-9.5rem)]` y el contenedor `sticky bottom-0` de `PanelTotal` para que no brinque ni quede desalineado cuando Safari cambia la altura visible.
- Revisar también los pies `sticky -bottom-6` en `/vender` (`BuscarClienteVenta.tsx:118`, `CombosDisponibles.tsx:106`, `HojaClienteVenta.tsx:51`, `HojaProducto.tsx:94`, `HojaResumenVenta.tsx:112`, `HojaVenderCombo.tsx:142`) para asegurar que sigan pegados al fondo visible del panel cuando `.hoja-panel` cambia de alto por el teclado.

**Listo cuando:** al abrir `HojaCobro`, tocar `¿Con cuánto paga?` y desplazarse arriba/abajo en iOS Safari, únicamente se desplaza el contenido interno de la hoja; el fondo no se mueve, la barra de Safari no flota encima de las pestañas de pago y el botón `Cobrar Q…` sigue alcanzable.

---

## Tarea 4 (MEDIA) — Desactivar zoom por doble toque en controles rápidos

- En `src/styles/globals.css`, dentro de `@layer base`, añadir:
  ```css
  button,
  a,
  [role='button'],
  summary {
    touch-action: manipulation;
  }
  ```
- Confirmar en `/vender` que tocar rápidamente `−`, `+`, `+1`, `+5`, `+10` en:
  - `src/components/erp/vender/PasoCantidadUnica.tsx`
  - `src/components/erp/vender/LineaMadre.tsx`
  - `src/components/erp/vender/TarjetaSabor.tsx`
  no dispara zoom por doble toque en iOS Safari.

---

## Tarea 5 (BAJA) — Detalles menores detectados en `/vender`

1. **Plural en resumen de cantidad (`src/components/erp/vender/HojaProducto.tsx:125`):**
   - Hoy usa `pres?.nombre.toLowerCase()`, mostrando «Lleva 2 fardo · Q180.00» y «Agregar 2 fardo · Q180.00».
   - Reutilice `enPlural` de `src/lib/catalogo.ts` (ya usado en `LineaMadre.tsx:21,151`) para mostrar «2 fardos» en plural y «1 fardo» en singular.
2. **Placeholder demasiado largo en móvil (`src/components/erp/vender/BuscarClienteVenta.tsx:86`):**
   - Hoy dice `Ingrese NIT o nombre · Enter vacío = Consumidor final` y se recorta en 375 px.
   - Acortarlo para que quepa completo en celular (por ejemplo: `NIT o nombre (vacío = CF)` o texto corto equivalente en formal).

---

## Verificación obligatoria al terminar

1. Correr en verde (sin errores):
   ```bash
   npm run lint
   npx tsc --noEmit
   ```
2. Verificar conteo de líneas (`<= 200` líneas por archivo tocado; `<= 40` líneas por función).
3. Si se prueba en navegador/emulador, revisar a 375 px y 1280 px (claro y oscuro), y dejar explícito qué se probó en **iPhone real con Safari** y qué **no**:
   - `/vender` → tocar buscador «Escanee o busque»: sin auto-zoom ni desplazamiento lateral.
   - `/vender` → abrir `HojaProducto`: título, presentaciones, `− / +` y monto completos sin pellizco.
   - `/vender` → tocar `+1` / `+` varias veces seguidas: sin zoom por doble toque.
   - `/vender` → elegir 2 fardos: muestra «2 fardos».
   - `/vender` → abrir «Elegir cliente»: placeholder completo y sin auto-zoom al tocar el campo.
   - `/vender` → abrir «Cobrar venta»: el teclado no se abre solo; al tocar `¿Con cuánto paga?`, solo se desplaza la hoja, no se mueve el fondo y `Cobrar Q…` sigue accesible.
   - Revisar foco y hojas en `/caja`, `/clientes`, `/compras`, `/productos` e `/inventario`.
4. Documentar los archivos modificados y el resultado en una nueva sección de `docs/ERP_CAMBIOS_SESION.md`.
5. No hacer `git commit` ni `git push`; dejar los cambios sin confirmar para revisión del dueño.
