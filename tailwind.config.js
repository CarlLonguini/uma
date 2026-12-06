/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Outfit"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        tracen: {
          cream: '#F7F5EE',
          ivory: '#FCFBF7',
          border: '#DCE4D7',
          ink: '#24302A',
          muted: '#5D6B62',
          turf: '#1D9E53',
          turfDark: '#157A3F',
          sakura: '#E02E78',
          sakuraDark: '#B91C5C',
          sky: '#0284C7',
          gold: '#D97706',
        },
      },
    },
  },
  plugins: [],
};