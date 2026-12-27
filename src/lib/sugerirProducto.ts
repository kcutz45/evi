/**
 * sugerirProducto.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: A partir del nombre escrito («Aceite Ideal 900 ml») propone la
 *            categoría, la marca y un código interno (ACE-IDE-900).
 *
 * POR QUÉ EXISTE: Quien crea su primer producto no sabe qué poner en cada
 *            campo (dueño, 27-dic-2026). Son propuestas: siempre se pueden
 *            cambiar, y una marca que no está aquí se escribe a mano.
 *
 * DEPENDE DE: lib/catalogo.ts (sinTildes), lib/categorias.ts
 * USADO EN:   hooks/useSugerenciasProducto.ts
 * ---------------------------------------------------------------
 */
import type { Categoria } from '@/types/categorias';
import type { Rubro } from '@/types/erp';
import { sinTildes } from './catalogo';
import { SUGERIDAS } from './categorias';

interface Regla { palabras: string[]; categorias: string[]; marcas?: string[] }

// Las frases van antes que las palabras sueltas: «pasta dental» no es «pasta».
const REGLAS: Regla[] = [
  { palabras: ['pasta dental', 'cepillo dental'], categorias: ['Higiene personal', 'Cuidado personal'], marcas: ['Colgate', 'Oral-B'] },
  { palabras: ['papel higienico', 'toalla sanitaria'], categorias: ['Higiene personal', 'Cuidado personal'], marcas: ['Scott', 'Saba', 'Kotex'] },
  { palabras: ['aceite'], categorias: ['Abarrotes'], marcas: ['Ideal', 'Olmeca', 'Patrona'] },
  { palabras: ['arroz'], categorias: ['Arroz', 'Abarrotes'] },
  { palabras: ['frijol'], categorias: ['Frijol', 'Abarrotes'], marcas: ['Ducal'] },
  { palabras: ['maiz'], categorias: ['Maíz', 'Abarrotes'] },
  { palabras: ['azucar'], categorias: ['Azúcar', 'Abarrotes'] },
  { palabras: ['harina'], categorias: ['Harinas', 'Abarrotes'], marcas: ['Maseca'] },
  { palabras: ['canela', 'pimienta', 'comino', 'oregano', 'achiote'], categorias: ['Especias', 'Abarrotes'] },
  { palabras: ['concentrado'], categorias: ['Concentrados'] },
  { palabras: ['sopa', 'consome', 'sazonador'], categorias: ['Abarrotes'], marcas: ['Malher', 'Maggi'] },
  { palabras: ['cafe'], categorias: ['Abarrotes'], marcas: ['Incasa', 'Nescafé'] },
  { palabras: ['mayonesa', 'mostaza', 'ketchup', 'salsa'], categorias: ['Abarrotes'], marcas: ['Hellmann’s', 'Ducal'] },
  { palabras: ['sal', 'pasta', 'espagueti', 'fideo', 'atun', 'sardina', 'avena', 'cereal', 'miel'], categorias: ['Abarrotes'] },
  { palabras: ['agua', 'jugo', 'gaseosa', 'refresco', 'cerveza', 'energizante', 'te'], categorias: ['Bebidas'], marcas: ['Coca-Cola', 'Pepsi', 'Salvavidas'] },
  { palabras: ['boquita', 'papalina', 'dulce', 'chicle', 'chocolate', 'bombon'], categorias: ['Boquitas y dulces'] },
  { palabras: ['leche', 'queso', 'crema', 'yogur', 'yogurt', 'huevo', 'mantequilla', 'requeson'], categorias: ['Lácteos y huevos'], marcas: ['Dos Pinos'] },
  { palabras: ['detergente', 'cloro', 'desinfectante', 'suavizante', 'lavaplatos', 'escoba', 'trapeador', 'esponja'], categorias: ['Limpieza'], marcas: ['Ariel', 'Fabuloso', 'Suavitel'] },
  { palabras: ['shampoo', 'champu', 'desodorante', 'jabon', 'rasuradora'], categorias: ['Higiene personal', 'Cuidado personal'], marcas: ['Palmolive', 'Dove', 'Protex'] },
  { palabras: ['salchicha', 'jamon', 'chorizo', 'mortadela', 'salami', 'longaniza'], categorias: ['Embutidos'], marcas: ['Toledo'] },
  { palabras: ['pan', 'galleta', 'tortilla'], categorias: ['Pan y galletas'], marcas: ['Bimbo', 'Gama'] },
  { palabras: ['panal', 'biberon', 'formula'], categorias: ['Bebé', 'Higiene personal'], marcas: ['Huggies', 'Pampers'] },
  { palabras: ['acetaminofen', 'paracetamol', 'ibuprofeno', 'aspirina', 'diclofenaco', 'naproxeno', 'ketorolaco'], categorias: ['Analgésicos'] },
  { palabras: ['amoxicilina', 'azitromicina', 'ciprofloxacina', 'cefalexina', 'ampicilina', 'doxiciclina'], categorias: ['Antibióticos'] },
  { palabras: ['vitamina', 'multivitaminico', 'calcio', 'zinc', 'hierro'], categorias: ['Vitaminas'] },
  { palabras: ['gasa', 'venda', 'curita', 'algodon', 'jeringa', 'esparadrapo', 'alcohol'], categorias: ['Material de curación'] },
  { palabras: ['tenis', 'deportivo'], categorias: ['Deportivo'] },
  { palabras: ['sandalia', 'chancla'], categorias: ['Sandalias'] },
  { palabras: ['cordon', 'plantilla', 'calcetin', 'betun'], categorias: ['Accesorios'] },
];

const MARCAS = [...new Set(REGLAS.flatMap((r) => r.marcas ?? []))];
const MAX_MARCAS = 3;
const LETRAS = 3;

const limpio = (t: string) => sinTildes(t).replace(/[^a-z0-9]+/g, ' ').trim();
// «galletas» → «galleta», «panes» → «pan»: basta con quitar el plural más común.
const formas = (p: string) => [p, p.replace(/s$/, ''), p.replace(/es$/, '')];
const palabrasDe = (t: string) => limpio(t).split(' ').filter(Boolean);
const contiene = (nombre: string, frase: string) => ` ${nombre} `.includes(` ${limpio(frase)} `);

function reglaDe(nombre: string): Regla | undefined {
  const texto = palabrasDe(nombre).flatMap(formas);
  return REGLAS.find((r) => r.palabras.some((p) => (p.includes(' ') ? contiene(limpio(nombre), p) : texto.includes(p))));
}

export interface Sugerencia {
  // Una categoría que la empresa ya tiene y le corresponde.
  categoriaId: string | null;
  // Una que le corresponde y todavía no existe.
  categoriaNueva: string | null;
  // Marca escrita dentro del nombre.
  marca: string;
  // Marcas habituales de ese tipo de producto.
  marcas: string[];
}

export function sugerirProducto(nombre: string, rubro: Rubro, categorias: Categoria[]): Sugerencia {
  const regla = reglaDe(nombre);
  const activas = categorias.filter((c) => !c.archivada);
  const palabras = palabrasDe(nombre).flatMap(formas);
  // Primero la que se llama como el producto («Aceites»), después la general («Abarrotes»).
  const propia = activas.find((c) => formas(limpio(c.nombre)).some((n) => n.length >= LETRAS && palabras.includes(n)))
    ?? regla?.categorias.map((r) => activas.find((c) => limpio(c.nombre) === limpio(r))).find(Boolean);
  const nueva = regla?.categorias.find((c) => rubro === 'otro' || SUGERIDAS[rubro].includes(c)) ?? null;
  const marca = MARCAS.find((m) => contiene(limpio(nombre), m)) ?? '';
  return { categoriaId: propia?.id ?? null, categoriaNueva: propia ? null : nueva, marca, marcas: (regla?.marcas ?? []).slice(0, MAX_MARCAS) };
}

// ACE-IDE-900: producto, marca y tamaño. Fácil de leer y de recordar.
export function codigosSugeridos(nombre: string, marca: string): string[] {
  const palabras = palabrasDe(nombre).filter((p) => !palabrasDe(marca).includes(p));
  const letras = (t = '') => t.slice(0, LETRAS).toUpperCase();
  const producto = letras(palabras.find((p) => /^[a-z]{3,}/.test(p)));
  if (!producto) return [];
  const deMarca = letras(limpio(marca).replace(/ /g, ''));
  const tamano = /\d+/.exec(palabras.join(' '))?.[0] ?? '';
  const armar = (...partes: string[]) => partes.filter(Boolean).join('-');
  return [...new Set([armar(producto, deMarca, tamano), armar(producto, tamano || '001')])];
}
