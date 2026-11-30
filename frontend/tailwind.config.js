/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class', // <--- THIS IS THE MOST IMPORTANT LINE
  theme: {
    extend: {},
  },
  plugins: [],
}