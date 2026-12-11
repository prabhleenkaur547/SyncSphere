export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#FFE5EC',
          100: '#FFE5EC',
          200: '#FFC2D1',
          300: '#FFC2D1',
          400: '#FFC2D1',
          500: '#FFC2D1',
          600: '#FFC2D1',
          700: '#FFC2D1',
          800: '#FFC2D1',
          900: '#FFC2D1',
          950: '#FFC2D1',
        },
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
