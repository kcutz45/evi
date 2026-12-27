-- =====================================================================
-- 55_formato_datos.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Cada empresa elige (1) cómo se escriben los nombres:
--            «Primera Letra», MAYÚSCULAS, minúsculas o como se escriban, y
--            (2) cómo es el código interno automático de sus productos:
--            letras al inicio, cantidad de dígitos y desde qué número empieza.
--
-- POR QUÉ EXISTE: Prueba con cliente del 27-dic-2026: unos productos quedaban
--            en mayúsculas y otros en minúsculas, y el código siempre era
--            P-000001. La regla vive en la base para que valga en toda
--            pantalla: producto nuevo, compra, venta rápida, clientes…
--
-- REGLAS:
--   - Se guarda en companies.settings->'data_format'. Sin elegir, todo
--     queda como hasta hoy.
--   - Solo rige para lo nuevo o lo que se renombre: no cambia lo guardado.
--   - Las presentaciones (Unidad, Caja x 24) no se tocan.
--   - El código automático salta los que ya existan.
--   - Lo cambia quien tiene config.editar (Dueño y Gerente).
--   - app.next_number sale de 09; si se vuelve a correr 09, correr este.
--   - Re-ejecutable.
--
-- DEPENDE DE: 01 a 54. PROBADO EN: tests/formato_datos.mjs
-- USADO EN:   services/erp/formatoDatosService.ts
-- =====================================================================

-- «Primera Letra» de una palabra: también después de guion, barra o paréntesis.
create or replace function app.title_word(p_word text)
returns text language plpgsql immutable set search_path = '' as $$
declare
  v_out  text := '';
  v_prev text := '-';
  v_char text;
begin
  foreach v_char in array regexp_split_to_array(lower(p_word), '') loop
    v_out := v_out || case when v_prev in ('-', '/', '(', '.', '"', '+', '&', '¿', '¡') then upper(v_char) else v_char end;
    v_prev := v_char;
  end loop;
  return v_out;
end;
$$;

create or replace function app.format_name(p_name text, p_mode text)
returns text language plpgsql immutable set search_path = '' as $$
declare
  v_name  text := trim(regexp_replace(p_name, '\s+', ' ', 'g'));
  v_caps  boolean := v_name = upper(v_name);   -- todo venía en mayúsculas
  v_words text[];
  w       text;
  l       text;
begin
  if p_name is null or p_mode is null or p_mode = 'libre' then
    return p_name;
  elsif p_mode = 'mayusculas' then
    return upper(v_name);
  elsif p_mode = 'minusculas' then
    return lower(v_name);
  end if;
  v_words := string_to_array(v_name, ' ');
  for i in 1 .. coalesce(array_length(v_words, 1), 0) loop
    w := v_words[i];
    l := lower(w);
    v_words[i] := case
      when i > 1 and l in ('de', 'del', 'la', 'las', 'el', 'los', 'y', 'con', 'sin', 'para', 'por', 'en', 'al', 'x') then l
      -- «Vitamina E» no es la conjunción: una letra sola queda como se escribió.
      when i > 1 and l in ('a', 'e', 'o') then w
      -- 500 mg, 5 ml, 250 mg/5 ml.
      when i > 1 and v_words[i - 1] ~ '(^|/)[0-9][0-9.,]*$'
           and split_part(l, '/', 1) in ('mg', 'mcg', 'g', 'kg', 'ml', 'l', 'lb', 'lbs', 'oz', 'cm', 'mm', 'm', 'un') then l
      when i > 1 and v_words[i - 1] ~ '(^|/)[0-9][0-9.,]*$' and l = 'ui' then 'UI'
      -- 500MG → 500mg; si ya venía mezclado (2L, 10mEq) se respeta.
      when w ~ '^[0-9]' then case when v_caps then l else w end
      when l ~ '^[a-z]{1,2}-?[0-9]+$' then upper(w)            -- B12, N95
      when l ~ '^([a-z]\.){2,}[a-z]?,?$' then upper(w)          -- S.A.
      when not v_caps and w = upper(w) and char_length(w) between 2 and 4 then w   -- USB
      else app.title_word(w) end;
  end loop;
  return array_to_string(v_words, ' ');
end;
$$;

create or replace function app.data_format(p_company uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(settings->'data_format', '{}'::jsonb) from public.companies where id = p_company;
$$;

-- Los campos a cuidar llegan como argumentos del disparador.
create or replace function app.format_names()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_mode  text := app.data_format(new.company_id)->>'nombres';
  v_new   jsonb;
  v_old   jsonb;
  v_patch jsonb := '{}'::jsonb;
  v_field text;
begin
  if v_mode is null or v_mode = 'libre' then
    return new;
  end if;
  v_new := to_jsonb(new);
  v_old := case when tg_op = 'UPDATE' then to_jsonb(old) else '{}'::jsonb end;
  foreach v_field in array tg_argv loop
    -- Cambiar el teléfono de un cliente no debe renombrarlo.
    if v_new->>v_field is distinct from v_old->>v_field then
      v_patch := v_patch || jsonb_build_object(v_field, app.format_name(v_new->>v_field, v_mode));
    end if;
  end loop;
  if v_patch <> '{}'::jsonb then
    new := jsonb_populate_record(new, v_patch);
  end if;
  return new;
end;
$$;

drop trigger if exists products_format_names on public.products;
create trigger products_format_names before insert or update on public.products
  for each row execute function app.format_names('name', 'brand', 'laboratory');
drop trigger if exists product_variants_format_names on public.product_variants;
create trigger product_variants_format_names before insert or update on public.product_variants
  for each row execute function app.format_names('name');
drop trigger if exists categories_format_names on public.categories;
create trigger categories_format_names before insert or update on public.categories
  for each row execute function app.format_names('name');
drop trigger if exists active_ingredients_format_names on public.active_ingredients;
create trigger active_ingredients_format_names before insert or update on public.active_ingredients
  for each row execute function app.format_names('name');
drop trigger if exists customers_format_names on public.customers;
create trigger customers_format_names before insert or update on public.customers
  for each row execute function app.format_names('name');
drop trigger if exists suppliers_format_names on public.suppliers;
create trigger suppliers_format_names before insert or update on public.suppliers
  for each row execute function app.format_names('name', 'contact_name');

-- ---------------------------------------------------------------------
-- Código interno del producto
-- ---------------------------------------------------------------------
create or replace function app.product_code(p_format jsonb, p_value bigint)
returns text language sql immutable set search_path = '' as $$
  select case when x.pre = '' then '' else x.pre || '-' end
         || lpad(p_value::text, greatest(x.dig, char_length(p_value::text)), '0')
    from (select coalesce(p_format->>'prefijo', 'P') as pre, coalesce((p_format->>'digitos')::int, 6) as dig) x;
$$;

-- El primer número, desde el que toca, cuyo código no use ya otro producto.
create or replace function app.free_product_number(p_company uuid, p_format jsonb, p_from bigint)
returns bigint language plpgsql stable set search_path = '' as $$
declare
  v_value bigint := p_from;
begin
  while exists (select 1 from public.product_variants
                 where company_id = p_company and sku = app.product_code(p_format, v_value)) loop
    v_value := v_value + 1;
  end loop;
  return v_value;
end;
$$;

-- Igual que en 09, salvo 'P' (producto), que usa el formato de la empresa.
create or replace function app.next_number(p_company uuid, p_doc_type text)
returns text language plpgsql set search_path = '' as $$
declare
  v_value  bigint;
  v_format jsonb;
begin
  insert into public.document_sequences (company_id, doc_type) values (p_company, p_doc_type)
  on conflict do nothing;
  update public.document_sequences set next_value = next_value + 1
   where company_id = p_company and doc_type = p_doc_type
  returning next_value - 1 into v_value;
  if p_doc_type <> 'P' then
    return p_doc_type || '-' || lpad(v_value::text, 6, '0');
  end if;
  v_format := app.data_format(p_company);
  v_value := app.free_product_number(p_company, v_format, v_value);
  update public.document_sequences set next_value = v_value + 1 where company_id = p_company and doc_type = 'P';
  return app.product_code(v_format, v_value);
end;
$$;

-- ---------------------------------------------------------------------
-- Lo que usa la pantalla
-- ---------------------------------------------------------------------
create or replace function public.get_data_format(p_company uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_format jsonb;
  v_next   bigint;
begin
  if auth.uid() is null or not app.is_member(p_company) then
    perform app.fail('SIN_PERMISO');
  end if;
  v_format := app.data_format(p_company);
  v_next := app.free_product_number(p_company, v_format, coalesce(
    (select next_value from public.document_sequences where company_id = p_company and doc_type = 'P'), 1));
  return jsonb_build_object('nombres', v_format->>'nombres', 'prefijo', coalesce(v_format->>'prefijo', 'P'),
    'digitos', coalesce((v_format->>'digitos')::int, 6), 'numero', v_next, 'siguiente', app.product_code(v_format, v_next));
end;
$$;

-- Cómo quedarán estos textos: lo que se muestra antes de guardar.
create or replace function public.preview_data_format(p_company uuid, p_texts text[])
returns text[] language plpgsql stable security definer set search_path = '' as $$
declare
  v_mode text;
begin
  if auth.uid() is null or not app.is_member(p_company) then
    perform app.fail('SIN_PERMISO');
  end if;
  if coalesce(array_length(p_texts, 1), 0) > 10 or char_length(array_to_string(p_texts, '')) > 2000 then
    perform app.fail('FORMATO_INVALIDO');
  end if;
  v_mode := app.data_format(p_company)->>'nombres';
  return array(select app.format_name(x.t, v_mode) from unnest(p_texts) with ordinality x(t, n) order by x.n);
end;
$$;

-- p_start: desde qué número sigue el código; null = donde va.
drop function if exists public.save_data_format(uuid, text, text, int);
create or replace function public.save_data_format(p_company uuid, p_names text, p_prefix text, p_digits int,
                                                   p_start bigint default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_prefix text := upper(trim(coalesce(p_prefix, '')));
  v_before jsonb;
  v_after  jsonb;
begin
  perform app.require_permission(p_company, 'config.editar');
  if p_names is null or p_names not in ('titulo', 'mayusculas', 'minusculas', 'libre')
     or v_prefix !~ '^[A-Z0-9]{0,6}$' or p_digits is null or p_digits not between 3 and 8
     or p_start not between 1 and 99999999 then
    perform app.fail('FORMATO_INVALIDO');
  end if;
  v_before := app.data_format(p_company);
  v_after := jsonb_build_object('nombres', p_names, 'prefijo', v_prefix, 'digitos', p_digits);
  update public.companies set settings = settings || jsonb_build_object('data_format', v_after) where id = p_company;
  if p_start is not null then
    insert into public.document_sequences (company_id, doc_type, next_value) values (p_company, 'P', p_start)
    on conflict (company_id, doc_type) do update set next_value = excluded.next_value;
    v_after := v_after || jsonb_build_object('desde', p_start);
  end if;
  perform app.audit(p_company, 'empresa.formato_datos', 'companies', p_company::text, v_before, v_after);
end;
$$;

revoke all on function app.title_word(text) from public, anon, authenticated;
revoke all on function app.format_name(text, text) from public, anon, authenticated;
revoke all on function app.data_format(uuid) from public, anon, authenticated;
revoke all on function app.format_names() from public, anon, authenticated;
revoke all on function app.product_code(jsonb, bigint) from public, anon, authenticated;
revoke all on function app.free_product_number(uuid, jsonb, bigint) from public, anon, authenticated;
revoke all on function app.next_number(uuid, text) from public, anon, authenticated;
revoke execute on function public.get_data_format(uuid) from public, anon;
grant execute on function public.get_data_format(uuid) to authenticated;
revoke execute on function public.preview_data_format(uuid, text[]) from public, anon;
grant execute on function public.preview_data_format(uuid, text[]) to authenticated;
revoke execute on function public.save_data_format(uuid, text, text, int, bigint) from public, anon;
grant execute on function public.save_data_format(uuid, text, text, int, bigint) to authenticated;

notify pgrst, 'reload schema';
