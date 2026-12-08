import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Бренд жасылы: эмблема мен Instagram каруселіндегі қою жасыл
        // (#17603a → #0c3b22). Шкала бұрынғы атауларын сақтайды, сондықтан
        // primary-* қолданатын барлық бет өзінен-өзі жаңа түске көшеді.
        primary: {
          50: "#f1f6f2",
          100: "#deebe2",
          200: "#bcd6c5",
          300: "#8fba9f",
          400: "#5a9a74",
          500: "#2f7f55",
          600: "#1f6e45",
          700: "#17603a",
          800: "#11502f",
          900: "#0c3b22",
        },
        // Алтын акцент — эмблемадағы иірім түсі
        gold: {
          50: "#fdf7ea",
          100: "#fbecc9",
          200: "#f6d892",
          300: "#f0c260",
          400: "#e9a93a",
          500: "#d4922a",
          600: "#b07520",
          700: "#8a5a18",
          800: "#6b4514",
          900: "#4f3310",
        },
        // Қосымшаның ақшыл кілегей фоны мен карточка жиектері
        cream: {
          DEFAULT: "#faf7ef",
          dark: "#f3efe4",
          line: "#efe9da",
        },
      },
      fontFamily: {
        // Nunito layout.tsx-те next/font арқылы жүктеледі
        sans: ["var(--font-nunito)", "system-ui", "sans-serif"],
        serif: ["Georgia", "Times New Roman", "serif"],
      },
    },
  },
  plugins: [],
};

export default config;
