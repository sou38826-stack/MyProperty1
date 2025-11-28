module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#00bfa6',
          light: '#39e0c8',
          dark: '#008f77'
        },
        charcoal: '#00111f'
      },
      fontFamily: {
        sans: ['Poppins', 'Inter', 'Roboto', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
};