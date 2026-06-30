/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: '#FAF7ED',
        surface: '#FFFFFF',
        text: '#1F2937',
        mutedText: '#6B7280',
        border: '#E5E7EB',
        primary: '#0F766E',
        primaryDark: '#064E3B',
        accent: '#F59E0B',
        success: '#15803D',
        warning: '#D97706',
        danger: '#B91C1C',
      },
      boxShadow: {
        soft: '0 20px 48px rgba(31, 41, 55, 0.08)',
        frame: '0 26px 70px rgba(31, 41, 55, 0.12)',
      },
      borderRadius: {
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      fontFamily: {
        sans: [
          'Aptos',
          'Segoe UI',
          'system-ui',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};
