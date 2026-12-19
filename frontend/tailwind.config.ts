import type { Config } from 'tailwindcss';
import { colorTokens } from './src/theme/colorTokens';
import { motion } from './src/theme/motion';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: colorTokens,
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      keyframes: motion.keyframes,
      animation: motion.animation,
    },
  },
  plugins: [],
} satisfies Config;
