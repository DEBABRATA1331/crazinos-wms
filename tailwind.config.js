/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          red:     '#C8102E',
          'red-dark': '#A00D24',
          'red-light': '#E8364A',
          gold:    '#FFD700',
          'gold-dark': '#CCA800',
          'gold-light': '#FFE44D',
          white:   '#FFFFFF',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          dark:    '#0F1117',
          'dark-card': '#1A1D27',
          'dark-border': '#2A2D3A',
        },
        sidebar: {
          DEFAULT: '#1A0008',
          active:  '#C8102E',
          hover:   '#2D0012',
          text:    '#F5D5DA',
          'text-muted': '#A07880',
        },
      },
      fontFamily: {
        sans:     ['Inter', 'system-ui', 'sans-serif'],
        heading:  ['Outfit', 'Inter', 'sans-serif'],
      },
      animation: {
        'fade-in':   'fadeIn 0.2s ease-out',
        'slide-in':  'slideIn 0.25s ease-out',
        'pulse-soft':'pulseSoft 2s ease-in-out infinite',
        'bounce-soft':'bounceSoft 1s ease-in-out infinite',
      },
      keyframes: {
        fadeIn:   { from: { opacity: 0 }, to: { opacity: 1 } },
        slideIn:  { from: { opacity: 0, transform: 'translateY(-8px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        pulseSoft:{ '0%,100%': { opacity: 1 }, '50%': { opacity: 0.6 } },
        bounceSoft:{'0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-4px)' } },
      },
      boxShadow: {
        'brand': '0 4px 24px rgba(200,16,46,0.18)',
        'gold':  '0 4px 24px rgba(255,215,0,0.2)',
        'glass': '0 8px 32px rgba(0,0,0,0.12)',
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
}
