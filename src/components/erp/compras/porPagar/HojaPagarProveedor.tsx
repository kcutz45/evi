/**
 * HojaPagarProveedor.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Hoja «Pagar a {proveedor}» en pasos: cuánto, de dónde sale,
 *            qué facturas cubre y revisar. Si pasa el límite, pide permiso
 *            al Dueño y espera en la misma hoja; si se cierra esperando, avisa antes.
 *
 * POR QUÉ EXISTE: Entrega B de docs/ERP_CUENTAS_POR_PAGAR.md. Se abre desde
 *            /compras/por-pagar y desde la cuenta del proveedor; guardar lo
 *            hace hooks/usePagarProveedor.ts (pay_supplier).
 *
 * DEPENDE DE: components/ui (Hoja, Button), hooks/usePagarProveedor.ts,
 *             lib/pagoProveedor.ts, lib/pagos.ts, lib/porPagar.ts,
 *             PasosPagoProveedor.tsx, RevisarPagoProveedor.tsx,
 *             fondos/SolicitarFondos.tsx
 * USADO EN:   app/(erp)/compras/por-pagar/page.tsx,
 *             app/(erp)/compras/por-pagar/[id]/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { SolicitarFondos } from '@/components/erp/fondos/SolicitarFondos';
import { VacioErp } from '@/components/erp/VacioErp';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { useFaltantesProveedor } from '@/hooks/useFaltantes';
import { usePagarProveedor } from '@/hooks/usePagarProveedor';
import { hoyGT } from '@/lib/dates';
import { formatCurrency, leerMonto } from '@/lib/formatCurrency';
import { faltaEnPaso, formaInicial, repartoDe, validarPagoProveedor, type CreditoAPagar, type FormaPagoProveedor } from '@/lib/pagoProveedor';
import { cambiarCuenta, pagoInicial } from '@/lib/pagos';
import { totalVencido } from '@/lib/porPagar';
import type { DatosPago } from '@/types/facturas';
import type { DocumentoPorPagar } from '@/types/porPagar';
import { PasoCuenta, PasoFacturas, PasoMonto } from './PasosPagoProveedor';
import { AvisoCerrarEsperando, EsperandoPermiso, PagoListo, PedirPermisoPago, ResumenPago } from './RevisarPagoProveedor';

export interface HojaPagarProveedorProps {
  companyId: string;
  proveedorId: string;
  nombre: string;
  /** Al pagar una compra en particular: abre con su saldo y va solo a ella. */
  credito?: CreditoAPagar;
  onCerrar: () => void;
  /** Se llama después de guardar el pago, para recargar la lista o la cuenta. */
  onPagado: () => void;
}

const TITULOS = ['Monto del pago', 'Cuenta de origen', 'Facturas a pagar', 'Revisar y pagar'];
const ULTIMO = TITULOS.length - 1;

function Aviso({ texto }: { texto: string | null }) {
  if (!texto) return null;
  return <p role="alert" className="rounded-tile bg-gold-soft px-3.5 py-2 text-sm font-medium text-gold-ink ring-1 ring-gold-dark/20">{texto}</p>;
}

// Lo que no llegó y quedó a favor (61_faltantes_proveedor.sql): conviene usarlo antes de pagar.
function AvisoSaldo({ companyId, proveedorId }: { companyId: string; proveedorId: string }) {
  const { saldo } = useFaltantesProveedor(companyId, proveedorId, true);
  if (saldo <= 0) return null;
  return <p className="rounded-tile bg-mint-soft px-3.5 py-2.5 text-sm font-medium text-mint-ink dark:text-mint-dark">Tiene {formatCurrency(saldo)} a favor. Puede usarlo desde la cuenta del proveedor.</p>;
}

export function HojaPagarProveedor({ companyId, proveedorId, nombre, credito, onCerrar, onPagado }: HojaPagarProveedorProps) {
  const p = usePagarProveedor(companyId, proveedorId);
  const [paso, setPaso] = useState(0);
  const [forma, setForma] = useState<FormaPagoProveedor>(() => formaInicial(credito));
  const [falta, setFalta] = useState<string | null>(null);
  const [avisoCierre, setAvisoCierre] = useState(false);
  const cuentas = p.data.cuentas;
  const docs = p.data.cuenta?.pendientes ?? [];
  const pago = forma.pago.cuentaId ? forma.pago : pagoInicial(cuentas);
  const formaLista = { ...forma, pago };
  const validado = validarPagoProveedor(proveedorId, formaLista, docs, p.debe);

  const cambiar = (c: Partial<FormaPagoProveedor>) => { setFalta(null); setForma((f) => ({ ...f, pago, ...c })); };
  const cambiarPago = (c: Partial<DatosPago>) => cambiar({ pago: c.cuentaId ? cambiarCuenta(pago, cuentas, c.cuentaId) : { ...pago, ...c } });
  const cerrarPagado = () => { onPagado(); onCerrar(); };
  const siguiente = () => {
    if (p.enviando) return;
    if (paso === ULTIMO) { if (validado.ok) void p.pagar(validado.datos); return; }
    const error = faltaEnPaso(paso, proveedorId, formaLista, docs, p.debe);
    setFalta(error);
    if (!error) setPaso(paso + 1);
  };
  // Esperando el permiso, cerrar lo desperdicia: primero se avisa.
  const mostrarAviso = avisoCierre && p.fase === 'esperando';
  const intentarCerrar = () => { if (p.enviando) return; if (mostrarAviso || p.fase !== 'esperando') onCerrar(); else setAvisoCierre(true); };
  const atras = () => { setFalta(null); p.volver(); setPaso(Math.max(0, paso - 1)); };

  if (p.fase === 'pagado' && validado.ok) {
    return <Hoja titulo={`Pagar a ${nombre}`} onCerrar={cerrarPagado}><PagoListo monto={validado.datos.monto} nombre={nombre} onCerrar={cerrarPagado} /></Hoja>;
  }
  return (
    <Hoja titulo={`Pagar a ${nombre}`} subtitulo={`Paso ${paso + 1} de ${TITULOS.length} · ${TITULOS[paso]}`} tamano="medio"
      onCerrar={intentarCerrar} onEnviar={p.fase === 'formulario' ? siguiente : undefined}>
      <Cuerpo p={p} nombre={nombre} paso={paso} forma={formaLista} docs={docs} hoy={hoyGT()} validado={validado} credito={credito}
        onCambiar={cambiar} onCambiarPago={cambiarPago} />
      {paso === 0 && <AvisoSaldo companyId={companyId} proveedorId={proveedorId} />}
      <Aviso texto={falta ?? p.errorPago} />
      {mostrarAviso
        ? <AvisoCerrarEsperando onSeguir={() => setAvisoCierre(false)} onCerrar={onCerrar} />
        : <Pie p={p} paso={paso} validado={validado} onAtras={atras} onSiguiente={siguiente} />}
    </Hoja>
  );
}

type EstadoHoja = ReturnType<typeof usePagarProveedor>;
type Validado = ReturnType<typeof validarPagoProveedor>;

function Cuerpo({ p, nombre, paso, forma, docs, hoy, validado, credito, onCambiar, onCambiarPago }: {
  p: EstadoHoja; nombre: string; paso: number; forma: FormaPagoProveedor; docs: DocumentoPorPagar[];
  hoy: string; validado: Validado; credito?: CreditoAPagar; onCambiar: (c: Partial<FormaPagoProveedor>) => void; onCambiarPago: (c: Partial<DatosPago>) => void;
}) {
  if (p.isLoading && !p.data.cuenta) {
    return <p className="flex items-center justify-center gap-2 py-8 text-sm text-muted"><Loader2 size={18} className="animate-spin" aria-hidden /> Cargando el saldo…</p>;
  }
  if (p.error) return <div className="flex flex-col gap-2"><Aviso texto={p.error} /><Button variant="soft" onClick={p.recargar}>Reintentar</Button></div>;
  if (docs.length === 0) return <VacioErp compacto mensaje="Este proveedor no tiene saldo pendiente." />;
  if (paso === 0) return <PasoMonto monto={forma.monto} debe={p.debe} vencido={totalVencido(docs, hoy)} onMonto={(monto) => onCambiar({ monto, reparto: repartoDe(credito, monto) })} />;
  if (paso === 1) return <PasoCuenta cuentas={p.data.cuentas} pago={forma.pago} onCambiar={onCambiarPago} />;
  if (paso === 2) {
    return <PasoFacturas docs={docs} hoy={hoy} monto={leerMonto(forma.monto) ?? 0} reparto={forma.reparto} onReparto={(reparto) => onCambiar({ reparto })} />;
  }
  if (!validado.ok) return null;
  const cuenta = p.data.cuentas.find((c) => c.id === forma.pago.cuentaId)?.nombre ?? '';
  return (
    <div className="flex flex-col gap-3">
      <ResumenPago datos={validado.datos} docs={docs} cuenta={cuenta} />
      {p.sinFondos && <SolicitarFondos cuentaId={validado.datos.cuentaId} monto={validado.datos.monto} motivo={`Pago a ${nombre}`} proveedorId={validado.datos.proveedorId} />}
      {p.fase === 'permiso' && <PedirPermisoPago enviando={p.enviando} onPedir={(m) => void p.pedirPermiso(validado.datos, m)} />}
      {p.fase === 'esperando' && <EsperandoPermiso />}
    </div>
  );
}

function Pie({ p, paso, validado, onAtras, onSiguiente }: {
  p: EstadoHoja; paso: number; validado: Validado; onAtras: () => void; onSiguiente: () => void;
}) {
  if ((p.data.cuenta?.pendientes.length ?? 0) === 0) return null;
  const texto = p.fase === 'esperando' ? 'Ya aprobó: pagar' : paso === ULTIMO ? 'Pagar' : 'Siguiente';
  // Esperando permiso no se cambia el pago: el permiso es para este monto y estas facturas.
  return (
    <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
      <Button variant="ghost" onClick={onAtras} disabled={paso === 0 || p.enviando || p.fase === 'esperando'}>
        {p.fase === 'permiso' ? 'Cambiar el pago' : 'Atrás'}
      </Button>
      {p.fase !== 'permiso' && (
        <Button type={p.fase === 'formulario' ? 'submit' : 'button'} onClick={p.fase === 'esperando' ? onSiguiente : undefined}
          disabled={p.enviando || (paso === ULTIMO && !validado.ok)}>
          {p.enviando ? 'Guardando…' : texto}
        </Button>
      )}
    </div>
  );
}
