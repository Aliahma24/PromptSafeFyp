import type { Config } from 'tailwindcss';
import { colorTokens } from './src/theme/colorTokens';
import { motion } from './src/theme/motion';
export default { content:['./index.html','./src/**/*.{ts,tsx}'], theme:{extend:{colors:colorTokens,fontFamily:{sans:['Inter','sans-serif'],mono:['JetBrains Mono','monospace']},keyframes:motion.keyframes,animation:motion.animation}},plugins:[] } satisfies Config;
