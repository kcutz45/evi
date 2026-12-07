"""Corre los casos de rotura con las reglas v1 (§12b tal como está) y v2 (rediseño)."""
import copy, random, sys
from motor import Venta, catalogo, LOCS

V1 = {'por_sabor': False, 'parte_ubicaciones': False, 'u_doble': False, 'debounce': True}
V2 = {'por_sabor': True, 'parte_ubicaciones': True, 'u_doble': True, 'debounce': True}

class Reloj:
    def __init__(self): self.t = 0.0
    def __call__(self, dt=1.0): self.t += dt; return self.t

def vendidos(v):
    out = {}
    for i in v.items: out[i['v']] = out.get(i['v'], 0) + sum(i['alloc'].values())
    return out

CASOS = []
def caso(cid, desc, max_toques_por_articulo=None):
    def deco(fn): CASOS.append((cid, desc, fn, max_toques_por_articulo)); return fn
    return deco

# Cada caso devuelve (venta, total_esperado, vendidos_esperados, articulos, extra_ok)
@caso('R01', 'Coca: 2 bandejas y luego 1 unidad (pregunta cada vez)')
def _(r):
    c, var, db = catalogo(); v = Venta(c, var, db, reglas=r); t = Reloj()
    for pk in ('b', 'b', 'u'): v.escanear('cj', t()); v.elegir(pk)
    return v, 2*9800 + 1650, {'cj': 13}, 3, True

@caso('R01b', 'Coca: bandeja con «repetir», otra bandeja, luego U + unidad')
def _(r):
    c, var, db = catalogo(); v = Venta(c, var, db, reglas=r); t = Reloj()
    v.escanear('cj', t()); v.elegir('b', repetir=True); v.escanear('cj', t()); v.tecla_u(); v.escanear('cj', t())
    return v, 2*9800 + 1650, {'cj': 13}, 3, True

@caso('R02', 'Docena Barbacoa + docena Limón + 3 Barbacoa sueltas', 2.0)
def _(r):
    c, var, db = catalogo(); v = Venta(c, var, db, reglas=r); t = Reloj()
    v.escanear('tb', t()); v.escanear('tl', t())
    for _ in range(3): v.tecla_u(); v.escanear('tb', t())
    return v, 2000 + 300, {'tb': 15, 'tl': 12}, 5, True

@caso('R03', 'Escanea docena pero el cliente quería 1 unidad → «Era unidad»')
def _(r):
    c, var, db = catalogo(); v = Venta(c, var, db, reglas=r); t = Reloj()
    v.escanear('tb', t()); v.era_unidad()
    return v, 100, {'tb': 1}, 1, True

@caso('R04', 'Cajero nuevo: cada suma muestra el aviso con la presentación')
def _(r):
    c, var, db = catalogo(); v = Venta(c, var, db, reglas=r); t = Reloj()
    v.escanear('tb', t()); visible = v.toast is not None and v.toast['pk'] == 'd'
    v.era_unidad()
    return v, 100, {'tb': 1}, 1, visible

@caso('R05', 'Rebote del lector (dos lecturas en 0.1 s) cuenta una')
def _(r):
    c, var, db = catalogo(); v = Venta(c, var, db, reglas=r)
    v.escanear('tb', 1.0); v.escanear('tb', 1.1)
    return v, 1000, {'tb': 12}, 1, True

@caso('R05b', 'Pasó la bolsita dos veces a propósito (0.8 s) y deshace una')
def _(r):
    c, var, db = catalogo(); v = Venta(c, var, db, reglas=r)
    v.escanear('tb', 1.0); v.escanear('tb', 1.8); v.deshacer()
    return v, 1000, {'tb': 12}, 1, True

@caso('R07', '10 golosinas sueltas de varios sabores (no docenas)', 1.5)
def _(r):
    c, var, db = catalogo(); v = Venta(c, var, db, reglas=r); t = Reloj()
    sab = ['tb', 'tl', 'sp', 'tb', 'tl', 'sp', 'tb', 'tl', 'sp', 'tb']
    if r['u_doble']:
        v.tecla_u(); v.tecla_u()
        for s in sab: v.escanear(s, t())
        v.tecla_u()
    else:
        for s in sab: v.tecla_u(); v.escanear(s, t())
    return v, 1000, {'tb': 4, 'tl': 3, 'sp': 3}, 10, True

@caso('R10', 'Despacho: pedido «2 docenas de Q1»; escanea 3 sabores (el 3.º sobra)')
def _(r):
    c, var, db = catalogo(); t = Reloj()
    v = Venta(c, var, db, modo='despacho', pedido=[{'m': 'g1', 'pk': 'd', 'qty': 2}], reglas=r)
    v.escanear('tb', t()); v.escanear('tl', t()); res = v.escanear('sp', t())
    return v, 2000, {'tb': 12, 'tl': 12}, 2, res == 'fuera_de_pedido'

@caso('R11', '3 docenas (Barbacoa, Limón, Picante); el Limón era 1 unidad')
def _(r):
    c, var, db = catalogo(); v = Venta(c, var, db, reglas=r); t = Reloj()
    for s in ('tb', 'tl', 'sp'): v.escanear(s, t())
    v.cambiar(v.ultimo_de('g1', 'd', v='tl'), 'u')
    return v, 2000 + 100, {'tb': 12, 'tl': 1, 'sp': 12}, 3, True

@caso('R12', 'La presentación fija no pasa a la venta siguiente')
def _(r):
    c, var, db = catalogo(); v = Venta(c, var, db, reglas=r); t = Reloj()
    v.escanear('cj', t()); v.elegir('b', repetir=True); v.confirmar()
    res = v.escanear('cj', t())
    return v, 0, {}, 1, res == 'pregunta'

@caso('R13', 'Limón: 8 en Exhibición, 100 en Bodega 3 → la docena sale igual')
def _(r):
    c, var, db = catalogo(); v = Venta(c, var, db, reglas=r); t = Reloj()
    v.escanear('tl', t())
    return v, 1000, {'tl': 12}, 1, True

@caso('R14', 'Quesitos: 5 en Bodega 2 y 7 en Bodega 3 (ninguna tiene 12 sola)')
def _(r):
    c, var, db = catalogo(); v = Venta(c, var, db, reglas=r); t = Reloj()
    v.escanear('dq', t())
    return v, 1000, {'dq': 12}, 1, True

@caso('R14b', 'Quesitos: ya no completa docena → avisa y se venden como unidades')
def _(r):
    c, var, db = catalogo(); db['dq'] = {l: 0 for l in LOCS}; db['dq']['B2'] = 5
    v = Venta(c, var, db, reglas=r); t = Reloj()
    res = v.escanear('dq', t()); v.tecla_u(); v.escanear('dq', t())
    return v, 100, {'dq': 1}, 1, res == 'no_alcanza'

@caso('R15', 'Coca fija en bandeja no afecta a las golosinas')
def _(r):
    c, var, db = catalogo(); v = Venta(c, var, db, reglas=r); t = Reloj()
    v.escanear('cj', t()); v.elegir('b', repetir=True); v.escanear('tb', t())
    return v, 9800 + 1000, {'cj': 6, 'tb': 12}, 2, True

@caso('R19', 'Consultar precio (F3) no suma al ticket')
def _(r):
    c, var, db = catalogo(); v = Venta(c, var, db, reglas=r)
    v.consultar('tb')
    return v, 0, {}, 0, True

@caso('R20', 'Una venta de mostrador y un despacho a la vez no se mezclan')
def _(r):
    c, var, db = catalogo(); t = Reloj()
    a = Venta(c, var, db, reglas=r); b = Venta(c, var, db, modo='despacho', pedido=[{'m': 'cj', 'pk': 'u', 'qty': 1}], reglas=r)
    a.escanear('cj', t()); a.elegir('b', repetir=True); b.escanear('cj', t())
    return b, 1650, {'cj': 1}, 1, sum(a.items[0]['alloc'].values()) == 6

@caso('S04', '14 golosinas sueltas variadas = Q12.00 (forma A)', 1.5)
def _(r):
    c, var, db = catalogo(); v = Venta(c, var, db, reglas=r); t = Reloj()
    sab = ['tb', 'tl', 'sp'] * 4 + ['tb', 'tl']
    if r['u_doble']:
        v.tecla_u(); v.tecla_u()
        for s in sab: v.escanear(s, t())
    else:
        for s in sab: v.tecla_u(); v.escanear(s, t())
    return v, 1200, {'tb': 5, 'tl': 5, 'sp': 4}, 14, True

@caso('S04b', '6 Coca sueltas se cobran como bandeja (Q98.00, forma A)')
def _(r):
    c, var, db = catalogo(); v = Venta(c, var, db, reglas=r); t = Reloj()
    for _ in range(6): v.escanear('cj', t()); v.elegir('u')
    return v, 9800, {'cj': 6}, 6, True

@caso('S09', 'Golosina de Q2 no se mezcla con la de Q1')
def _(r):
    c, var, db = catalogo(); v = Venta(c, var, db, reglas=r); t = Reloj()
    v.escanear('tb', t()); v.escanear('tb2', t())
    ls = v.lineas()
    return v, 1000 + 2100, {'tb': 12, 'tb2': 12}, 2, len(ls) == 2

@caso('S21', 'Dos cajas venden el último Limón: la 2.ª es rechazada y conserva el ticket')
def _(r):
    c, var, db = catalogo(); db['tl'] = {l: 0 for l in LOCS}; db['tl']['EXH'] = 12
    a = Venta(c, var, db, reglas=r); b = Venta(c, var, db, reglas=r)
    a.escanear('tl', 1); b.escanear('tl', 1)
    ok1 = a.confirmar() == 1000; ok2 = b.confirmar() == 'rechazada'
    return b, 1000, {'tl': 12}, 1, ok1 and ok2 and db['tl']['EXH'] == 0

@caso('S22', 'Cambiar unidad → bandeja sin existencia suficiente avisa')
def _(r):
    c, var, db = catalogo(); db['cj'] = {l: 0 for l in LOCS}; db['cj']['EXH'] = 3
    v = Venta(c, var, db, reglas=r); t = Reloj()
    v.escanear('cj', t()); v.elegir('u'); res = v.cambiar(v.items[0]['id'], 'b')
    return v, 1650, {'cj': 1}, 1, res == 'no_alcanza'

@caso('S02', 'Costo real por sabor: docena Barbacoa + docena Picante')
def _(r):
    c, var, db = catalogo(); v = Venta(c, var, db, reglas=r); t = Reloj()
    v.escanear('tb', t()); v.escanear('sp', t())
    return v, 2000, {'tb': 12, 'sp': 12}, 2, v.costo() == 12*70 + 12*62

def correr(nombre, reglas):
    fallas = []
    print(f'\n=== {nombre} ===')
    for cid, desc, fn, lim in CASOS:
        v, tot, vend, arts, extra = fn(dict(reglas))
        ok_tot = v.total() == tot; ok_v = vendidos(v) == vend
        rapido = True
        if lim and arts: rapido = v.toques / arts <= lim
        ok = ok_tot and ok_v and extra and rapido
        motivo = [] if ok else [m for m, b in (('total', ok_tot), ('existencia', ok_v), ('regla', extra), ('lento', rapido)) if not b]
        print(f"{'PASA ' if ok else 'FALLA'} {cid:5} {desc}" + ('' if ok else f'  ← {",".join(motivo)} (total {v.total()} vs {tot}, toques {v.toques})'))
        if not ok: fallas.append(cid)
    return fallas

def fuzz(reglas, n=20000, semilla=7):
    rnd = random.Random(semilla); errores = 0
    for k in range(n):
        c, var, db = catalogo(); ini = copy.deepcopy(db)
        modo = rnd.choice(['mostrador', 'despacho'])
        ped = [{'m': rnd.choice(['g1', 'cj']), 'pk': rnd.choice(['u', 'd', 'b']), 'qty': rnd.randint(1, 4)}]
        ped = [p for p in ped if p['pk'] in c[p['m']]['pres']]
        v = Venta(c, var, db, modo=modo, pedido=ped, reglas=reglas); t = 0.0
        for _ in range(rnd.randint(1, 40)):
            t += rnd.choice([0.05, 0.5, 1, 2]); op = rnd.random()
            try:
                if op < .45: v.escanear(rnd.choice(list(var)), t)
                elif op < .55 and v.pend: v.elegir(rnd.choice(list(c[v.madre(v.pend)]['pres'])), rnd.random() < .3)
                elif op < .62: v.tecla_u()
                elif op < .70: v.era_unidad()
                elif op < .76: v.deshacer()
                elif op < .84 and v.items:
                    it = rnd.choice(v.items); v.cambiar(it['id'], rnd.choice(list(c[v.madre(it['v'])]['pres'])))
                elif op < .88: v.consultar(rnd.choice(list(var)))
                elif op < .92:
                    antes = copy.deepcopy(v.db); asig = copy.deepcopy(v.items); res = v.confirmar()
                    if res != 'rechazada':
                        for i in asig:
                            for l, q in i['alloc'].items(): antes[i['v']][l] -= q
                        assert antes == v.db, 'conservación al confirmar'
                        assert not v.fijo and v.prox is None, 'modo quedó pegado'
                # invariantes
                for i in v.items:
                    assert sum(i['alloc'].values()) == v.f(v.madre(i['v']), i['pk']), 'asignación ≠ factor'
                for vv in var:
                    for l in LOCS: assert v.disp(vv, l) >= 0, 'existencia negativa'
                ls = v.lineas()
                assert sum(x['n'] for x in ls) == len(v.items), 'ticket no cuadra con líneas'
                assert all(sum(x['sabores'].values()) == x['n'] for x in ls), 'sabores no suman'
                assert v.total() >= 0
                if v.modo == 'despacho':
                    for p in v.pedido:
                        hechos = sum(1 for i in v.items if v.madre(i['v']) == p['m'] and i['pk'] == p['pk'])
                        # cambiar la presentación en despacho puede sacar la línea del pedido: se permite, pero no exceder
                        assert hechos <= p['qty'], 'despacho pasó lo pedido'
            except AssertionError as e:
                errores += 1
                if errores <= 3: print('  invariante rota:', e, '· secuencia', k)
                break
    print(f'Pruebas al azar: {n} ventas, {errores} con invariantes rotas')
    return errores

if __name__ == '__main__':
    f1 = correr('Reglas v1 (§12b tal como está)', V1)
    f2 = correr('Reglas v2 (rediseño)', V2)
    e2 = fuzz(V2)
    print(f'\nResumen: v1 falla {len(f1)} {f1} · v2 falla {len(f2)} {f2} · azar v2 {e2} errores')
