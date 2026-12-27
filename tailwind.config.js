/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        canvas: '#F6F7FB',
        ink: '#0F172A',
        studio: {
          950: '#080C16',
          900: '#0E1526',
          800: '#151E35',
          700: '#1E2A47',
          600: '#2A3A60',
        },
      },
      boxShadow: {
        soft: '0 8px 30px -10px rgba(15, 23, 42, 0.08)',
        card: '0 2px 12px -2px rgba(15, 23, 42, 0.05), 0 0 0 1px rgba(15, 23, 42, 0.05)',
        glow: '0 0 40px -8px rgba(99, 102, 241, 0.45)',
      },
      keyframes: {
        eq: {
          '0%, 100%': { transform: 'scaleY(0.28)' },
          '50%': { transform: 'scaleY(1)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseRing: {
          '0%': { transform: 'scale(0.95)', opacity: '0.7' },
          '70%': { transform: 'scale(1.16)', opacity: '0' },
          '100%': { transform: 'scale(1.16)', opacity: '0' },
        },
      },
      animation: {
        eq: 'eq 0.9s ease-in-out infinite',
        float: 'float 4.5s ease-in-out infinite',
        fadeIn: 'fadeIn 0.35s ease-out both',
        pulseRing: 'pulseRing 1.8s cubic-bezier(0.215, 0.61, 0.355, 1) infinite',
      },
    },
  },
  plugins: [],
};
