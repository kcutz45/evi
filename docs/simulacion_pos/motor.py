"""Motor de simulación del punto de venta (reglas de docs/ERP_PUNTO_VENTA_ESTUDIO.md §12b).
Todo en centavos y unidades enteras. La existencia «db» solo cambia al confirmar."""
import copy

LOCS = ['EXH', 'B1', 'B2', 'B3', 'TRAS']   # orden de recorrido

def catalogo():
    cat = {
        'g1': {'n': 'Golosina para dar a Q1', 'hab': 'd', 'pres': {'u': (1, 100), 'd': (12, 1000)}},
        'g2': {'n': 'Golosina para dar a Q2', 'hab': 'd', 'pres': {'u': (1, 200), 'd': (12, 2100)}},
        'cj': {'n': 'Coca Cola Jumbo 2.5 L', 'hab': None, 'pres': {'u': (1, 1650), 'b': (6, 9800)}},
    }
    var = {  # variante: (madre, costo centavos, existencia por ubicación)
        'tb': ('g1', 70, {'EXH': 40, 'B1': 200}),
        'tl': ('g1', 70, {'EXH': 8, 'B3': 100}),
        'sp': ('g1', 62, {'EXH': 30}),
        'dq': ('g1', 80, {'B2': 5, 'B3': 7}),     # ninguna ubicación tiene 12 sola
        'tb2': ('g2', 140, {'EXH': 24}),
        'cj': ('cj', 1300, {'EXH': 10, 'B3': 50}),
    }
    db = {v: {l: d[2].get(l, 0) for l in LOCS} for v, d in var.items()}
    return cat, var, db


class Venta:
    DEBOUNCE = 0.3

    def __init__(self, cat, var, db, modo='mostrador', pedido=None, reglas=None):
        self.cat, self.var, self.db = cat, var, db
        self.r = {'por_sabor': True, 'parte_ubicaciones': True, 'u_doble': True, 'debounce': True}
        if reglas: self.r.update(reglas)
        self.modo, self.pedido = modo, pedido or []   # pedido: [{'m','pk','qty'}]
        self.items, self.fijo, self.prox = [], {}, None   # prox: None | 'una' | 'fija'
        self.pend, self.toast, self.ult, self.seq = None, None, (None, -9), 0
        self.toques, self.avisos = 0, []

    # ---------- utilidades ----------
    def madre(self, v): return self.var[v][0]
    def f(self, m, pk): return self.cat[m]['pres'][pk][0]
    def usado(self, v, l): return sum(i['alloc'].get(l, 0) for i in self.items if i['v'] == v)
    def disp(self, v, l): return self.db[v][l] - self.usado(v, l)
    def disp_total(self, v): return sum(self.disp(v, l) for l in LOCS)

    def _asignar(self, v, n):
        """Saca n unidades en orden de recorrido. None si no alcanza."""
        if not self.r['parte_ubicaciones']:
            for l in LOCS:
                if self.disp(v, l) >= n: return {l: n}
            return None
        if self.disp_total(v) < n: return None
        a, falta = {}, n
        for l in LOCS:
            t = min(falta, self.disp(v, l))
            if t > 0: a[l] = t; falta -= t
            if falta == 0: return a
        return None

    def _agregar(self, v, pk):
        m = self.madre(v); n = self.f(m, pk)
        a = self._asignar(v, n)
        if a is None:
            self.avisos.append(f'no_alcanza:{v}:{self.disp_total(v)}<{n}')
            self.toast = None
            return 'no_alcanza'
        self.seq += 1
        it = {'id': self.seq, 'v': v, 'pk': pk, 'alloc': a}
        self.items.append(it); self.toast = it; self.pend = None
        return 'ok'

    # ---------- acciones del cajero (cada una cuenta un toque) ----------
    def escanear(self, v, t):
        self.toques += 1
        if self.r['debounce'] and self.ult[0] == v and t - self.ult[1] < self.DEBOUNCE:
            self.ult = (v, t); return 'rebote'
        self.ult = (v, t); m = self.madre(v)
        if self.modo == 'despacho':
            for ln in self.pedido:
                hechos = sum(1 for i in self.items if self.madre(i['v']) == ln['m'] and i['pk'] == ln['pk'])
                if ln['m'] == m and hechos < ln['qty']:
                    return self._agregar(v, ln['pk'])
            self.avisos.append(f'fuera_de_pedido:{v}'); return 'fuera_de_pedido'
        if self.prox:
            if self.prox == 'una': self.prox = None
            return self._agregar(v, 'u')
        pk = self.fijo.get(m) or self.cat[m]['hab']
        if pk is None:
            self.pend = v; self.toast = None; return 'pregunta'
        return self._agregar(v, pk)

    def elegir(self, pk, repetir=False):
        self.toques += 1 + (1 if repetir else 0)
        v = self.pend
        if v is None: return 'sin_pregunta'
        if repetir: self.fijo[self.madre(v)] = pk
        return self._agregar(v, pk)

    def tecla_u(self):
        self.toques += 1
        if self.r['u_doble'] and self.prox == 'una': self.prox = 'fija'
        elif self.prox: self.prox = None
        else: self.prox = 'una'

    def consultar(self, v):   # F3: no suma
        self.toques += 1
        return {'existencia': self.disp_total(v), 'precios': self.cat[self.madre(v)]['pres']}

    def era_unidad(self):
        self.toques += 1
        return self.cambiar(self.toast['id'], 'u', contar=False) if self.toast else 'sin_aviso'

    def deshacer(self):
        self.toques += 1
        if not self.toast: return 'sin_aviso'
        self.items.remove(self.toast); self.toast = None; return 'ok'

    def cambiar(self, item_id, pk, contar=True):
        """Cambia la presentación de UNA unidad del ticket (por sabor si la regla lo permite)."""
        if contar: self.toques += 1
        if self.modo == 'despacho' and self.r.get('despacho_sin_cambios', True):
            self.avisos.append('cambia_el_pedido'); return 'cambia_el_pedido'
        it = next((i for i in self.items if i['id'] == item_id), None)
        if not it: return 'no_existe'
        m = self.madre(it['v']); nuevo = self.f(m, pk); viejo = sum(it['alloc'].values())
        if nuevo < viejo:   # devuelve primero lo último del recorrido
            sobra = viejo - nuevo
            for l in reversed(LOCS):
                t = min(sobra, it['alloc'].get(l, 0))
                if t: it['alloc'][l] -= t; sobra -= t
            it['alloc'] = {l: q for l, q in it['alloc'].items() if q}
        elif nuevo > viejo:
            extra = self._asignar(it['v'], nuevo - viejo)
            if extra is None: self.avisos.append('cambio_sin_existencia'); return 'no_alcanza'
            for l, q in extra.items(): it['alloc'][l] = it['alloc'].get(l, 0) + q
        it['pk'] = pk; self.toast = None; return 'ok'

    def ultimo_de(self, m, pk, v=None):
        """Sin «por sabor», la línea solo sabe cambiar el último escaneado del madre."""
        c = [i for i in self.items if self.madre(i['v']) == m and i['pk'] == pk
             and (v is None or not self.r['por_sabor'] or i['v'] == v)]
        return c[-1]['id'] if c else None

    # ---------- precio (forma A) ----------
    def lineas(self):
        """Ticket agrupado: madre → presentación → sabores. Sueltas se cobran forma A."""
        out = []
        for m, md in self.cat.items():
            its = [i for i in self.items if self.madre(i['v']) == m]
            if not its: continue
            grande = max(md['pres'].items(), key=lambda kv: kv[1][0])
            for pk, (f, pr) in md['pres'].items():
                g = [i for i in its if i['pk'] == pk]
                if not g: continue
                n = len(g); sab = {}
                for i in g: sab[i['v']] = sab.get(i['v'], 0) + 1
                if pk == 'u' and grande[0] != 'u':
                    fg, pg = grande[1]
                    total = (n // fg) * pg + (n % fg) * pr
                else:
                    total = n * pr
                out.append({'m': m, 'pk': pk, 'n': n, 'sabores': sab, 'total': total})
        return out

    def total(self): return sum(l['total'] for l in self.lineas())

    def costo(self): return sum(self.var[i['v']][1] * sum(i['alloc'].values()) for i in self.items)

    def confirmar(self):
        for i in self.items:
            for l, q in i['alloc'].items():
                if self.db[i['v']][l] < q:
                    self.avisos.append('EXISTENCIA_INSUFICIENTE'); return 'rechazada'
        tot = self.total()
        for i in self.items:
            for l, q in i['alloc'].items(): self.db[i['v']][l] -= q
        self.items, self.fijo, self.prox, self.toast, self.pend = [], {}, None, None, None
        return tot
