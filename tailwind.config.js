/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: '#060806',
        surface: '#0E110E',
        text: '#F3F7E8',
        mutedText: '#98A38D',
        border: '#243024',
        primary: '#B7FF2A',
        primaryDark: '#8AE600',
        accent: '#FFD400',
        success: '#7DFF6A',
        warning: '#FFD84D',
        danger: '#FF667A',
      },
      boxShadow: {
        soft: '0 20px 48px rgba(183, 255, 42, 0.10)',
        frame: '0 26px 70px rgba(0, 0, 0, 0.42)',
      },
      borderRadius: {
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      fontFamily: {
        sans: [
          'Aptos',
          'Trebuchet MS',
          'Segoe UI',
          'system-ui',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};
