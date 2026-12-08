/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#1b4d3e",
        sand: "#F5EFEB",
        mint: "#E8F5E9",
        "mint-strong": "#C8E6C9",
      },
      fontFamily: {
        arabic: ['"Amiri"', "serif"],
        nunito: ['"Nunito"', "sans-serif"],
      },
    },
  },
  plugins: [],
}