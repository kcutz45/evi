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
| 10 Video | Compras (no Ventas) | Panel que entra desde la derecha, animación mientras se guarda y resumen final con check y dos botones |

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
