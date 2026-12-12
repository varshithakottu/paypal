/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Specified Exact Design Tokens
        brand: {
          midnight: '#071426',
          deep: '#0A2540',
          paypal: '#0070E0',
          accent: '#2997FF',
          white: '#FFFFFF',
          soft: '#F4F7FB',
          slate: '#64748B',
          success: '#16A36A',
          warning: '#F2A93B',
          error: '#DC4545',
        },
        navy: {
          950: '#071426', // Midnight navy
          900: '#0A2540', // Deep navy
          850: '#0E3054',
          800: '#143C68',
          700: '#1C4B80',
          600: '#275F9E',
        },
        paypal: {
          dark: '#071426',
          blue: '#0070E0',
          light: '#2997FF',
          accent: '#2997FF',
        },
        status: {
          verified: '#16A36A',
          warning: '#F2A93B',
          danger: '#DC4545',
          info: '#2997FF',
          purple: '#8B5CF6',
        }
      },
      fontFamily: {
        sans: ['Inter', 'Geist', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
      },
      boxShadow: {
        'fintech': '0 4px 20px -2px rgba(7, 20, 38, 0.4), 0 2px 6px -1px rgba(0, 112, 224, 0.1)',
        'glow-blue': '0 0 25px -5px rgba(0, 112, 224, 0.35)',
        'glow-accent': '0 0 25px -5px rgba(41, 151, 255, 0.35)',
        'glow-purple': '0 0 25px -5px rgba(139, 92, 246, 0.35)',
        'glow-green': '0 0 25px -5px rgba(22, 163, 106, 0.35)',
      }
    },
  },
  plugins: [],
}
