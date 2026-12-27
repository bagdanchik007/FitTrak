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
          500: "#a3a3a3",
          400: "#a3a3a3",
        },
        brand: {
          50: "#eef9ff",
          100: "#d9f1ff",
          500: "#ff6b00",
          600: "#ff6b00",
          700: "#ff9a3d",
          900: "#0c4a6e",
        },
      },
    },
  },
  plugins: [],
};
