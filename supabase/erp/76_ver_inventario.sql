-- =====================================================================
-- 76_ver_inventario.sql — EVI ERP
-- PROPÓSITO: Permiso «Ver inventario»: separa ver las existencias de
--            cambiarlas, y la base deja de entregarlas a quien no lo tiene.
--
-- POR QUÉ EXISTE: Pedido del dueño (31-dic-2026): ajustar más los permisos de
--            cada persona. Antes cualquier miembro leía todas las existencias.
--
-- CORRER ANTES de publicar la app que lo usa: sin el permiso en la base, la
--            app nueva ocultaría Inventario a quien hoy lo ve.
--
-- DECISIONES:
--   - Todos los puestos lo traen: al correrlo nadie pierde nada. Se quita por
--     persona, en Permisos.
--   - Quien ajusta, traslada, cuenta, pide, recibe o ve reportes necesita las
--     existencias para hacerlo: las ve por ese permiso.
--   - Las salidas por venta se siguen leyendo: el ticket dice de dónde salió.
--   - El punto de venta sigue mostrando si hay: usa sus propias funciones.
--   - Re-ejecutable. Si se vuelve a correr 12, correr este otra vez.
--
-- DEPENDE DE: 73_ver_costos.sql, 75_permisos_por_persona.sql
-- USADO EN:   lib/existencias.ts repite la lista de app.stock_permissions().
-- PROBADO EN: tests/ver_inventario.mjs
-- =====================================================================

insert into public.permissions (code, description)
values ('inventario.ver', 'Ver existencias y movimientos de inventario')
on conflict do nothing;
insert into public.role_permissions (role_code, permission_code)
select code, 'inventario.ver' from public.roles
on conflict do nothing;

create or replace function app.stock_permissions()
returns text[] language sql immutable set search_path = '' as $$
  select array['inventario.ver', 'inventario.ajustar', 'inventario.trasladar', 'inventario.contar',
               'inventario.inicial', 'compra.pedir', 'compra.recibir', 'reportes.ver'];
$$;
revoke all on function app.stock_permissions() from public, anon;
grant execute on function app.stock_permissions() to authenticated;

do $$
declare
  t text;
begin
  foreach t in array array['stock_levels', 'open_packages', 'inventory_documents', 'stock_counts'] loop
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (company_id in (select app.companies_with(app.stock_permissions())))', t || '_read', t);
  end loop;
end;
$$;

drop policy if exists stock_moves_read on public.stock_moves;
create policy stock_moves_read on public.stock_moves for select to authenticated
  using (company_id in (select app.companies_with(app.stock_permissions()))
         or (document_type = 'sale' and app.is_member(company_id)));

-- Las líneas se ven si se ve su documento, que ya filtra arriba.
drop policy if exists inventory_document_lines_read on public.inventory_document_lines;
create policy inventory_document_lines_read on public.inventory_document_lines for select to authenticated
  using (exists (select 1 from public.inventory_documents p where p.id = document_id));
drop policy if exists stock_count_lines_read on public.stock_count_lines;
create policy stock_count_lines_read on public.stock_count_lines for select to authenticated
  using (exists (select 1 from public.stock_counts p where p.id = count_id));

notify pgrst, 'reload schema';
