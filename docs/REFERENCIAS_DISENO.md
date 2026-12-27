# Referencias de diseño del dueño

Para Claude y Antigravity. **Antes de cambiar una pantalla, lea aquí qué referencia le toca.** Las imágenes
están en `docs/referencias/` (solo en esta computadora: son de terceros y no se suben a git). Se toma la
estructura y la claridad; los colores, textos y datos son siempre los de EVI.

## Reglas que valen para todas

1. Una sola identidad: azul de la paleta «Cielo» (`#04202E #0A3C55 #0F5E83 #1786B4 #4FB3DA #98D5EE #E1F2FA`) para la acción principal y lo elegido, menta para lo positivo, dorado para atender.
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
| 13 Caliber «List View» | Por definir con el dueño | Lista agrupada por estado, con avance y menú en cada fila |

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

Los gráficos oficiales viven en `public/assets/` como PNG con fondo transparente y estilo coherente con la paleta «Cielo». **Use siempre `next/image` y estilos/animaciones con Tailwind (sin `style` inline ni reemplazarlos por SVGs nuevos).**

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
