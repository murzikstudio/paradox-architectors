/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Game theme colors — dark sci-fi / temporal
        paradox: {
          bg:       '#0a0b1a',
          surface:  '#111228',
          card:     '#1a1d3a',
          border:   '#2a2f5a',
          primary:  '#6c63ff',
          accent:   '#00e5ff',
          glow:     '#a855f7',
          danger:   '#ff4d6d',
          success:  '#00f5a0',
          gold:     '#ffd700',
          energy:   '#f59e0b',
          // Player colors
          p1:       '#6c63ff',
          p2:       '#ff4d6d',
        },
      },
      fontFamily: {
        game: ['"Exo 2"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      animation: {
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
        'float':      'float 3s ease-in-out infinite',
        'explode':    'explode 0.5s ease-out forwards',
        'slide-up':   'slideUp 0.3s ease-out',
        'fade-in':    'fadeIn 0.4s ease-out',
        'countdown':  'countdown 1s linear',
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 8px #6c63ff44' },
          '50%':      { boxShadow: '0 0 20px #6c63ffaa, 0 0 40px #6c63ff44' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%':      { transform: 'translateY(-6px)' },
        },
        explode: {
          '0%':   { transform: 'scale(0)', opacity: '1' },
          '60%':  { transform: 'scale(1.4)', opacity: '0.8' },
          '100%': { transform: 'scale(2)',   opacity: '0' },
        },
        slideUp: {
          '0%':   { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)',    opacity: '1' },
        },
        fadeIn: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        countdown: {
          '0%':   { transform: 'scaleX(1)' },
          '100%': { transform: 'scaleX(0)' },
        },
      },
      backgroundImage: {
        'grid-pattern':   'linear-gradient(rgba(108,99,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(108,99,255,0.05) 1px, transparent 1px)',
        'hex-pattern':    'radial-gradient(circle at 50% 50%, rgba(108,99,255,0.1) 0%, transparent 70%)',
        'paradox-radial': 'radial-gradient(ellipse at center, #1a1d3a 0%, #0a0b1a 100%)',
      },
      backgroundSize: {
        'grid-sm': '24px 24px',
      },
    },
  },
  plugins: [],
}
