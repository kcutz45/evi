/**
 * tailwind.config.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Sistema de diseño de EVI expresado como clases.
 *
 * POR QUÉ EXISTE: Los componentes solo usan clases (bg-primary,
 *            rounded-card...). Los valores viven aquí y en
 *            src/styles/tokens.ts, nunca sueltos en el JSX.
 * ---------------------------------------------------------------
 */
import type { Config } from 'tailwindcss';
import { colors } from './src/styles/tokens';

const config: Config = {
  // Modo oscuro por clase: lib/tema.ts pone .dark en <html>.
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors,
      // Inter (estilo Vercel/Apple): tracking ligeramente negativo en
      // titulares para precisión geométrica y mono para SKU/códigos.
      // bajo: celular acostado. Con tan poca altura, teclado y monto no caben
      // uno sobre otro y se ponen lado a lado.
      // mouse: PC con teclado; ahí se muestran las ayudas de teclado.
      screens: { bajo: { raw: '(max-height: 520px)' }, mouse: { raw: '(hover: hover) and (pointer: fine)' } },
      letterSpacing: { tighter: '-0.04em', tight: '-0.025em', normal: '-0.011em' },
      fontFamily: {
        sans: ['var(--font-sans)', '-apple-system', 'BlinkMacSystemFont', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      borderRadius: {
        card: '16px',
        tile: '10px',
        sheet: '20px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(0,0,0,0.04), 0 1px 1px rgba(0,0,0,0.02)',
        float: '0 16px 40px rgba(0,0,0,0.12), 0 2px 6px rgba(0,0,0,0.06)',
        'glow-primary': '0 1px 2px rgba(0,0,0,0.08)',
        'glow-mint': '0 1px 2px rgba(0,0,0,0.08)',
      },
      backgroundImage: {
        // Acceso: azul de marca con un brillo menta arriba y uno cálido abajo.
        acceso: `radial-gradient(70% 55% at 0% 0%, ${colors.mint.DEFAULT}8C 0%, transparent 100%), radial-gradient(75% 60% at 100% 100%, ${colors.gold.DEFAULT}73 0%, transparent 100%), linear-gradient(160deg, ${colors.primary.DEFAULT} 0%, ${colors.primary.deep} 100%)`,
        hero: `linear-gradient(160deg, ${colors.primary.DEFAULT} 0%, ${colors.primary.deep} 100%)`,
        // Portada: halo claro arriba-centro y atmósfera oscura con profundidad.
        'portada-clara': `radial-gradient(65% 55% at 50% 18%, ${colors.cielo.claro}4D 0%, ${colors.cielo.palido} 75%)`,
        'portada-oscura': `radial-gradient(60% 45% at 50% 12%, ${colors.primary.DEFAULT}45 0%, transparent 72%), radial-gradient(50% 45% at 88% 85%, ${colors.mint.DEFAULT}1F 0%, transparent 70%), linear-gradient(180deg, ${colors.noche} 0%, ${colors.noche} 100%)`,
      },
      keyframes: {
        'sheet-in': {
          from: { transform: 'translateY(46px)', opacity: '0' },
          to: { transform: 'translateY(0)', opacity: '1' },
        },
        // Las monedas "Q" viajan del evento a las finanzas (modal de cierre).
        travel: {
          '0%': { left: '0%', opacity: '0', transform: 'scale(0.94)' },
          '12%': { left: '0%', opacity: '1', transform: 'scale(1)' },
          '62%': { left: 'calc(100% - 2rem)', opacity: '1', transform: 'scale(1)' },
          '76%, 100%': { left: 'calc(100% - 2rem)', opacity: '0', transform: 'scale(0.9)' },
        },
        'pulse-mint': {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(46,230,168,0.5)' },
          '55%': { boxShadow: '0 0 0 12px rgba(46,230,168,0)' },
        },
        dash: { to: { strokeDashoffset: '-28' } },
        // El ✓ de "¡Listo!" aparece con un pequeño rebote.
        pop: {
          '0%': { transform: 'scale(0.6)', opacity: '0' },
          '70%': { transform: 'scale(1.08)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        // El celular de la landing flota suavemente.
        flota: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-12px)' },
        },
        'flota-lenta': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-9px)' },
        },
        'flota-inversa': {
          '0%, 100%': { transform: 'translateY(-7px)' },
          '50%': { transform: 'translateY(5px)' },
        },
        // Cada paso del registro entra deslizándose desde la derecha.
        'step-in': {
          from: { transform: 'translateX(24px)', opacity: '0' },
          to: { transform: 'translateX(0)', opacity: '1' },
        },
        // ERP (docs/ERP_DISENO.md): tarjetas que suben en cascada,
        // diálogos que crecen desde el centro y el aviso de abajo.
        sube: {
          from: { transform: 'translateY(8px)', opacity: '0' },
          to: { transform: 'translateY(0)', opacity: '1' },
        },
        // Acceso: ondas del fondo, y la mascota (cola y parpadeo). «sacudir»: clave incorrecta.
        ondas: { '0%, 100%': { transform: 'translate(0, 0)' }, '50%': { transform: 'translate(-60px, 26px)' } },
        cola: { '0%, 100%': { transform: 'rotate(0deg)' }, '50%': { transform: 'rotate(9deg)' } },
        parpadeo: { '0%, 94%, 100%': { transform: 'scaleY(1)' }, '97%': { transform: 'scaleY(0.06)' } },
        sacudir: { '0%, 100%': { transform: 'translateX(0)' }, '20%, 60%': { transform: 'translateX(-6px)' }, '40%, 80%': { transform: 'translateX(6px)' } },
        // Sin transparencia: el formulario se lee desde el primer cuadro.
        asoma: { from: { transform: 'translateY(56px)' }, to: { transform: 'translateY(0)' } },
        rebote: { '0%, 60%, 100%': { transform: 'translateY(0)' }, '30%': { transform: 'translateY(-9px)' } },
        // Barra de «procesando»: recorre el riel de lado a lado.
        recorre: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(200%)' } },
        // Panel lateral (guardar compra, detalle de un pedido): entra desde la derecha.
        desliza: { from: { transform: 'translateX(48px)', opacity: '0' }, to: { transform: 'translateX(0)', opacity: '1' } },
        crece: {
          from: { transform: 'scale(0.96)', opacity: '0' },
          to: { transform: 'scale(1)', opacity: '1' },
        },
        // Mascota flotante: respiración tranquila y leve balanceo sereno (ciclo lento de 4.6 s).
        'mascota-calma': {
          '0%, 100%': { transform: 'translateY(0px) scale(1, 1) rotate(0deg)' },
          '25%': { transform: 'translateY(-2.5px) scale(1.014, 1.022) rotate(-1.1deg)' },
          '50%': { transform: 'translateY(-4px) scale(1.02, 1.03) rotate(0deg)' },
          '75%': { transform: 'translateY(-2px) scale(1.012, 1.018) rotate(1.1deg)' },
        },
      },
      animation: {
        'sheet-in': 'sheet-in 0.45s cubic-bezier(0.22,1,0.36,1) both',
        travel: 'travel 2.4s cubic-bezier(0.5,0,0.5,1) infinite',
        'pulse-mint': 'pulse-mint 2.4s ease-out infinite',
        dash: 'dash 1.4s linear infinite',
        pop: 'pop 0.45s cubic-bezier(0.22,1,0.36,1) both',
        'step-in': 'step-in 0.28s cubic-bezier(0.22,1,0.36,1) both',
        recorre: 'recorre 0.8s ease-in-out infinite alternate',
        flota: 'flota 5s ease-in-out infinite',
        'flota-lenta': 'flota-lenta 6.5s ease-in-out infinite',
        'flota-inversa': 'flota-inversa 5.8s ease-in-out infinite',
        sube: 'sube 0.28s cubic-bezier(0.22,1,0.36,1) both',
        ondas: 'ondas 18s ease-in-out infinite',
        cola: 'cola 3.6s ease-in-out infinite',
        parpadeo: 'parpadeo 5.5s ease-in-out infinite',
        sacudir: 'sacudir 0.36s ease-in-out both',
        asoma: 'asoma 0.5s cubic-bezier(0.22,1,0.36,1) both',
        rebote: 'rebote 0.9s ease-in-out infinite',
        desliza: 'desliza 0.38s cubic-bezier(0.22,1,0.36,1) both',
        crece: 'crece 0.3s cubic-bezier(0.22,1,0.36,1) both',
        'mascota-calma': 'mascota-calma 4.6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
