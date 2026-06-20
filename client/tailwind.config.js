// client/tailwind.config.js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        pitch: {
          950: '#060f0a',
          900: '#0d2818',
          800: '#112e1c',
          700: '#163823',
        },
        cream: {
          50: '#fdfcf9',
          100: '#f5f0e8',
          200: '#ede5d5',
          300: '#d9cdb8',
        },
        gold: {
          300: '#e8c96a',
          400: '#c9a84c',
          500: '#a8893a',
          600: '#8a6e2a',
        },
        card: {
          bg: '#f5f0e8',
          action: '#c9a84c',
          shadow: 'rgba(0,0,0,0.6)',
        },
      },
      fontFamily: {
        heading: ['"Cabinet Grotesk"', 'system-ui', 'sans-serif'],
        body: ['Satoshi', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 4px 6px -1px rgba(0,0,0,0.5), 0 2px 4px -2px rgba(0,0,0,0.4)',
        'card-hover': '0 20px 25px -5px rgba(0,0,0,0.6), 0 8px 10px -6px rgba(0,0,0,0.4)',
        'card-active': '0 0 0 2px #c9a84c, 0 4px 6px -1px rgba(0,0,0,0.5)',
      },
      animation: {
        'pulse-fast': 'pulse 0.75s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'bounce-slow': 'bounce 2s infinite',
        'spin-slow': 'spin 3s linear infinite',
        'timer-urgent': 'timer-pulse 0.5s ease-in-out infinite',
      },
      keyframes: {
        'timer-pulse': {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.7', transform: 'scale(1.05)' },
        },
      },
    },
  },
  plugins: [],
};
