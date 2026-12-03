/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        studio: {
          bg: '#EFECE6',
          sage: '#E6E2D8',
        },
        book: {
          navy: '#1A2234',
          gold: '#F2D29B',
          paper: '#FAF7F2',
          ink: '#1F2329',
          muted: '#5C6470',
          accent: '#E05A47',
          'accent-ink': '#B83B28',
          'accent-hover': '#9C301F',
          rule: '#DCD5C9',
        },
      },
      fontFamily: {
        serif: ['"Noto Serif KR"', '"Playfair Display"', 'Georgia', 'serif'],
        display: ['"Playfair Display"', '"Noto Serif KR"', 'Georgia', 'serif'],
        sans: ['"Pretendard Variable"', '"Pretendard"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
