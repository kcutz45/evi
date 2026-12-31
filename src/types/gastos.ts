/**
 * gastos.ts (tipos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Un gasto, los gastos fijos y lo que trae el mes.
 *
 * POR QUÉ EXISTE: El dueño quiere sus gastos fijos, variables y otros por
 *            cada negocio (30-dic-2026; supabase/erp/68_gastos.sql).
 *
 * USADO EN:   lib/gastos.ts, services/erp/gastoService.ts, components/erp/gastos/*
 * ---------------------------------------------------------------
 */
export type TipoGasto = 'fijo' | 'variable' | 'otro';

export interface CategoriaGasto { id: string; nombre: string; tipo: TipoGasto }

export interface Gasto {
  id: string;
  numero: string | null;
  descripcion: string;
  monto: number;
  fecha: string;
  categoria: string;
  tipo: TipoGasto;
  cuenta: string | null;
  comprobante: string | null;
  registro: string;
  anulado: boolean;
  motivoAnulacion: string | null;
}

// Egreso hecho desde Caja o Bancos: no lleva categoría.
export interface GastoSinClasificar { id: string; descripcion: string; monto: number; fecha: string }

export interface GastoFijo {
  id: string;
  nombre: string;
  monto: number;
  // Meses entre un pago y el siguiente.
  cada: number;
  vence: string;
  categoriaId: string;
  categoria: string;
}

// saldo: solo si quien mira puede verlo.
export interface CuentaGasto { id: string; nombre: string; tipo: string; saldo?: number }

export interface MesDeGastos {
  administra: boolean;
  veTodo: boolean;
  // Hay sueldos en el mes que quien mira no puede ver.
  sueldosOcultos: boolean;
  gastos: Gasto[];
  sinClasificar: GastoSinClasificar[];
  fijos: GastoFijo[];
  categorias: CategoriaGasto[];
  cuentas: CuentaGasto[];
}

// Lo escrito en los formularios. categoriaNueva: el nombre, si no eligió una.
export interface CategoriaElegida { tipo: TipoGasto; categoriaId: string; categoriaNueva: string | null }

export interface FormaGasto extends CategoriaElegida {
  monto: string;
  cuentaId: string;
  detalle: string;
  fecha: string;
  comprobante: string;
}

export interface FormaFijo extends CategoriaElegida {
  nombre: string;
  monto: string;
  vence: string;
  cada: number;
}

export interface FijoPorPagar { id: string; nombre: string; monto: number; vence: string }
