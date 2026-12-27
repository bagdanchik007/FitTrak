/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        slate: {
          950: "#0a0a0a",
          900: "#171717",
          800: "#292929",
          700: "#444444",
          600: "#525252",
          300: "#d4d4d4",
          200: "#e5e5e5",
          100: "#f5f5f5",
          500: "#a3a3a3",
          400: "#a3a3a3",
        },
        brand: {
          50: "#fff3e8",
          100: "#ffdbbf",
          500: "#ff6b00",
          600: "#ff6b00",
          700: "#ff9a3d",
          900: "#532404",
        },
      },
    },
  },
  plugins: [],
};
