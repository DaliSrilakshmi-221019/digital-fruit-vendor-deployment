/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        emeraldBrand: {
          DEFAULT: '#087F5B',
          dark: '#066448',
          light: '#E6F4EF'
        },
        forest: {
          DEFAULT: '#14532D',
          dark: '#0F3F22'
        },
        ivory: {
          DEFAULT: '#FAFAF5',
          subtle: '#F3F4EC'
        },
        charcoal: {
          DEFAULT: '#202824',
          muted: '#526058'
        },
        softLime: {
          DEFAULT: '#D9F99D',
          muted: '#ECFCCB'
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Outfit"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
};
