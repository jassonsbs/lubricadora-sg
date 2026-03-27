import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/modules/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        /** Cian eléctrico — mismo token que `brand.cyan` (UI shell + acciones) */
        primary: {
          DEFAULT: "#00F2FF",
          /** Gris pizarra medio-oscuro: mejor que negro puro sobre cian y en UI clara */
          foreground: "#334155",
        },
        brand: {
          /** Fondo casi negro (paneles oscuros); el texto encima usa `paper` o `silver`. */
          black: "#0a0a0b",
          /**
           * Texto sin negro/blanco puro: grises que armonizan con la paleta.
           * - ink: cuerpo y CTAs sobre cian / fondos claros
           * - inkStrong: títulos / énfasis
           * - inkMuted: secundario
           * - paper: “blanco” suave sobre badges o fondos vivos
           */
          ink: "#334155",
          inkStrong: "#1e293b",
          inkMuted: "#64748b",
          paper: "#f8fafc",
          /** Electric Cyan (#00F2FF) — alias semántico con `primary` */
          cyan: "#00F2FF",
          silver: "#C0C0C0",
          charcoal: "#333333",
          /**
           * Paleta de apoyo (v3 · actual): familia sky/teal + semáforo esmeralda / rose / ámbar
           * (línea shadcn / dashboards 2024–2025; contraste pensado para UI clara).
           */
          harmony: {
            cyanDeep: "#38bdf8",
            cyanDark: "#0ea5e9",
            cyanInk: "#075985",
            cyanSurface: "#e0f2fe",
            cyanMist: "#f8fafc",
            tealAnalog: "#2dd4bf",
            blueAnalog: "#3b82f6",
            coralComplement: "#fb7185",
            coralDeep: "#f43f5e",
            magentaTriad: "#a855f7",
            limeTriad: "#84cc16",
            roseSplit: "#ec4899",
            amberSplit: "#fb923c",
            statusGreen: "#10b981",
            statusRed: "#f43f5e",
            /** Amarillo vivo; el label va en tinta oscura (mejor contraste que blanco sobre ámbar). */
            statusYellow: "#eab308",
          },
        },
        /** Nombre explícito del prompt maestro (mismo hex que primary / brand.cyan) */
        cian: {
          electrico: "#00F2FF",
        },
      },
      fontFamily: {
        display: ["var(--font-playfair)", "serif"],
        sans: ["var(--font-inter)", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
