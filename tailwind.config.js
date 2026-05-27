/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'media',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
      },
      colors: {
        phase: {
          awareness: '#6366f1',
          consideration: '#0ea5e9',
          purchase: '#10b981',
          retention: '#f59e0b',
          advocacy: '#ec4899',
        },
      },
    },
  },
  plugins: [],
};
