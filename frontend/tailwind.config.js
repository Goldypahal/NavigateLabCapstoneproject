/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class', '[data-theme="dark"]'],
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
    './frontend/index.html',
    './frontend/src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        rl: {
          bg: 'var(--rl-bg)',
          surface: 'var(--rl-surface)',
          card: 'var(--rl-card)',
          elevated: 'var(--rl-elevated)',
          border: 'var(--rl-border)',
          text: 'var(--rl-text)',
          muted: 'var(--rl-muted)',
          cyan: '#38BDF8',
          amber: '#F59E0B',
          teal: '#2DD4BF',
          success: '#22C55E',
          warning: '#FBBF24',
          critical: '#F87171',
        },
      },
      boxShadow: {
        panel: '0 1px 2px 0 rgba(0, 0, 0, 0.35), 0 8px 24px -8px rgba(0, 0, 0, 0.45)',
      },
    },
  },
  plugins: [],
}
