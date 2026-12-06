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
        pixel: ['"Pixelify Sans"', '"Outfit"', 'monospace'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        tracen: {
          cream: '#F5F3EB',
          ivory: '#FBF9F4',
          border: '#DCE0D2',
          ink: '#1C261F',
          muted: '#48584E',
          turf: '#20A85B',
          turfDark: '#168446',
          sakura: '#E4327A',
          sakuraDark: '#B91C5C',
          sky: '#0284C7',
          gold: '#E09A15',
        },
      },
    },
  },
  plugins: [],
};