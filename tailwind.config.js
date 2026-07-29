/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', 'sans-serif']
      },
      colors: {
        brand: {
          DEFAULT: '#23f7dd',
          light: '#a5fcf0',
          dark: '#0ac2ae',
          deepest: '#099887',
          tinted: '#143736',
          palest: '#cffdf7',
          highlight: 'rgba(35, 247, 221, 0.16)'
        },
        neutral: {
          50: '#fafafa',
          100: '#f5f5f5',
          200: '#e5e5e5',
          300: '#d4d4d4',
          400: '#a3a3a3',
          500: '#737373',
          600: '#525252',
          650: '#4a4a4a',
          700: '#404040',
          750: '#2e2e2e',
          800: '#262626',
          825: '#202020',
          850: '#212121',
          900: '#171717',
          925: '#0e0e0e',
          950: '#0a0a0a'
        }
      },
      borderRadius: {
        low: '8px',
        medium: '16px',
        high: '24px'
      },
      spacing: {
        // Right action rail (Send/Receive/Swap/Guardian) — confirmed exact
        // against the live reference wallet's `--frame-actions-width`.
        'sidebar-width': '80px',
        // Left nav sidebar — measured from the live reference wallet's
        // rendered dashboard (horizontal icon+label rows, not the rail's
        // narrow collapsed style); no exact CSS var was captured for this
        // one, so treat as a close visual match rather than pixel-exact.
        'sidebar-nav-width': '240px'
      }
    },
    backgroundImage: {
      // eslint-disable-next-line quotes
      'mvx-white': "url('../multiversx-white.svg')"
    }
  },
  plugins: []
};
