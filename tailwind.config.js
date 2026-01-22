/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        surface: '#0f172a', // slate-900
        'surface-variant': '#1e293b', // slate-800
        'on-surface': '#e2e8f0', // slate-200
        primary: '#6366f1', // indigo-500
        'primary-container': '#312e81', // indigo-900
        secondary: '#14b8a6', // teal-500
      }
    },
  },
  plugins: [],
}