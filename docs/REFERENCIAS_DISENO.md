# Referencias de diseño del dueño

Para Claude y Antigravity. **Antes de cambiar una pantalla, lea aquí qué referencia le toca.** Las imágenes
están en `docs/referencias/` (solo en esta computadora: son de terceros y no se suben a git). Se toma la
estructura y la claridad; los colores, textos y datos son siempre los de EVI.

## Reglas que valen para todas

1. Una sola identidad (dueño, 28-dic-2026; antes fue «Cielo»): «Retro TV Glow» con sus códigos exactos. Azul `#2E86C1` para la acción principal y lo elegido; pizarra `#34495E` para la tarjeta que manda; gris claro `#ECF0F1` de fondo; rojo `#E74C3C` solo para lo que pide atención. De apoyo, los verdes `#2E6F73` y `#7FB3B8` para lo positivo. En letra pequeña el azul se oscurece a `#1F6391` para que se lea. Todo sale de `src/styles/tokens.ts` y `globals.css`.
   Los botones principales ya no son negros (`--c-fuerte` es azul).
2. Fondo claro, tarjetas blancas `rounded-sheet` con `shadow-card ring-1 ring-line`. En cada resumen, la primera
   tarjeta va en celeste claro (`TarjetasCifra`). Nunca un bloque grande de color fuerte.
   Las fichas usan `ficha/CabeceraFicha.tsx`: una sola tarjeta, con un recuadro celeste pequeño para la cifra que importa.
3. **Siempre se revisa en teléfono (375 px)** además de 1440 y 1600: que los botones quepan y no se vea apagado.
4. Textos formales, de usted, cortos. Cantidad siempre con su unidad.
5. El filtro va **dentro** del buscador (`BuscadorConFiltro`), no en una fila aparte.
6. No repetir en una pantalla los enlaces que ya están en la barra lateral.
7. Formularios cortos: a la vista, solo lo indispensable; lo demás plegado como opcional.
8. Crear algo o ver un detalle abre un **panel desde la derecha** (`<Hoja lateral>`); en teléfono, una hoja desde abajo.

## Que no se vea hecho con IA (dueño, 28-dic-2026)

«Varios puntos se ven como que fueran IA.» **Hecho:** Dashboard, calendario, notificaciones y ticket de venta. **Falta:** las demás pantallas.

- Una sola caja por grupo; adentro, líneas finas. Nada de tarjeta dentro de tarjeta ni sombra con borde a la vez.
- Fondo de color solo en lo que manda (la primera cifra, lo que sigue). Un estado es texto con punto, no pastilla.
- El ícono va solo, sin círculo de color detrás. Un botón lleno por pantalla; lo demás es texto con flecha.
- Sin emojis, sin títulos en mayúsculas espaciadas, sin frases de relleno.

## Qué referencia va en cada pantalla

| Imagen | Pantalla | Qué quiere de ella |
|---|---|---|
| 01 Quixotic, 02 Boltshift | Dashboard | Cifras con ícono, gráfica grande, medidor, poder cambiar la forma de la gráfica |
| 03 PixelStore (el archivo se llama «clara-martin» por error) | Lista de productos y fichas | Tarjetas blancas pequeñas, tabla, un solo color de acento |
| 04 Circlue, 05 Sukin | Ficha y alta de producto | Que se entienda de un vistazo; en teléfono, compacta |
| 06 Orbix «My Shipping» | En ruta | Tarjetas pequeñas con línea punteada, puntos con check y camión |
| 07 Panel de logística | En ruta, Resumen de compras | Al elegir un pedido, su vista general al lado |
| 08 Workly, 09 ShipNow | Reportes | Horarios de mayor venta en mapa de calor, reparto, tablas con avance |
| 11 Video «Pour / Play» | Portada pública (`/`) | Un objeto al centro que se transforma al bajar, palabras enormes detrás, tarjetas flotando, poco texto. El guion está en `lib/escenaPortada.ts` |
| 10 Video | Compras (no Ventas) | Panel que entra desde la derecha, animación mientras se guarda y resumen final con check y dos botones |
| 12 Calendario por semana | Dashboard, bloque «Calendario» (hecho 27-dic-2026) | Lo que hay que atender cada día, en bloques de color suave. Sin horas: los pendientes tienen día, no hora |
| 14 y 15 Iconly «Video App» y «Email App» | Barra de abajo en teléfono (hecho 27-dic-2026) | Píldora clara: el elegido se abre con ícono y nombre; aparte, un botón redondo azul «+» que extiende el menú. Se puede esconder |
| 16 Billetera, 17 Bankify y **18 My Account** (la que manda) | Dashboard en teléfono (hecho 28-dic-2026) | Fondo suave, el dato principal grande y al centro con su ojito, accesos en píldora debajo y una lista con el monto a la derecha. No el cuadro de cuatro cifras |
| 19 Nina Skrbic y 20 Hello, Samanta | Bancos (hecho 28-dic-2026) | Cada cuenta es una tarjeta de color con su banco, últimos números y saldo; el total arriba, sin caja |
| 21 Paleta petróleo y 22 Retro TV Glow (la que manda) | Toda la app (hecho 28-dic-2026) | Ver la regla 1 |
| Shopify Polaris y su punto de venta | Vender (pendiente) | Mosaicos que la persona acomoda, tareas largas a pantalla completa y bloques dentro de la pantalla |
| 13 Caliber «List View» | Por definir con el dueño | Lista agrupada por estado, con avance y menú en cada fila |

## Vender en pantalla grande (28-dic-2026)

Los clientes tienen pantallas muy grandes y la venta en renglones se les hizo confusa. De tres referencias (Olive Clothing,
Electra Home Living y el sistema que usan hoy) se tomó:

- **Tabla** desde 1280 px: Cantidad (con «2 fardos · 12 unidades»), Descripción (presentación, lápiz y cuánto queda),
  Precio editable y Total. El código no se muestra. En teléfono y tableta sigue `LineaMadre.tsx`.
- **A la derecha, el cliente:** se pide al entrar el primer producto, sin tapar la venta ni quitarle el teclado al escáner.
- **«Suele llevar»** en vez de «más vendidos»: lo que ese cliente lleva seguido y falta en la venta.
- Encabezado con número de venta, quién vende, caja y reloj (solo pantalla grande).
- Elegir entre precio 1, 2, 3 o 4 queda para después (dueño); las escalas por cantidad siguen solas.

## Vender: correcciones del dueño (28-dic-2026)

- Caja, vendedor, número de venta, fecha y hora (sin segundos) van **sobre el buscador**, no dentro de la tabla.
- Con el primer producto **salta la ventana «¿Quién compra?»**. Enter sigue como Consumidor final; si la pistola lee un producto con ella abierta, va a la venta.
- La presentación es un botón con borde y flecha («Caja de 100 ▾»): ahí se ve dónde cambiar. Al guardar, el foco regresa al buscador.
- Con un fardo o caja ya en el ticket, al agregar una unidad se pregunta: **1 Sumar al pedido** (precio de fardo) o **2 Aparte / consumo** (precio de menudeo).
- **Ticket y resúmenes:** un producto con varias presentaciones lleva una por renglón: «5 fardos de 6 × Q88.00» a la izquierda y su monto en columna a la derecha (`RenglonesVenta`). Nada de «cantidad, precio = monto» en una frase.
- Cada fila va nivelada: cantidad, precio y total en la misma línea; las unidades van en la descripción.

## Fichas de cliente, proveedor y producto (28-dic-2026)

Dos órdenes distintos, decididos por el dueño. No unificarlos.

**Cliente y proveedor** (`ficha/MarcoFicha.tsx`, referencia «Employee Detail»):

1. `← Clientes › Nombre` y, a la derecha, las acciones. Un solo botón lleno: Registrar abono / Registrar pago.
2. Una tarjeta a todo el ancho (`CabeceraFicha`): quién es, su saldo en celeste a la derecha y cuatro datos abajo con líneas finas. El teléfono y el NIT se copian. La cámara de la foto solo se asoma al pasar el cursor; también está en «Editar datos». En teléfono los datos van plegados.
3. Pestañas a todo el ancho, unidas al contenido por su línea azul.
4. Cuatro cifras en una sola caja (`FranjaDatos`): cuatro columnas en PC, dos por dos en teléfono. Nunca se desliza.

**Producto** (`precios/FichaProducto.tsx`; prefirió la versión publicada):

1. A la izquierda, fijo: tarjeta con recuadro para la imagen, nombre, estado con punto y existencia en celeste. Debajo, el **menú vertical**. En teléfono y tableta el menú es una barra fija arriba.
2. A la derecha: título de la sección y Ajuste, Merma, Traslado y Editar, sin texto secundario.
3. Costo, precio y ganancia (verde); luego la ficha técnica junto a la existencia por ubicación con sus lotes.

**Agregar al Dashboard** va arriba y con vista previa real, tamaño y figura, como la galería de widgets de iOS. Lo agregado entra de primero.

## Video «Coupee» (28-dic-2026): punto de venta

Lo mandó sin texto mientras se corregía la venta. Qué se toma para `/vender`:

- **Cada producto vendido:** nombre y total arriba, el detalle en gris debajo, y en una sola fila «− cantidad +» y un lápiz para cambiar. **Aplicado** en `LineaMadre.tsx` (lápiz en vez de la flecha pequeña).
- **Ventana de opciones:** al editar, las opciones salen en columnas, con la elegida en celeste, y abajo el total y un solo botón. Las columnas entran una tras otra y la ventana crece desde el centro. **Aplicado** en `VentanaCambiar.tsx` (el dueño confirmó que le gusta por las animaciones). Más adelante sirve para opciones de cafetería.
- **No se toma:** la rejilla de productos siempre a la vista; el dueño pidió quitarla (27-dic-2026).

## Imagen «Today» (28-dic-2026): lo que toca hacer en el día

Fecha arriba, los siete días en una tira y, al tocar uno, una línea de tiempo con círculos y tarjetas; la que sigue resaltada y un «+» para agregar. **Aplicado** en `panel/calendario/EventoCalendario.tsx` (`RenglonEvento`), en celeste y no en azul fuerte. El «+» llega con los pendientes propios (necesita SQL); hoy los eventos no tienen hora.

## Video «Digital Assets» (28-dic-2026): listas, cuadrículas y Dashboard

«El orden del dashboard lo tiene bastante bien… para que lo tomes en cuenta para las listas, cuadrículas y todo, porque aún tenemos un detalle con eso.» **Sin aplicar todavía.** Orden de arriba abajo:

1. Título y, debajo, una línea con los totales (cuántos, cuánto pesa, qué porcentaje).
2. Pestañas de texto con una línea bajo la elegida.
3. Fila de tarjetas para agrupar (sus carpetas; en EVI, las categorías). Tocar una filtra la lista.
4. Una sola fila de controles: cuadrícula o lista a la izquierda y filtros cortos. Al marcar filas aparece ahí mismo «Acciones» para todas.
5. Tabla compacta: casilla, miniatura, nombre con detalle gris debajo y columnas alineadas; título de columnas fijo.

Animaciones: al filtrar, las filas salen y las nuevas entran una tras otra; el menú de acciones crece desde su botón; el estado vacío aparece suave.

## Lo que dijo de cada módulo (26-dic-2026)

- **Comprar:** «Compra rápida» o «Realizar un pedido». El proveedor se elige en un buscador que muestra los más
  frecuentes; al elegirlo se abren las sugerencias (por agotarse y lo que compra con frecuencia). El costo se
  puede cambiar. Si sale sin terminar, la compra queda pendiente. Debe verse dónde y quién recibe.
- **Resumen de compras:** solo compras: cuánto, a crédito, en ruta, sin comprobante. Sin enlaces repetidos.
- **Pedidos** y **En ruta** van separados en el menú.
- **Proveedor:** como la ficha del cliente. Varios visitadores por proveedor (SQL 50).
- **Reportes:** no repetir el Dashboard; horarios, margen, categorías, en qué invertir, frecuencia de compra.
- **Todas las pantallas** siguen este mismo estilo.

- **Paso respondido, paso cerrado** (dueño, 26-dic-2026): al elegir una opción, el paso queda en una línea con «Cambiar».

## Mascota y recursos visuales (imágenes reales)

Los gráficos oficiales viven en `public/assets/` como PNG con fondo transparente y estilo coherente con la paleta. **Use siempre `next/image` y estilos/animaciones con Tailwind (sin `style` inline ni reemplazarlos por SVGs nuevos).**

### Mascota (`public/assets/mascota/`)
**El dueño pidió quitar la gatita de toda la app (27-dic-2026). No volver a ponerla.** La hoja original de 6 poses se conserva solo en esta computadora en `docs/referencias/mascota-hoja-original.jpg`.

| Archivo | Pose | Uso |
|---|---|---|
| `gatita-reposo.png` | Sentada tranquila | Sin uso |
| `gatita-saludo.png` | Saludando con la pata arriba | Sin uso |
| `gatita-guia.png` | Señalando / guiando | Sin uso |
| `gatita-siesta.png` | Dormida acurrucada | Sin uso |
| `gatita-atenta.png` | Acostada alerta | Sin uso |
| `gatita-feliz.png` | Acostada sonriendo | Sin uso |

### Recursos de productos y operación (`public/assets/recursos/`)
Todos son PNG transparentes de `512×512` px en estilo render de estudio 3D suave sin texto legible ni marcas:

| Archivo | Contenido | Uso |
|---|---|---|
| `jarabe.png` | Frasco farmacéutico azul cielo | Portada, Farmacia, inventario |
| `tabletas.png` | Caja farmacéutica con blíster | Portada, lotes y vencimientos |
| `cafe.png` | Lata crema/dorada de café molido | Portada, alertas de stock, abarrotería |
| `bebida.png` | Botella de vidrio verde menta | Portada, ventas diarias |
| `caja-bodega.png` | Caja kraft abierta con cinta menta | Compras, recepción en bodega |
| `ticket-pos.png` | Terminal POS con check y ticket | Punto de venta (`/vender`), portada |
| `saco-granos.png` | Saco de tela crema con frijol negro | Granos básicos, quintales |
| `calzado.png` | Tenis urbano blanco minimalista | Calzado, variantes y catálogo |
| `frasco-cafe.png` | Frasco de vidrio con granos de café, tapa azul y banda menta | Abarrotería, café en grano |

Reglas para aplicar estilos en imágenes:
- Usar `<Image src="/assets/..." />` (`next/image` con `images: { unoptimized: true }`).
- Aplicar sombras, bordes, escala, opacidad, rotación y modo oscuro solo con clases Tailwind (`drop-shadow-*`, `object-contain`, `transition-all`, `motion-safe:animate-*`, `dark:*`).
- Mantener los PNG con fondo transparente y no agregar recuadros blancos rígidos sobre fondos celestes u oscuros.

## Montos y palabras (dueño, 28-dic-2026)

- En columnas, la Q a la izquierda y la cantidad a la derecha: siempre `CifraTabla`.
- Se dice «menor costo» o «menor precio», nunca «barato».

## Lenguaje de sistema y jerarquía (dueño, 29-dic-2026)

- La app habla como un sistema, sin jerga: «Ingreso» y «Egreso», no «Entra dinero» ni «Sale dinero»; «Motivo» o «Concepto», no «¿Qué pasó?»; «Saldo pendiente», no «Le debe»; «Registrar», no «Anotar»; «Conciliar», no «Cuadrar».
- Los campos llevan etiqueta («Monto del pago»), no pregunta («¿Cuánto le paga?»).
- Al revisar antes de guardar, una tarjeta por dato: ícono y etiqueta pequeña, valor grande, detalles y «Cambiar» al lado. Nada de renglones de lado a lado.
- El resumen de la compra se mantiene en la columna del ticket; en teléfono, el total y el botón quedan fijos abajo.
- Una sugerencia siempre dice por qué, cuánto hay y cuánto comprar. No desaparece al agregarla.
- Los errores se quedan en pantalla hasta cerrarlos, con el motivo y qué hacer.
