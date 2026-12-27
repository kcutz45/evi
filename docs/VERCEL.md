# Montar EVI en Vercel

Guía para publicar la muestra. Las llaves las escribe el dueño, directo en Vercel: nunca en el código ni en un chat.

## 1. Preparar la base (Supabase → SQL Editor)

Correr en este orden, un archivo a la vez:

1. `supabase/erp/47_gerentes.sql` — permisos del Gerente, pantalla Gerentes y aviso de qué dato falló al entrar.
   Después, `supabase/erp/48_registro.sql` — registro de clientes, permisos del Dueño de cada empresa y guía de inicio.
2. `supabase/erp/muestras/farmacia.sql` — «Farmacia San Rafael (muestra)».
3. `supabase/erp/muestras/abarroteria.sql` — «Abarrotería El Buen Precio (muestra)».

4. `supabase/erp/53_cerrar_permisos.sql` — quita permisos que sobraban a quien no tiene sesión. No toca datos.

### Seguridad en Supabase (antes de publicar)

- [ ] Authentication → Sign In / Providers → Email: **Confirm email** activado. Contraseña mínima en **6** y sin exigir letras: el PIN del personal tiene 6 números.
- [ ] Authentication → Rate Limits: dejar el límite de inicios de sesión en 30 cada 5 minutos o menos.
- [ ] Advisors → Security Advisor: sin errores en rojo.
- [ ] Cuenta de Supabase, Vercel y GitHub del dueño con verificación en dos pasos.

## 2. Crear el proyecto

1. En vercel.com: **Add New → Project** e importar el repositorio `kcutz45/evi`. Vercel reconoce Next.js solo; no hay
   que cambiar el comando de compilación.
2. Antes de **Deploy**, en **Environment Variables**, agregar (los nombres exactos; los valores son los de `.env.local`):

| Nombre | Qué es |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Dirección del proyecto de Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Llave pública |
| `SUPABASE_SERVICE_ROLE_KEY` | Llave de servicio. Marcarla **Sensitive**. Sin ella no se pueden crear gerentes ni cambiar PIN |

La llave de servicio **nunca** lleva `NEXT_PUBLIC_` en el nombre: con ese prefijo llegaría al navegador de cualquiera.

## 3. Qué rama se publica

La rama de producción es `main`; el trabajo se hace en `erp/punto-venta`. Cada pull request que se une a `main`
(merge commit, no squash) publica solo.

Las direcciones de prueba (*preview*) que Vercel crea por rama suelen pedir cuenta de Vercel para abrirse. A los
clientes se les pasa la dirección de **producción**.

## 4. Decirle a Supabase la dirección nueva

En Supabase → **Authentication → URL Configuration**:

- **Site URL:** `https://<tu-proyecto>.vercel.app`
- **Redirect URLs:** agregar `https://<tu-proyecto>.vercel.app/**` (y dejar `http://localhost:3000/**`).

Sin esto, los correos de «confirmar cuenta» y «recuperar contraseña» llevan a la dirección equivocada: si la
dirección que pide la app no está en la lista, Supabase usa Site URL.

### Registro de clientes

Cada cliente crea su cuenta en `/registro`, confirma su correo y registra su empresa. Para que funcione bien:

1. Supabase → Authentication → Sign In / Providers → Email: dejar activado **Confirm email**.
2. Supabase → Authentication → SMTP Settings: configurar un correo propio. El de prueba de Supabase **solo envía a
   los miembros del proyecto** y unos 2 correos por hora: sin esto, un cliente real no puede registrarse.
3. Supabase → Authentication → Emails → Confirm signup: pegar `docs/correos/confirmar-cuenta.html`, con el asunto
   `{{ .Token }} es su código de EVI`. La plantilla envía un **código**, no un enlace.
4. Supabase → Authentication → Sign In / Providers → Email: **Email OTP Length** en 6.

El recorrido: `/registro` → «Revise su correo» → escribir el código → entra a la app. El contador para pedir otro
código no se reinicia al salir a leer el correo. Los correos anteriores con enlace siguen funcionando en `/auth/confirm`.

El dueño general ve todas las empresas registradas; cada cliente, únicamente la suya.

## 5. Dar acceso a cada gerente

1. Entrar con la cuenta del dueño → **Gerentes** → **+ Gerente** en la empresa.
2. Nombre, teléfono y PIN. El PIN se muestra una sola vez: pasárselo al gerente.
3. El gerente entra con teléfono y PIN; en ese dispositivo, después solo le pide el PIN.
4. El gerente agrega a su equipo en **Miembros** y le da permisos.

## 6. Revisar antes de mostrarla

- [ ] Entrar como dueño y ver las dos empresas de muestra en **Gerentes**.
- [ ] Crear un gerente de prueba y entrar con él desde un celular.
- [ ] Ese gerente ve **solo** su empresa.
- [ ] Abrir caja y hacer una venta.
- [ ] Equivocarse a propósito: en el teléfono y en el PIN; cada error sale en su campo.

## Para tener en cuenta

- Todas las empresas viven en **una** base, separadas por reglas de la propia base (RLS). La muestra usa la misma base
  que el trabajo real: lo que hagan los clientes de prueba queda en las empresas «(muestra)».
- Ocultar las muestras cuando ya no sirvan: `update public.companies set active = false where code in ('FARMA', 'ABARR');`
- El plan gratis de Vercel (Hobby) es para uso no comercial; al cobrar por el sistema hay que pasar a Pro.
