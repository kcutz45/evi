/**
 * supabaseErp.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cliente de Supabase del navegador, tipado con la base
 *            del ERP (types/supabaseErp.ts).
 *
 * POR QUÉ EXISTE: lib/supabase.ts está tipado con la base de EVI
 *            personal. Mientras conviven las dos (docs/ERP_APP.md,
 *            hasta la fase 8), los servicios del ERP usan este.
 *            createBrowserClient devuelve la misma instancia en el
 *            navegador: es la misma sesión, solo cambia el tipo.
 *
 * DEPENDE DE: lib/supabaseEnv.ts, types/supabaseErp.ts
 * USADO EN:   services/erp/*
 * ---------------------------------------------------------------
 */
import { createBrowserClient } from '@supabase/ssr';
import type { ErpDatabase } from '@/types/supabaseErp';
import { supabaseAnonKey, supabaseUrl } from './supabaseEnv';

export const supabaseErp = createBrowserClient<ErpDatabase>(supabaseUrl, supabaseAnonKey);
