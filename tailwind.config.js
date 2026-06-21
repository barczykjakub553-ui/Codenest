/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cera: {
          base: '#1A1612',
          surface: '#25201A',
          elevated: '#322B22',
          highlight: '#3D352A',
          border: '#4A4135',
          'border-strong': '#5C5040',
          text: '#F0E8DA',
          'text-secondary': '#B5A78D',
          'text-muted': '#7C7060',
          accent: '#C9B194',
          cta: '#A8B373',
          warning: '#D9B26F',
          danger: '#D08770',
          info: '#8FA8B5'
        },
        peer: {
          coral: '#E69A8D',
          gold: '#C9A961',
          sage: '#A8B373',
          mauve: '#B89AC9',
          amber: '#D9B26F'
        }
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace']
      },
      fontSize: {
        '2xs': '10px',
        'xs': '11px'
      }
    }
  },
  plugins: []
};
