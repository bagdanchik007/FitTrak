/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        slate: {
          950: "#090f19",
          900: "#121d2b",
          800: "#233246",
          700: "#354761",
          500: "#99abc1",
          400: "#b0bfd0",
        },
        brand: {
          50: "#eef9ff",
          100: "#d9f1ff",
          500: "#58e3c2",
          600: "#0f7564",
          700: "#0d6558",
          900: "#0c4a6e",
        },
      },
    },
  },
  plugins: [],
};
