/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          navy:          '#1E3460',
          'navy-dark':   '#152448',
          'navy-light':  '#2D4F8A',
          orange:        '#F59500',
          'orange-dark': '#D97F00',
          'orange-light':'#FDB833',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
}
