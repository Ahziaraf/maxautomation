/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        base:    '#0A0A0A',
        surface: '#111111',
        lifted:  '#1A1A1A',
        purple: {
          DEFAULT: '#A855F7',
          light:   '#C084FC',
          dim:     'rgba(168,85,247,0.08)',
          glow:    'rgba(168,85,247,0.20)',
        },
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      keyframes: {
        'fade-in-up': {
          '0%':   { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in-up': 'fade-in-up 0.4s cubic-bezier(0.16,1,0.3,1) forwards',
      },
      boxShadow: {
        purple: '0 0 20px rgba(168,85,247,0.25)',
        card:   '0 1px 3px rgba(0,0,0,0.4)',
      },
    },
  },
  plugins: [],
};
