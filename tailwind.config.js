/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#FAF7F2',      // warm off-white background
        ink: '#14213D',        // deep navy text
        slate2: '#5B6577',     // secondary text
        frost: { 50: '#F1F6FA', 100: '#E1ECF4', 300: '#B9D3E6', 500: '#7FA8C9' }, // icy blue
        teal2: { 50: '#E8F3F1', 500: '#2F7F79', 600: '#256863' },                 // positive actions
        ember: { 50: '#FDF0E6', 500: '#E58A4B', 600: '#C96F33' },                 // urgency
        line: '#E4E0D8',       // subtle borders
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
      borderRadius: { xl2: '14px' },
    },
  },
  plugins: [],
};
