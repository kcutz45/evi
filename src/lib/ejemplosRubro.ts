/**
 * ejemplosRubro.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Los ejemplos en gris de los campos y las formas de venta que
 *            se ofrecen primero, según el rubro de la empresa.
 *
 * POR QUÉ EXISTE: Una farmacia no debe ver ejemplos de galletas ni una
 *            zapatería ejemplos de jarabes (dueño, 27-dic-2026).
 *
 * DEPENDE DE: types/erp.ts, types/catalogo.ts
 * USADO EN:   hooks/useEjemplos.ts
 * ---------------------------------------------------------------
 */
import type { TipoProducto } from '@/types/catalogo';
import type { Rubro } from '@/types/erp';

export interface EjemploProducto { nombre: string; marca: string; presentacion: string; trae: string }

interface EjemplosRubro {
  // Formas de venta habituales; las demás quedan detrás de «Ver otras formas».
  tipos: TipoProducto[];
  variante: string;
  categoria: string;
  // El de «Por unidad» sirve para los tipos sin ejemplo propio.
  porTipo: Partial<Record<TipoProducto, EjemploProducto>> & { presentacion: EjemploProducto };
}

const POR_PESO: EjemploProducto = { nombre: 'Frijol negro', marca: 'Cosecha local', presentacion: 'Quintal', trae: '100' };
const SERVICIO: EjemploProducto = { nombre: 'Envío a domicilio', marca: '', presentacion: 'Servicio', trae: '1' };
const MEDICAMENTO: EjemploProducto = { nombre: 'Acetaminofén 500 mg', marca: 'Genérico', presentacion: 'Blíster', trae: '10' };

const COMUNES = { peso: POR_PESO, servicio: SERVICIO, medicamento: MEDICAMENTO };

const EJEMPLOS: Record<Rubro, EjemplosRubro> = {
  abarroteria: {
    tipos: ['presentacion', 'peso'], variante: 'Chile limón', categoria: 'Bebidas',
    porTipo: { ...COMUNES, presentacion: { nombre: 'Aceite vegetal 900 ml', marca: 'Ideal', presentacion: 'Caja', trae: '12' } },
  },
  granos: {
    tipos: ['peso', 'presentacion'], variante: 'Primera calidad', categoria: 'Frijol',
    porTipo: { ...COMUNES, presentacion: { nombre: 'Harina de maíz 1 kg', marca: 'Maseca', presentacion: 'Fardo', trae: '10' } },
  },
  calzado: {
    tipos: ['presentacion'], variante: 'Talla 38 negro', categoria: 'Deportivo',
    porTipo: { ...COMUNES, presentacion: { nombre: 'Tenis urbano blanco', marca: 'Nacional', presentacion: 'Docena', trae: '12' } },
  },
  farmacia: {
    tipos: ['medicamento', 'presentacion'], variante: 'Sabor fresa', categoria: 'Analgésicos',
    porTipo: { ...COMUNES, presentacion: { nombre: 'Alcohol en gel 250 ml', marca: 'Genérico', presentacion: 'Caja', trae: '24' } },
  },
  otro: {
    tipos: ['presentacion', 'peso', 'servicio'], variante: 'Color azul', categoria: 'General',
    porTipo: { ...COMUNES, presentacion: { nombre: 'Cuaderno de 100 hojas', marca: 'Norma', presentacion: 'Paquete', trae: '10' } },
  },
};

export function ejemplosDe(rubro: Rubro): EjemplosRubro {
  return EJEMPLOS[rubro];
}

export function ejemploProducto(rubro: Rubro, tipo: TipoProducto | '' | null): EjemploProducto {
  const { porTipo } = EJEMPLOS[rubro];
  return (tipo ? porTipo[tipo] : undefined) ?? porTipo.presentacion;
}
