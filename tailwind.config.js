/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        navy: {
          950: '#060E24',
          900: '#09152E',
          800: '#0E2144',
          700: '#152B5C',
        },
        royal: {
          700: '#1D4ED8',
          600: '#2547C9',
          500: '#3557D4',
        },
        electric: {
          400: '#22D3EE',
          500: '#06B6D4',
        },
        gold: {
          400: '#FBBF24',
          500: '#F59E0B',
        },
      },
    },
  },
  plugins: [],
};
